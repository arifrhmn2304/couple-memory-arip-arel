// lib/imageUpload.ts
import { supabase, MEMORY_BUCKET } from "@/lib/supabase";

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  mirror?: boolean;
}

export interface UploadOptions extends CompressOptions {
  folder?: string;
}

export function isBase64Image(url?: string | null): boolean {
  return typeof url === "string" && url.startsWith("data:image/");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca gambar."));
    img.src = src;
  });
}

export async function compressImageToJpeg(
  source: File | Blob | string,
  options: CompressOptions = {}
): Promise<Blob> {
  const { maxDimension = 1280, quality = 0.8, mirror = false } = options;

  let objectUrl: string | null = null;
  try {
    const src = typeof source === "string" ? source : (objectUrl = URL.createObjectURL(source));
    const img = await loadImage(src);

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context tidak tersedia.");

    // Isi background gelap supaya kalau ada PNG transparan tidak berubah jadi hitam pekat/putih
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, width, height);

    if (mirror) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );

    if (!blob) throw new Error("Gagal mengompres gambar ke JPEG.");
    return blob;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function uploadBlobToStorage(blob: Blob, folder = "photos"): Promise<string> {
  const randomId = Math.random().toString(36).slice(2, 8);
  const fileName = `${Date.now()}-${randomId}.jpg`;
  const filePath = folder ? `${folder}/${fileName}` : fileName;

  const { error: uploadError } = await supabase.storage
    .from(MEMORY_BUCKET)
    .upload(filePath, blob, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal upload ke Storage: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(MEMORY_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadMemoryImage(
  source: File | Blob | string,
  options: UploadOptions = {}
): Promise<string> {
  const { folder = "photos", ...compressOptions } = options;
  const compressedBlob = await compressImageToJpeg(source, compressOptions);
  return uploadBlobToStorage(compressedBlob, folder);
}

export async function deleteMemoryImage(imageUrl?: string | null): Promise<void> {
  if (!imageUrl || isBase64Image(imageUrl)) return;

  const marker = `/storage/v1/object/public/${MEMORY_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return;

  const rawPath = imageUrl.slice(idx + marker.length).split("?")[0];
  const filePath = decodeURIComponent(rawPath);
  if (!filePath) return;

  const { error } = await supabase.storage.from(MEMORY_BUCKET).remove([filePath]);
  if (error) {
    console.warn("Gagal menghapus file di Storage:", error.message);
  }
}