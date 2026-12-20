// components/MemoryFeed.tsx
"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import {
  MapPin,
  Calendar,
  Maximize2,
  X,
  Download,
  Trash2,
  AlertTriangle,
  Images,
} from "lucide-react";
import { MemoryItem } from "./AddMemoryModal";

interface MemoryFeedProps {
  memories?: MemoryItem[];
  onDeleteMemory?: (id: string) => void;
  onShowToast?: (msg: string) => void;
}

const MONTH_INDEX_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  january: 0,
  feb: 1,
  februari: 1,
  february: 1,
  mar: 2,
  maret: 2,
  march: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  june: 5,
  jul: 6,
  juli: 6,
  july: 6,
  agu: 7,
  agt: 7,
  aug: 7,
  agustus: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oct: 9,
  oktober: 9,
  october: 9,
  nov: 10,
  november: 10,
  des: 11,
  dec: 11,
  desember: 11,
  december: 11,
};

function parseIndonesianDate(dateStr?: string): number {
  if (!dateStr) return 0;
  const cleaned = dateStr.toLowerCase().replace(/[.,]/g, "").trim();

  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return new Date(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10)
    ).getTime();
  }

  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const month = MONTH_INDEX_MAP[parts[1]];
    const year = parseInt(parts[2], 10);
    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      return new Date(year, month, day).getTime();
    }
  }

  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function FeedHeader({ count }: { count: number }) {
  return (
    <div className="flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <p className="page-eyebrow">Arsip Kenangan</p>
        <h1 className="page-title">Kenangan Kita</h1>
        <p className="page-subtitle">
          {count > 0
            ? `${count} momen tersimpan · tahan foto untuk menghapus`
            : "Momen kalian berdua akan muncul di sini."}
        </p>
      </div>
      {count > 0 && (
        <span className="badge-aurora shrink-0 px-2.5 py-1 text-[10px]">
          {count} momen
        </span>
      )}
    </div>
  );
}

