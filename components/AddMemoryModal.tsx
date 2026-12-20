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
    <div className="w-full h-48 bg-slate-950 rounded-2xl flex items-center justify-center text-xs text-sky-400 font-medium animate-pulse border border-sky-500/20">
      Memuat Peta Interaktif... 🗺️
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
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex justify-center items-end p-0">
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-slate-900 border-t border-sky-500/30 text-white w-full max-w-sm rounded-t-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl shadow-sky-950/80"
      >
        <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto -mt-1 mb-1" />

        <div className="flex justify-between items-center border-b border-slate-800 pb-2.5 sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400 animate-pulse" />
            <h3 className="font-bold text-white text-sm">Tambah Memory Kita</h3>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form className="space-y-3.5" onSubmit={handleSubmit}>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-slate-200">
                Foto Memory <span className="text-red-400">*</span>
              </label>
              {previewUrl && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleMirrorImage}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                    isMirrored
                      ? "bg-sky-500/20 border-sky-400/50 text-sky-300"
                      : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-sky-400"
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" /> Mirror Foto
                </button>
              )}
            </div>

            <label className="relative border-2 border-dashed border-sky-500/30 rounded-2xl p-2 text-center hover:border-sky-400 transition cursor-pointer bg-slate-950 flex flex-col items-center justify-center min-h-[130px] max-h-[200px] overflow-hidden">
              <input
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
                  className={`w-full h-36 object-cover rounded-xl transition-transform duration-200 ${
                    isMirrored ? "-scale-x-100" : ""
                  }`}
                />
              ) : (
                <div className="py-3 flex flex-col items-center">
                  <Camera className="w-7 h-7 text-sky-400 mb-1" />
                  <p className="text-xs font-bold text-sky-400">Pilih foto dari HP</p>
                  <p className="text-[10px] text-slate-400">Format JPG, PNG, WEBP, HEIC</p>
                </div>
              )}
            </label>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-200 block mb-1">
              Tanggal Kenangan <span className="text-red-400">*</span>
            </label>
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                value={customDate}
                disabled={isSaving}
                onChange={(e) => setCustomDate(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white shadow-inner disabled:opacity-60"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              *Ubah tanggal ini jika kamu baru meng-upload foto kenangan hari sebelumnya.
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-slate-200">
                Nama Tempat / Lokasi <span className="text-red-400">*</span>
              </label>
              {coords && (
                <span className="text-[10px] bg-emerald-950 text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Pin Terkunci
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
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
                  className="w-full text-xs pl-9 pr-16 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white placeholder:text-slate-400 shadow-inner disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={handleSearchLocation}
                  disabled={isSearching || isSaving || !locationName.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-sky-500/20 text-sky-400 px-2.5 py-1.5 rounded-lg text-[10px] font-bold hover:bg-sky-500/40 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSearching ? "Mencari.." : "Cari"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={isGettingGPS || isSaving}
                  className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-sm border cursor-pointer disabled:opacity-50 ${
                    coords && !showMapPicker
                      ? "bg-emerald-950 border-emerald-500/40 text-emerald-300"
                      : "bg-sky-950/80 hover:bg-sky-900 border-sky-500/40 text-sky-300"
                  }`}
                >
                  <Navigation className={`w-3.5 h-3.5 ${isGettingGPS ? "animate-spin" : ""}`} />
                  {isGettingGPS ? "GPS..." : "🎯 GPS HP"}
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setShowMapPicker(!showMapPicker)}
                  className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer border disabled:opacity-50 ${
                    showMapPicker
                      ? "bg-sky-500 text-white border-sky-400 shadow-sky-500/30"
                      : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                  }`}
                >
                  {showMapPicker ? "Tutup Peta" : "📍 Cari di Peta"}
                </button>
              </div>
            </div>

            {showMapPicker && (
              <div className="mt-2 rounded-2xl overflow-hidden border border-sky-500/30">
                <InteractivePickerMap onSelectCoords={handleSelectCoordsFromMap} />
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-200 block mb-1">
              Cerita Memory <span className="text-red-400">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Tulis kenangan manis hari ini..."
              value={caption}
              disabled={isSaving}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white placeholder:text-slate-400 shadow-inner disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={!isFormValid || isSaving}
            className={`w-full font-bold py-3 rounded-xl text-xs shadow-lg transition duration-300 border flex items-center justify-center gap-1.5 ${
              isFormValid && !isSaving
                ? "bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-sky-500/25 border-sky-400/40 cursor-pointer active:scale-95"
                : "bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-70"
            }`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                <span>Mengunggah Foto...</span>
              </>
            ) : isFormValid ? (
              "⚡ Simpan Memory"
            ) : (
              "Lengkapi Semua Data Terlebih Dahulu"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}