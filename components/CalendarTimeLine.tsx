// components/CalendarTimeLine.tsx
"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import { X, Download } from "lucide-react";
import { MemoryItem } from "./AddMemoryModal";

interface CalendarTimelineProps {
  memories?: MemoryItem[];
  onShowToast?: (msg: string) => void;
}

interface ParsedMemoryDate {
  day: number;
  month: number;
  year: number;
  time: number;
}

interface MonthData {
  title: string;
  year: number;
  monthIndex: number;
  daysInMonth: number;
  startDayOffset: number;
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

function parseMemoryDate(dateStr?: string): ParsedMemoryDate | null {
  if (!dateStr) return null;
  const cleaned = dateStr.toLowerCase().replace(/[.,]/g, "").trim();

  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    return { day, month, year, time: new Date(year, month, day).getTime() };
  }

  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const month = MONTH_INDEX_MAP[parts[1]];
    const year = parseInt(parts[2], 10);
    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      return { day, month, year, time: new Date(year, month, day).getTime() };
    }
  }

  const yearMatch = cleaned.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10);
    const monthToken = parts.find((p) => MONTH_INDEX_MAP[p] !== undefined);
    const dayToken = parts.find(
      (p) => /^\d{1,2}$/.test(p) && parseInt(p, 10) >= 1 && parseInt(p, 10) <= 31
    );
    if (monthToken && dayToken) {
      const month = MONTH_INDEX_MAP[monthToken];
      const day = parseInt(dayToken, 10);
      return { day, month, year, time: new Date(year, month, day).getTime() };
    }
  }

  return null;
}

