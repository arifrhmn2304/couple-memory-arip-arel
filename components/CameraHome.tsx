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
    <div className="w-full h-32 bg-slate-950 rounded-2xl flex items-center justify-center text-xs text-sky-400 font-medium animate-pulse border border-sky-500/20">
      Memuat Peta Interaktif... 🗺️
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
    <div className="w-full min-h-[68vh] flex flex-col items-center justify-center my-auto pb-24">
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

      {/* JENDELA PREVIEW UTAMA */}
      <div
        onClick={() => !previewUrl && captureInputRef.current?.click()}
        className={`relative w-full aspect-square bg-black rounded-[32px] overflow-hidden shadow-2xl border border-white/10 flex items-center justify-center my-auto ${
          !previewUrl ? "cursor-pointer active:scale-[0.98] transition-transform" : ""
        }`}
      >
        {!previewUrl ? (
          <div className="flex flex-col items-center justify-center space-y-4 opacity-60">
            <div className="w-20 h-20 rounded-full border-2 border-slate-600 flex items-center justify-center bg-slate-800/50">
              <Camera className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-xs font-medium text-slate-400 tracking-wide">
              Ketuk untuk Buka Kamera Bawaan HP
            </p>
          </div>
        ) : (
          <img
            src={previewUrl}
            alt="Preview"
            className={`w-full h-full object-cover transition-transform duration-200 ${
              isMirrored ? "-scale-x-100" : ""
            }`}
          />
        )}
      </div>

      {/* KONTROL BAWAH KAMERA */}
      {!previewUrl ? (
        <div className="w-full flex items-center justify-around pt-4 pb-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-2xl bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center border border-white/10 shadow-lg text-white transition cursor-pointer"
            title="Pilih dari Galeri"
          >
            <ImageIcon className="w-5 h-5 text-sky-400" />
          </button>

          <button
            onClick={() => captureInputRef.current?.click()}
            className="w-20 h-20 rounded-full border-4 border-sky-500 flex items-center justify-center p-1 shadow-2xl active:scale-95 transition cursor-pointer bg-black/20 shadow-sky-500/30"
          >
            <div className="w-full h-full bg-white rounded-full hover:bg-slate-200 transition flex items-center justify-center">
              <Camera className="w-7 h-7 text-slate-800" />
            </div>
          </button>

          <button
            onClick={() => onNavigateTab("calendar")}
            className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-sky-400/50 bg-slate-800 shadow-lg transition active:scale-95 cursor-pointer relative group flex items-center justify-center"
            title="Lihat Riwayat"
          >
            {memories.length > 0 && memories[0].imageUrl ? (
              <>
                <img
                  src={memories[0].imageUrl}
                  alt="Riwayat"
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                />
                <div className="absolute inset-0 bg-black/20" />
              </>
            ) : (
              <Calendar className="w-5 h-5 text-sky-400" />
            )}
          </button>
        </div>
      ) : (
        <div className="w-full space-y-3 mt-4 pt-2 pb-2 animate-in fade-in duration-200 bg-slate-900/90 backdrop-blur-xl p-4 rounded-3xl border border-sky-500/20 shadow-xl">
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-bold text-slate-300">Pengaturan Foto</span>
            <button
              type="button"
              onClick={handleMirrorImage}
              disabled={isSaving}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition cursor-pointer shadow disabled:opacity-50 ${
                isMirrored
                  ? "bg-sky-500/20 border-sky-400/50 text-sky-300"
                  : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-sky-400"
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" /> Mirror Foto
            </button>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">
              Tanggal Kenangan <span className="text-red-400">*</span>
            </label>
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                disabled={isSaving}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white shadow-inner disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">
              Cerita Momen <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={isSaving}
              placeholder="Tulis kenangan manis hari ini..."
              className="w-full bg-slate-950 text-white text-xs px-3.5 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 shadow-inner disabled:opacity-60"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-bold text-slate-300">
                Nama Tempat / Lokasi <span className="text-red-400">*</span>
              </label>
              {coords && (
                <span className="text-[10px] bg-emerald-950 text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Pin Terkunci
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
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
                  className="w-full text-xs pl-9 pr-16 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white placeholder:text-slate-500 shadow-inner disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={handleSearchLocation}
                  disabled={isSearching || isSaving || !locationName.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-sky-500/20 text-sky-400 px-2.5 py-1 rounded-lg text-[10px] font-bold hover:bg-sky-500/40 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSearching ? "Mencari.." : "Cari"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={isGettingGPS || isSaving}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-sm border cursor-pointer disabled:opacity-50 ${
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
                  onClick={() => setShowMapPicker(!showMapPicker)}
                  disabled={isSaving}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer border disabled:opacity-50 ${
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
              className="py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              Ulangi / Ganti Foto
            </button>
            <button
              type="button"
              onClick={handleSaveCapturedMemory}
              disabled={!isFormValid || isSaving}
              className={`py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border ${
                isFormValid && !isSaving
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30 border-sky-400/40 hover:opacity-90 cursor-pointer"
                  : "bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-70"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  <span>Mengunggah...</span>
                </>
              ) : isFormValid ? (
                <>
                  <Sparkles className="w-4 h-4" />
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