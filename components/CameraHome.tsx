// components/CameraHome.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  Image as ImageIcon,
  Sparkles,
  MapPin,
  Navigation,
  Lock,
  Map,
  Camera,
  Calendar,
  FlipHorizontal,
  Loader2,
} from "lucide-react";
import { MemoryItem } from "./AddMemoryModal";
import { deleteMemoryImage, uploadMemoryImage } from "@/lib/imageUpload";

const InteractivePickerMap = dynamic(() => import("./InteractivePickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 w-full items-center justify-center gap-2 rounded-2xl border border-sky-300/20 bg-[#040812] text-xs font-medium text-[var(--ink-muted)]">
      <Loader2 className="h-4 w-4 animate-spin text-sky-300" aria-hidden="true" />
      Memuat peta interaktif...
    </div>
  ),
});

interface CameraHomeProps {
  memories: MemoryItem[];
  onAddMemory: (memory: MemoryItem) => Promise<boolean> | boolean | void;
  onNavigateTab: (tab: string) => void;
  onShowToast: (msg: string) => void;
}

function getTodayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function CameraHome({
  memories,
  onAddMemory,
  onNavigateTab,
  onShowToast,
}: CameraHomeProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isMirrored, setIsMirrored] = useState<boolean>(false);

  const [caption, setCaption] = useState<string>("");
  const [locationName, setLocationName] = useState<string>("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [customDate, setCustomDate] = useState<string>(() => getTodayLocalStr());

  const [showMapPicker, setShowMapPicker] = useState<boolean>(false);
  const [isGettingGPS, setIsGettingGPS] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const updatePreview = (file: File | Blob) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
    setSelectedFile(file);
    setIsMirrored(false);
  };

  const clearPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    setIsMirrored(false);
  };

  const isFormValid = Boolean(
    selectedFile &&
      previewUrl &&
      caption.trim() !== "" &&
      locationName.trim() !== "" &&
      coords !== null
  );

  const processImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    let fileToProcess: File | Blob = file;

    if (file.type === "image/heic" || file.name.toLowerCase().endsWith(".heic")) {
      onShowToast("🔄 Mengonversi foto HEIC...");
      try {
        const heic2any = (await import("heic2any")).default;
        const convertedBlob = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.85,
        });

        const conversionResult = Array.isArray(convertedBlob)
          ? convertedBlob[0]
          : convertedBlob;

        fileToProcess = new File(
          [conversionResult],
          file.name.replace(/\.[^/.]+$/, ".jpg"),
          { type: "image/jpeg" }
        );
      } catch (err) {
        console.error("Gagal konversi HEIC:", err);
        onShowToast("⚠️ Gagal memproses foto HEIC.");
        return;
      }
    }

    updatePreview(fileToProcess);
    onShowToast("✅ Foto berhasil disiapkan!");
  };

  const handleMirrorImage = () => {
    if (!previewUrl) return;
    setIsMirrored((prev) => {
      const next = !prev;
      onShowToast(next ? "🔄 Foto di-mirror!" : "🔄 Posisi foto dikembalikan!");
      return next;
    });
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      onShowToast("⚠️ Browser/HP kamu tidak mendukung fitur GPS.");
      return;
    }

    setIsGettingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCoords({ lat, lng });
        setIsGettingGPS(false);
        setShowMapPicker(false);
        onShowToast(`🎯 GPS HP mengunci lokasi (${lat.toFixed(4)}, ${lng.toFixed(4)})!`);
      },
      () => {
        setIsGettingGPS(false);
        onShowToast("⚠️ Gagal mengambil lokasi GPS. Pastikan izin GPS di HP sudah aktif.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchLocation = async () => {
    if (!locationName.trim()) return;
    setIsSearching(true);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationName)}`
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);

        setCoords({ lat, lng });
        setShowMapPicker(true);
        onShowToast(`📍 Ketemu! ${data[0].display_name.substring(0, 30)}...`);
      } else {
        onShowToast("❌ Lokasi tidak ditemukan. Coba nama yang lebih spesifik.");
      }
    } catch {
      onShowToast("⚠️ Gagal mencari lokasi karena masalah jaringan.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectCoordsFromMap = (
    selectedLat: number,
    selectedLng: number,
    placeName?: string
  ) => {
    setCoords({ lat: selectedLat, lng: selectedLng });
    if (placeName) setLocationName(placeName);
    setShowMapPicker(false);
    onShowToast(`📌 Pin lokasi (${selectedLat.toFixed(4)}, ${selectedLng.toFixed(4)}) terkunci!`);
  };

  const handleSaveCapturedMemory = async () => {
    if (!isFormValid || !selectedFile || !coords || isSaving) {
      if (!isFormValid) {
        onShowToast("🚨 Data belum lengkap! Pastikan cerita, nama tempat, dan GPS sudah terisi.");
      }
      return;
    }

    setIsSaving(true);
    let uploadedUrl: string | null = null;

    try {
      uploadedUrl = await uploadMemoryImage(selectedFile, {
        folder: "photos",
        maxDimension: 1280,
        quality: 0.8,
        mirror: isMirrored,
      });

      const dateObj = new Date(`${customDate}T00:00:00`);
      const formattedDate = dateObj.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      const newMemory: MemoryItem = {
        id: Date.now().toString(),
        author: "Memory Our",
        avatar: "⚡",
        date: formattedDate,
        location: locationName.trim(),
        imageUrl: uploadedUrl,
        caption: caption.trim(),
        lat: coords.lat,
        lng: coords.lng,
      };

      const saved = await onAddMemory(newMemory);
      if (saved === false) {
        await deleteMemoryImage(uploadedUrl);
        return;
      }

      clearPreview();
      setCaption("");
      setLocationName("");
      setCoords(null);
      setCustomDate(getTodayLocalStr());
      setShowMapPicker(false);
    } catch (err) {
      if (uploadedUrl) {
        await deleteMemoryImage(uploadedUrl);
      }
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto.";
      onShowToast(`⚠️ ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4 pb-4">
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={captureInputRef}
        onChange={processImageFile}
        className="hidden"
      />

      <input
        type="file"
        accept="image/*,.heic,.HEIC"
        ref={fileInputRef}
        onChange={processImageFile}
        className="hidden"
      />

      {/* HEADER HALAMAN */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="page-eyebrow">Studio Kenangan</p>
          <h1 className="page-title">{previewUrl ? "Detail Momen" : "Kamera"}</h1>
          <p className="page-subtitle">
            {previewUrl
              ? "Lengkapi cerita di balik foto ini."
              : "Ketuk jendela untuk membuka kamera HP."}
          </p>
        </div>
        {!previewUrl && (
          <span className="badge-aurora shrink-0 gap-1 px-2.5 py-1 text-[10px]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {memories.length} momen
          </span>
        )}
      </div>

      {/* JENDELA PREVIEW UTAMA */}
      <div className="glass-panel specular w-full overflow-hidden rounded-[34px] p-1.5">
        <div
          onClick={() => !previewUrl && captureInputRef.current?.click()}
          role={!previewUrl ? "button" : undefined}
          tabIndex={!previewUrl ? 0 : undefined}
          aria-label={!previewUrl ? "Buka kamera bawaan HP" : undefined}
          onKeyDown={(e) => {
            if (!previewUrl && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              captureInputRef.current?.click();
            }
          }}
          className={`relative aspect-[4/5] w-full overflow-hidden rounded-[28px] bg-[#040812] ${
            !previewUrl
              ? "cursor-pointer transition-transform active:scale-[0.985]"
              : ""
          }`}
        >
          {!previewUrl ? (
            <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden">
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_0%,rgba(56,189,248,0.22),transparent_65%),radial-gradient(70%_50%_at_80%_100%,rgba(45,212,191,0.16),transparent_70%)]"
                aria-hidden="true"
              />

              <div className="relative flex h-28 w-28 items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-sky-300/15" />
                <span className="absolute inset-3 rounded-full border border-sky-300/25" />
                <span className="absolute inset-6 rounded-full border border-sky-300/40 bg-sky-400/10" />
                <Camera
                  className="relative h-8 w-8 text-sky-200"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </div>

              <div className="relative text-center">
                <p className="text-[13px] font-bold text-white">Buka Kamera</p>
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  atau pilih dari galeri di bawah
                </p>
              </div>

              <span className="on-photo relative rounded-full px-3 py-1 text-[10px] font-semibold tracking-wide">
                Ketuk di mana saja
              </span>
            </div>
          ) : (
            <>
              <img
                src={previewUrl}
                alt="Preview momen"
                className={`h-full w-full object-cover transition-transform duration-200 ${
                  isMirrored ? "-scale-x-100" : ""
                }`}
              />
              <div
                className="photo-scrim pointer-events-none absolute inset-x-0 bottom-0 h-24"
                aria-hidden="true"
              />
              <span className="on-photo absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold">
                Pratinjau
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMirrorImage();
                }}
                disabled={isSaving}
                aria-label="Balik foto (mirror)"
                title="Mirror Foto"
                className="on-photo absolute right-3 top-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FlipHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {!previewUrl ? (
        /* KONTROL KAMERA */
        <div className="flex items-center justify-between gap-3 px-2 pt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Pilih foto dari galeri"
            title="Pilih dari Galeri"
            className="glass-panel flex h-14 w-14 cursor-pointer items-center justify-center rounded-[22px] text-sky-200 transition active:scale-95"
          >
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => captureInputRef.current?.click()}
            aria-label="Buka kamera"
            title="Buka Kamera"
            className="flex h-[78px] w-[78px] cursor-pointer items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-sky-300 to-teal-300 p-[3px] shadow-[0_18px_36px_-12px_rgba(56,189,248,0.8)] transition active:scale-95"
          >
            <span className="flex h-full w-full items-center justify-center rounded-full bg-[#06101f]/90">
              <Camera className="h-7 w-7 text-sky-100" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("calendar")}
            aria-label="Lihat riwayat di kalender"
            title="Lihat Riwayat"
            className="glass-panel relative h-14 w-14 cursor-pointer overflow-hidden rounded-[22px] transition active:scale-95"
          >
            {memories.length > 0 && memories[0].imageUrl ? (
              <>
                <img
                  src={memories[0].imageUrl}
                  alt="Riwayat"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-0 bg-black/25" aria-hidden="true" />
              </>
            ) : (
              <span className="flex h-full w-full items-center justify-center text-sky-200">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
          </button>
        </div>
      ) : (
        /* FORM DETAIL MOMEN */
        <div className="glass-panel specular w-full space-y-3.5 rounded-[30px] p-4">
          <div>
            <label
              htmlFor="memory-date"
              className="mb-1.5 block text-[11px] font-bold text-[var(--ink-soft)]"
            >
              Tanggal Kenangan <span className="text-rose-300">*</span>
            </label>
            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                id="memory-date"
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                disabled={isSaving}
                className="field-base pl-10 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="memory-caption"
              className="mb-1.5 block text-[11px] font-bold text-[var(--ink-soft)]"
            >
              Cerita Momen <span className="text-rose-300">*</span>
            </label>
            <input
              id="memory-caption"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={isSaving}
              placeholder="Tulis kenangan manis hari ini..."
              className="field-base text-[13px]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="memory-location"
                className="text-[11px] font-bold text-[var(--ink-soft)]"
              >
                Nama Tempat / Lokasi <span className="text-rose-300">*</span>
              </label>
              {coords && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  <Lock className="h-3 w-3" aria-hidden="true" /> Pin Terkunci
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="relative flex items-center">
                <MapPin
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="memory-location"
                  type="text"
                  placeholder="Contoh: Pantai Padang"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  disabled={isSaving}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchLocation();
                    }
                  }}
                  className="field-base pl-10 pr-[76px] text-[13px]"
                />
                <button
                  type="button"
                  onClick={handleSearchLocation}
                  disabled={isSearching || isSaving || !locationName.trim()}
                  className="absolute right-1.5 top-1/2 flex h-9 -translate-y-1/2 cursor-pointer items-center rounded-full border border-sky-300/25 bg-sky-400/15 px-3 text-[10px] font-bold text-sky-100 transition hover:bg-sky-400/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isSearching ? "Mencari..." : "Cari"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={isGettingGPS || isSaving}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 text-[11px] font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                    coords && !showMapPicker
                      ? "border-emerald-300/35 bg-emerald-400/10 text-emerald-200"
                      : "border-sky-300/30 bg-sky-400/10 text-sky-100 hover:bg-sky-400/15"
                  }`}
                >
                  <Navigation
                    className={`h-3.5 w-3.5 ${isGettingGPS ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {isGettingGPS ? "Mencari GPS..." : "GPS HP"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowMapPicker(!showMapPicker)}
                  disabled={isSaving}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 text-[11px] font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                    showMapPicker
                      ? "border-transparent bg-gradient-to-r from-sky-300 to-teal-300 text-[#041018]"
                      : "border-white/10 bg-white/5 text-[var(--ink-soft)] hover:bg-white/10"
                  }`}
                >
                  <Map className="h-3.5 w-3.5" aria-hidden="true" />
                  {showMapPicker ? "Tutup Peta" : "Cari di Peta"}
                </button>
              </div>
            </div>

            {showMapPicker && (
              <div className="mt-2.5 overflow-hidden rounded-[22px] border border-sky-300/25">
                <InteractivePickerMap onSelectCoords={handleSelectCoordsFromMap} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                clearPreview();
                setCoords(null);
                setCustomDate(getTodayLocalStr());
                setShowMapPicker(false);
              }}
              className="btn-ghost min-h-12 w-full px-3 text-xs"
            >
              Ulangi / Ganti Foto
            </button>
            <button
              type="button"
              onClick={handleSaveCapturedMemory}
              disabled={!isFormValid || isSaving}
              className="btn-primary min-h-12 w-full px-3 text-xs"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Mengunggah...</span>
                </>
              ) : isFormValid ? (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Simpan Momen</span>
                </>
              ) : (
                "Lengkapi Data Dulu"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