export default function CalendarTimeline({
  memories = [],
  onShowToast,
}: CalendarTimelineProps) {
  const [activeMemory, setActiveMemory] = useState<MemoryItem | null>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const currentMonthRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledYearRef = useRef<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setToday(now);
    setSelectedYear((prev) => prev ?? now.getFullYear());
  }, []);

  const { memoryByDateKey, sortedMemories, yearsWithCount, maxMonthByYear } =
    useMemo(() => {
      const byDate = new Map<string, MemoryItem[]>();
      const yearCount = new Map<number, number>();
      const maxMonth = new Map<number, number>();
      const datedList: { item: MemoryItem; time: number }[] = [];

      memories.forEach((mem) => {
        const parsed = parseMemoryDate(mem.date);
        if (!parsed) {
          datedList.push({ item: mem, time: 0 });
          return;
        }

        const key = `${parsed.year}-${parsed.month}-${parsed.day}`;
        const existing = byDate.get(key);
        if (existing) {
          existing.push(mem);
        } else {
          byDate.set(key, [mem]);
        }

        yearCount.set(parsed.year, (yearCount.get(parsed.year) || 0) + 1);
        const prevMax = maxMonth.get(parsed.year);
        if (prevMax === undefined || parsed.month > prevMax) {
          maxMonth.set(parsed.year, parsed.month);
        }

        datedList.push({ item: mem, time: parsed.time });
      });

      datedList.sort((a, b) => b.time - a.time);

      return {
        memoryByDateKey: byDate,
        sortedMemories: datedList.map((d) => d.item),
        yearsWithCount: yearCount,
        maxMonthByYear: maxMonth,
      };
    }, [memories]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    if (today) years.add(today.getFullYear());
    yearsWithCount.forEach((_, year) => years.add(year));
    return Array.from(years).sort((a, b) => b - a);
  }, [today, yearsWithCount]);

  useEffect(() => {
    if (availableYears.length === 0) return;
    if (selectedYear === null || !availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  useEffect(() => {
    if (!today || selectedYear === null) return;
    if (
      selectedYear === today.getFullYear() &&
      lastScrolledYearRef.current !== selectedYear
    ) {
      const timer = setTimeout(() => {
        if (currentMonthRef.current) {
          currentMonthRef.current.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          lastScrolledYearRef.current = selectedYear;
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [today, selectedYear]);

  const timelineMonths = useMemo<MonthData[]>(() => {
    if (!today || selectedYear === null) return [];

    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const memMaxMonth = maxMonthByYear.get(selectedYear) ?? 0;
    const maxMonth =
      selectedYear === currentYear
        ? Math.max(currentMonth, memMaxMonth)
        : 11;

    const monthsList: MonthData[] = [];
    for (let m = 0; m <= maxMonth; m++) {
      const targetDate = new Date(selectedYear, m, 1);
      const title = `${targetDate.toLocaleString("id-ID", { month: "long" })} ${selectedYear}`;
      const daysInMonth = new Date(selectedYear, m + 1, 0).getDate();
      const firstDayOfWeek = targetDate.getDay();
      const startDayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

      monthsList.push({
        title: title.charAt(0).toUpperCase() + title.slice(1),
        year: selectedYear,
        monthIndex: m,
        daysInMonth,
        startDayOffset,
      });
    }

    return monthsList;
  }, [today, selectedYear, maxMonthByYear]);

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

  if (!today || selectedYear === null) {
    return (
      <div className="w-full py-20 flex items-center justify-center text-xs text-sky-400 animate-pulse">
        Menyiapkan kalender...
      </div>
    );
  }

  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const currentDayNum = today.getDate();

  const coasterPaths = [
    {
      d: "M40 0 C40 15, 65 15, 65 35 C65 55, 15 55, 15 35 C15 15, 40 25, 40 80",
      dash: "5 4",
    },
    {
      d: "M40 0 C40 15, 15 15, 15 35 C15 55, 65 55, 65 35 C65 15, 40 25, 40 80",
      dash: "4 4",
    },
    {
      d: "M40 0 C 70 20, 10 40, 40 40 C 70 40, 10 60, 40 80",
      dash: "6 3",
    },
  ];

  return (
    <>
      {/* HEADER HALAMAN */}
      <div className="flex items-end justify-between gap-3 px-1 pb-3">
        <div className="min-w-0">
          <p className="page-eyebrow">Linimasa</p>
          <h1 className="page-title">Kalender Kita</h1>
          <p className="page-subtitle">
            {memories.length} momen terabadikan sepanjang perjalanan kita.
          </p>
        </div>
      </div>

      {/* TAB TAHUN (STICKY) */}
      <div className="sticky top-3 z-30 -mx-1 mb-5 px-1">
        <div className="glass-pill specular no-scrollbar flex items-center gap-1.5 overflow-x-auto p-1.5">
          {availableYears.map((year) => {
            const count = yearsWithCount.get(year) || 0;
            const isSelected = selectedYear === year;
            return (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(year)}
                aria-pressed={isSelected}
                className={`flex min-h-10 shrink-0 cursor-pointer snap-start items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors active:scale-95 ${
                  isSelected
                    ? "bg-gradient-to-r from-sky-300 to-teal-300 text-[#041018] shadow-[0_10px_24px_-12px_rgba(56,189,248,0.85)]"
                    : "text-[var(--ink-muted)] hover:bg-white/[0.06] hover:text-[var(--ink)]"
                }`}
              >
                <span>{year}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none ${
                      isSelected
                        ? "bg-[#041018]/15 text-[#041018]"
                        : "bg-sky-400/15 text-sky-200"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full space-y-5 pb-6">
        {timelineMonths.map((monthData, monthIndex) => {
          const days = Array.from(
            { length: monthData.daysInMonth },
            (_, i) => i + 1
          );
          const isCurrentMonth =
            monthData.monthIndex === currentMonth &&
            monthData.year === currentYear;
          const monthMomentCount = days.reduce(
            (total, day) =>
              total +
              (memoryByDateKey.get(`${monthData.year}-${monthData.monthIndex}-${day}`)
                ?.length ?? 0),
            0
          );
          const coaster = coasterPaths[monthIndex % 3];

          return (
            <div
              key={`${monthData.year}-${monthData.monthIndex}`}
              className="w-full space-y-4"
            >
              {/* KARTU BULAN */}
              <div
                ref={isCurrentMonth ? currentMonthRef : null}
                className="glass-card specular relative z-10 w-full overflow-hidden rounded-[30px] p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-extrabold tracking-tight text-white">
                      {monthData.title}
                    </h3>
                    <p className="mt-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                      {monthMomentCount > 0
                        ? `${monthMomentCount} momen di bulan ini`
                        : "Belum ada momen"}
                    </p>
                  </div>
                  {isCurrentMonth && (
                    <span className="badge-aurora shrink-0 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider">
                      Bulan Ini
                    </span>
                  )}
                </div>

                <div className="mb-1.5 grid grid-cols-7 gap-1.5">
                  {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((label) => (
                    <span
                      key={label}
                      className="text-center text-[9px] font-bold uppercase tracking-wider text-[var(--ink-faint)]"
                    >
                      {label}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 place-items-center gap-1.5">
                  {Array.from({ length: monthData.startDayOffset }).map(
                    (_, i) => (
                      <div key={`empty-${i}`} className="aspect-square w-full" />
                    )
                  )}

                  {days.map((day) => {
                    const key = `${monthData.year}-${monthData.monthIndex}-${day}`;
                    const dayMemories = memoryByDateKey.get(key);
                    const primaryMemory = dayMemories?.[0];
                    const extraCount = dayMemories ? dayMemories.length - 1 : 0;

                    const isPastDayInCurrentMonth =
                      isCurrentMonth && day < currentDayNum;
                    const isToday = isCurrentMonth && day === currentDayNum;
                    const isPastMonth =
                      monthData.year < currentYear ||
                      (monthData.year === currentYear &&
                        monthData.monthIndex < currentMonth);

                    return (
                      <div
                        key={day}
                        className="flex aspect-square w-full items-center justify-center"
                      >
                        {primaryMemory ? (
                          <button
                            type="button"
                            onClick={() => setActiveMemory(primaryMemory)}
                            title={primaryMemory.date}
                            aria-label={`Lihat kenangan ${primaryMemory.date}`}
                            className="relative z-20 h-full w-full cursor-pointer overflow-hidden rounded-[14px] border-2 border-sky-300/80 bg-[#040812] shadow-[0_10px_20px_-10px_rgba(56,189,248,0.65)] transition-transform active:scale-95"
                          >
                            <img
                              src={primaryMemory.imageUrl}
                              alt={primaryMemory.caption || "Memory"}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                            {extraCount > 0 && (
                              <span className="absolute bottom-0 right-0 rounded-tl-md bg-[#041018]/85 px-1.5 text-[8px] font-extrabold leading-[15px] text-sky-100">
                                +{extraCount}
                              </span>
                            )}
                          </button>
                        ) : isToday ? (
                          <div className="flex h-full w-full items-center justify-center rounded-[14px] border border-sky-300/50 bg-sky-400/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                          </div>
                        ) : isPastMonth || isPastDayInCurrentMonth ? (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="h-1 w-1 rounded-full bg-white/20" />
                          </div>
                        ) : (
                          <div className="h-full w-full rounded-[14px] border border-white/[0.05] bg-white/[0.02]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* GARIS ROLLER COASTER 360° ANTAR BULAN — VERSI GLOW KACA */}
              {monthIndex < timelineMonths.length - 1 && (
                <div
                  className="relative flex h-12 w-full items-center justify-center"
                  aria-hidden="true"
                >
                  <svg
                    className="h-16 w-16 overflow-visible"
                    viewBox="0 0 80 100"
                    fill="none"
                  >
                    <path
                      d={coaster.d}
                      className="stroke-sky-400/20"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <path
                      d={coaster.d}
                      className="stroke-sky-300/85"
                      strokeWidth="2.4"
                      strokeDasharray={coaster.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {createPortal(
        <AnimatePresence>
          {activeMemory && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-[#02040c]/95 p-4 backdrop-blur-2xl"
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
                  className="relative flex aspect-square max-h-[65vh] w-full cursor-grab touch-none items-center justify-center overflow-hidden rounded-[32px] border border-white/10 bg-black shadow-2xl active:cursor-grabbing"
                >
                  <img
                    src={activeMemory.imageUrl}
                    alt={activeMemory.caption}
                    className="pointer-events-none h-full w-full object-cover"
                  />

                  <div className="on-photo absolute bottom-4 left-1/2 w-fit max-w-[86%] -translate-x-1/2 rounded-2xl px-4 py-2.5 text-center">
                    <p className="break-words text-xs font-medium text-white">
                      {activeMemory.caption}
                    </p>
                  </div>
                </motion.div>
              </div>

              <div className="mx-auto w-full max-w-md pb-5 pt-2">
                <p className="mb-2 text-center text-[10px] font-semibold text-[var(--ink-muted)]">
                  Geser atau pilih foto lainnya
                </p>
                <div className="no-scrollbar flex items-center justify-start gap-3 overflow-x-auto px-2">
                  {sortedMemories.map((mem) => {
                    const isSelected = mem.id === activeMemory.id;
                    return (
                      <button
                        key={mem.id}
                        type="button"
                        onClick={() => setActiveMemory(mem)}
                        aria-label={`Lihat foto ${mem.date}`}
                        className={`h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 transition-all duration-200 ${
                          isSelected
                            ? "scale-105 border-sky-300 shadow-[0_0_0_3px_rgba(56,189,248,0.22)]"
                            : "border-white/10 opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={mem.imageUrl}
                          alt="Thumbnail"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