export default function MemoryFeed({
  memories = [],
  onDeleteMemory,
  onShowToast,
}: MemoryFeedProps) {
  const [activeMemory, setActiveMemory] = useState<MemoryItem | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    };
  }, []);

  const sortedMemories = useMemo(() => {
    return [...memories].sort(
      (a, b) => parseIndonesianDate(b.date) - parseIndonesianDate(a.date)
    );
  }, [memories]);

  const cancelLongPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handlePressStart = (id: string) => {
    cancelLongPress();
    longPressTriggeredRef.current = false;
    pressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      setDeleteId(id);
    }, 650);
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteMemory?.(id);
    setDeleteId(null);
  };

  const handleDownload = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error("Gagal mengambil file foto");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `memory-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
      onShowToast?.("📥 Foto berhasil disimpan ke galeri!");
    } catch {
      onShowToast?.("⚠️ Gagal mengunduh foto.");
    }
  };

  const handleNextPhoto = () => {
    if (!activeMemory || sortedMemories.length <= 1) return;
    const currentIndex = sortedMemories.findIndex((m) => m.id === activeMemory.id);
    const nextIndex = (currentIndex + 1) % sortedMemories.length;
    setActiveMemory(sortedMemories[nextIndex]);
  };

  const handlePrevPhoto = () => {
    if (!activeMemory || sortedMemories.length <= 1) return;
    const currentIndex = sortedMemories.findIndex((m) => m.id === activeMemory.id);
    const prevIndex =
      (currentIndex - 1 + sortedMemories.length) % sortedMemories.length;
    setActiveMemory(sortedMemories[prevIndex]);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 120) {
      setActiveMemory(null);
    } else if (info.offset.x < -70) {
      handleNextPhoto();
    } else if (info.offset.x > 70) {
      handlePrevPhoto();
    }
  };

  if (sortedMemories.length === 0) {
    return (
      <div className="w-full space-y-4 pb-8">
        <FeedHeader count={0} />
        <div className="glass-card flex h-[52vh] flex-col items-center justify-center gap-3 rounded-[30px] border-dashed px-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-400/10 text-sky-200">
            <Images className="h-6 w-6" aria-hidden="true" />
          </span>
          <h4 className="text-sm font-bold text-white">
            Belum Ada Momen Tersimpan
          </h4>
          <p className="max-w-[250px] text-[11px] leading-relaxed text-[var(--ink-muted)]">
            Tekan tombol kamera di tengah untuk mengabadikan kenangan kencan
            kalian.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full space-y-5 pb-4">
        <FeedHeader count={sortedMemories.length} />

        {sortedMemories.map((item, idx) => (
          <div
            key={item.id}
            onTouchStart={() => handlePressStart(item.id)}
            onTouchMove={cancelLongPress}
            onTouchEnd={cancelLongPress}
            onTouchCancel={cancelLongPress}
            onMouseDown={() => handlePressStart(item.id)}
            onMouseUp={cancelLongPress}
            onMouseLeave={cancelLongPress}
            onContextMenu={(e) => e.preventDefault()}
            className="group w-full select-none"
          >
            <div
              onClick={() => {
                if (longPressTriggeredRef.current || deleteId) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                setActiveMemory(item);
              }}
              role="button"
              tabIndex={0}
              aria-label={`Buka kenangan di ${item.location}, ${item.date}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveMemory(item);
                }
              }}
              className={`relative w-full cursor-pointer overflow-hidden border border-white/10 bg-[#040812] ${
                idx === 0
                  ? "aspect-[4/5] rounded-[34px] shadow-[0_34px_80px_-34px_rgba(2,8,23,0.98)]"
                  : "aspect-[4/5] rounded-[30px] shadow-[0_24px_60px_-34px_rgba(2,8,23,0.95)]"
              }`}
            >
              <img
                src={item.imageUrl}
                alt={item.caption}
                loading={idx < 2 ? "eager" : "lazy"}
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />

              <div
                className="photo-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[58%]"
                aria-hidden="true"
              />

              {idx === 0 && (
                <span className="on-photo absolute left-3.5 top-3.5 rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.18em] text-sky-100">
                  Terbaru
                </span>
              )}

              <span
                className="on-photo pointer-events-none absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full"
                aria-hidden="true"
              >
                <Maximize2 className="h-3.5 w-3.5 text-sky-200" />
              </span>

              <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 p-4">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <span className="on-photo flex min-w-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white">
                    <MapPin className="h-3 w-3 shrink-0 text-sky-300" aria-hidden="true" />
                    <span className="truncate">{item.location}</span>
                  </span>
                  <span className="on-photo flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white/90">
                    <Calendar className="h-2.5 w-2.5 text-sky-300" aria-hidden="true" />
                    <span>{item.date}</span>
                  </span>
                </div>
                <p
                  className={`line-clamp-2 font-semibold leading-snug text-white ${
                    idx === 0 ? "text-[15px]" : "text-[13px]"
                  }`}
                >
                  {item.caption}
                </p>
              </div>
            </div>
          </div>
        ))}

        <div className="pointer-events-none h-6 w-full shrink-0" />
      </div>

      {isMounted &&
        createPortal(
          <AnimatePresence>
            {activeMemory && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-[#02040c]/95 p-5 backdrop-blur-2xl"
              >
                <div className="z-10 mx-auto flex w-full max-w-md items-center justify-between gap-2 px-1 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveMemory(null)}
                    aria-label="Tutup"
                    className="on-photo flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition active:scale-95"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 text-center">
                    <p className="truncate text-[11px] font-semibold text-sky-200">
                      {activeMemory.location}
                    </p>
                    <h4 className="truncate text-sm font-bold tracking-wide text-white">
                      {activeMemory.date}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(activeMemory.imageUrl)}
                    aria-label="Simpan ke galeri"
                    title="Simpan ke Galeri"
                    className="on-photo flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition active:scale-95"
                  >
                    <Download className="h-5 w-5 text-sky-200" aria-hidden="true" />
                  </button>
                </div>

                <div className="relative mx-auto flex w-full max-w-lg flex-1 items-center justify-center p-2">
                  <motion.div
                    key={activeMemory.id}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    drag
                    dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                    dragElastic={0.4}
                    onDragEnd={handleDragEnd}
                    className="relative flex max-h-[80vh] w-full cursor-grab touch-none items-center justify-center overflow-hidden rounded-[32px] border border-white/10 bg-black shadow-2xl active:cursor-grabbing"
                  >
                    <img
                      src={activeMemory.imageUrl}
                      alt={activeMemory.caption}
                      className="pointer-events-none h-auto max-h-[80vh] w-full object-contain"
                    />

                    <div className="on-photo absolute bottom-4 left-1/2 w-fit max-w-[86%] -translate-x-1/2 rounded-2xl px-4 py-2.5 text-center">
                      <p className="break-words text-xs font-medium text-white">
                        {activeMemory.caption}
                      </p>
                    </div>
                  </motion.div>
                </div>

                <div className="h-4 w-full" />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {isMounted &&
        createPortal(
          <AnimatePresence>
            {deleteId && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#02040c]/75 p-4 backdrop-blur-md"
              >
                <motion.div
                  initial={{ scale: 0.9, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.9, y: 20 }}
                  role="alertdialog"
                  aria-modal="true"
                  aria-label="Hapus kenangan ini"
                  className="glass-elevated specular w-full max-w-xs space-y-4 rounded-[30px] p-5 text-center"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/35 bg-rose-400/15 text-rose-300">
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-sm font-bold text-white">
                      Hapus Kenangan Ini?
                    </h4>
                    <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      Momen manis ini akan dihapus permanen dari daftar kenangan
                      kalian.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDeleteId(null)}
                      className="btn-ghost min-h-11 w-full px-3 text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmDelete(deleteId)}
                      className="btn-danger min-h-11 w-full px-3 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
