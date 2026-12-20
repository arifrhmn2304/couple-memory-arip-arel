// components/AddMemoryModal.tsx
"use client";

import { useState, useRef, useEffect, ChangeEvent } from "react";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import {
  Sparkles,
  X,
  Camera,
  MapPin,
  Map,
  Navigation,
  Lock,
  Calendar,
  FlipHorizontal,
  Loader2,
} from "lucide-react";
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

export interface MemoryItem {
  id: string;
  author: string;
  avatar: string;
  date: string;
  location: string;
  imageUrl: string;
  caption: string;
  lat?: number;
  lng?: number;
}

interface AddMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMemory: (newMemory: MemoryItem) => Promise<boolean> | boolean | void;
  onShowToast?: (msg: string) => void;
}

function getTodayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AddMemoryModal({
  isOpen,
  onClose,
  onAddMemory,
  onShowToast,
}: AddMemoryModalProps) {
  const previewUrlRef = useRef<string | null>(null);

  const [caption, setCaption] = useState("");
  const [locationName, setLocationName] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isMirrored, setIsMirrored] = useState(false);

  const [customDate, setCustomDate] = useState<string>(() => getTodayLocalStr());

  const [showMapPicker, setShowMapPicker] = useState(false);
  const [isGettingGPS, setIsGettingGPS] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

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

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    let fileToProcess: File | Blob = file;

    if (file.type === "image/heic" || file.name.toLowerCase().endsWith(".heic")) {
      onShowToast?.("🔄 Mengonversi foto HEIC...");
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
        onShowToast?.("⚠️ Gagal memproses foto HEIC.");
        return;
      }
    }

    updatePreview(fileToProcess);
  };

  const handleMirrorImage = () => {
    if (!previewUrl) return;
    setIsMirrored((prev) => {
      const next = !prev;
      onShowToast?.(next ? "🔄 Foto di-mirror!" : "🔄 Posisi foto dikembalikan!");
      return next;
    });
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      onShowToast?.("⚠️ Browser/HP kamu tidak mendukung fitur GPS.");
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
        onShowToast?.(`🎯 GPS HP mengunci lokasi (${lat.toFixed(4)}, ${lng.toFixed(4)})!`);
      },
      () => {
        setIsGettingGPS(false);
        onShowToast?.("⚠️ Gagal mengambil lokasi GPS. Pastikan izin GPS di HP sudah aktif.");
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
        onShowToast?.(`📍 Ketemu! ${data[0].display_name.substring(0, 30)}...`);
      } else {
        onShowToast?.("❌ Lokasi tidak ditemukan. Coba nama yang lebih spesifik.");
      }
    } catch {
      onShowToast?.("⚠️ Gagal mencari lokasi karena masalah jaringan.");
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
    onShowToast?.(`📌 Pin lokasi (${selectedLat.toFixed(4)}, ${selectedLng.toFixed(4)}) terkunci!`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!selectedFile || !previewUrl) {
      onShowToast?.("⚠️ Harap pilih foto momen kalian!");
      return;
    }
    if (!locationName.trim()) {
      onShowToast?.("⚠️ Harap isi Nama Tempat / Lokasi!");
      return;
    }
    if (!coords) {
      onShowToast?.("📍 Harap kunci lokasi (GPS) terlebih dahulu!");
      return;
    }
    if (!caption.trim()) {
      onShowToast?.("⚠️ Harap isi cerita momen kalian!");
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

      setCaption("");
      setLocationName("");
      setCoords(null);
      clearPreview();
      setCustomDate(getTodayLocalStr());
      setShowMapPicker(false);
      onClose();
    } catch (err) {
      if (uploadedUrl) {
        await deleteMemoryImage(uploadedUrl);
      }
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto.";
      onShowToast?.(`⚠️ ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#02040c]/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        role="dialog"
        aria-modal="true"
        aria-label="Tambah Memory Kita"
        className="glass-elevated specular relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[34px] text-[var(--ink)]"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-white/25" aria-hidden="true" />

        <div className="flex shrink-0 items-center justify-between gap-2 px-5 pb-3 pt-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-400/15 text-sky-200">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-extrabold text-white">Tambah Memory Kita</h3>
              <p className="truncate text-[10px] text-[var(--ink-muted)]">Simpan momen baru ke arsip berdua</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Tutup"
            className="icon-btn h-10 w-10 shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
          onSubmit={handleSubmit}
        >
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="modal-memory-photo" className="text-[11px] font-bold text-[var(--ink-soft)]">
                Foto Memory <span className="text-rose-300">*</span>
              </label>
              {previewUrl && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleMirrorImage}
                  className={`flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-3 text-[10px] font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                    isMirrored
                      ? "border-sky-300/45 bg-sky-400/20 text-sky-100"
                      : "border-white/10 bg-white/5 text-sky-200 hover:bg-white/10"
                  }`}
                >
                  <FlipHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Mirror Foto
                </button>
              )}
            </div>

            <label
              htmlFor="modal-memory-photo"
              className="relative flex min-h-[150px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[24px] border border-dashed border-sky-300/30 bg-[#040812] transition hover:border-sky-300/60"
            >
              <input
                id="modal-memory-photo"
                type="file"
                accept="image/*,.heic,.HEIC"
                disabled={isSaving}
                onChange={handleImageChange}
                className="hidden"
              />
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className={`h-44 w-full object-cover transition-transform duration-200 ${
                    isMirrored ? "-scale-x-100" : ""
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center px-4 py-6 text-center">
                  <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-400/10 text-sky-200">
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-xs font-bold text-sky-100">Pilih foto dari HP</p>
                  <p className="mt-1 text-[10px] text-[var(--ink-muted)]">Format JPG, PNG, WEBP, HEIC</p>
                </div>
              )}
            </label>
          </div>

          <div>
            <label htmlFor="modal-memory-date" className="mb-1.5 block text-[11px] font-bold text-[var(--ink-soft)]">
              Tanggal Kenangan <span className="text-rose-300">*</span>
            </label>
            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                id="modal-memory-date"
                type="date"
                value={customDate}
                disabled={isSaving}
                onChange={(e) => setCustomDate(e.target.value)}
                className="field-base pl-10 text-[13px]"
              />
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--ink-muted)]">
              Ubah tanggal ini jika kamu mengunggah foto kenangan dari hari sebelumnya.
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="modal-memory-location" className="text-[11px] font-bold text-[var(--ink-soft)]">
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
                  id="modal-memory-location"
                  type="text"
                  placeholder="Ketik lokasi... (contoh: Jam Gadang)"
                  value={locationName}
                  disabled={isSaving}
                  onChange={(e) => setLocationName(e.target.value)}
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
                  disabled={isSaving}
                  onClick={() => setShowMapPicker(!showMapPicker)}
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

          <div>
            <label htmlFor="modal-memory-caption" className="mb-1.5 block text-[11px] font-bold text-[var(--ink-soft)]">
              Cerita Memory <span className="text-rose-300">*</span>
            </label>
            <textarea
              id="modal-memory-caption"
              rows={3}
              placeholder="Tulis kenangan manis hari ini..."
              value={caption}
              disabled={isSaving}
              onChange={(e) => setCaption(e.target.value)}
              className="field-base resize-none text-[13px] leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={!isFormValid || isSaving}
            className="btn-primary min-h-12 w-full px-4 text-xs"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Mengunggah Foto...</span>
              </>
            ) : isFormValid ? (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Memory</span>
              </>
            ) : (
              "Lengkapi Semua Data Terlebih Dahulu"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
