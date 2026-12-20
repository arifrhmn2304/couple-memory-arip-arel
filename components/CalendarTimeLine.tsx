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

  return (
    <>
      {/* HEADER TABS TAHUN (STICKY) */}
      <div className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl py-2.5 border-b border-sky-500/20 -mx-4 px-4 mb-5 shadow-lg shadow-slate-950/50">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x">
          {availableYears.map((year) => {
            const count = yearsWithCount.get(year) || 0;
            const isSelected = selectedYear === year;
            return (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(year)}
                className={`snap-center shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? "bg-sky-500 text-white shadow-lg shadow-sky-500/35 border-sky-400"
                    : "bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <span>{year}</span>
                {count > 0 && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-full font-extrabold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-sky-950 text-sky-400"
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

      <div className="w-full pb-32 space-y-6">
        {timelineMonths.map((monthData, monthIndex) => {
          const days = Array.from(
            { length: monthData.daysInMonth },
            (_, i) => i + 1
          );
          const isCurrentMonth =
            monthData.monthIndex === currentMonth &&
            monthData.year === currentYear;

          return (
            <div
              key={`${monthData.year}-${monthData.monthIndex}`}
              className="w-full space-y-4"
            >
              {/* Kotak Kartu Bulan */}
              <div
                ref={isCurrentMonth ? currentMonthRef : null}
                className="bg-slate-900/95 backdrop-blur-xl rounded-[32px] p-4 sm:p-5 shadow-2xl border border-sky-500/20 relative z-10 w-full overflow-hidden"
              >
                <div className="mb-4 bg-slate-950/60 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 shadow-[inset_0_2px_4px_rgba(255,255,255,0.06),0_10px_20px_rgba(0,0,0,0.4)] flex items-center justify-between">
                  <h3 className="text-white font-bold text-sm tracking-wide">
                    {monthData.title}
                  </h3>
                  {isCurrentMonth && (
                    <span className="text-[10px] font-bold text-sky-400 bg-sky-950/80 px-2.5 py-0.5 rounded-full border border-sky-500/30">
                      Bulan Ini
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-2 place-items-center">
                  {Array.from({ length: monthData.startDayOffset }).map(
                    (_, i) => (
                      <div key={`empty-${i}`} className="w-full aspect-square" />
                    )
                  )}

                  {days.map((day) => {
                    const key = `${monthData.year}-${monthData.monthIndex}-${day}`;
                    const dayMemories = memoryByDateKey.get(key);
                    const primaryMemory = dayMemories?.[0];
                    const extraCount = dayMemories ? dayMemories.length - 1 : 0;

                    const isPastDayInCurrentMonth =
                      isCurrentMonth && day < currentDayNum;
                    const isPastMonth =
                      monthData.year < currentYear ||
                      (monthData.year === currentYear &&
                        monthData.monthIndex < currentMonth);

                    return (
                      <div
                        key={day}
                        className="flex items-center justify-center w-full aspect-square"
                      >
                        {primaryMemory ? (
                          <button
                            type="button"
                            onClick={() => setActiveMemory(primaryMemory)}
                            className="relative w-full h-full rounded-xl sm:rounded-2xl overflow-hidden border-2 border-sky-400 shadow-lg shadow-sky-500/35 cursor-pointer hover:scale-105 transition-transform z-20 bg-slate-950"
                            title={primaryMemory.date}
                          >
                            <img
                              src={primaryMemory.imageUrl}
                              alt={primaryMemory.caption || "Memory"}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                            {extraCount > 0 && (
                              <span className="absolute bottom-0 right-0 bg-sky-600 text-white text-[8px] font-black px-1 rounded-tl-md leading-tight">
                                +{extraCount}
                              </span>
                            )}
                          </button>
                        ) : isPastMonth || isPastDayInCurrentMonth ? (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-2.5 h-2.5 rounded-full bg-slate-700/80 border border-slate-600/50 shadow-inner" />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-xl sm:rounded-2xl bg-slate-950/60 border border-slate-800/80 shadow-inner" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* GARIS ROLLER COASTER 360° ANTAR BULAN */}
              {monthIndex < timelineMonths.length - 1 && (
                <div className="w-full flex justify-center py-0 relative h-10">
                  {monthIndex % 3 === 0 ? (
                    <svg
                      className="w-15 h-15 text-sky-600/80 overflow-visible"
                      viewBox="0 0 80 100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray="5 4"
                    >
                      <path
                        d="M40 0 C40 15, 65 15, 65 35 C65 55, 15 55, 15 35 C15 15, 40 25, 40 80"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : monthIndex % 3 === 1 ? (
                    <svg
                      className="w-15 h-15 text-sky-600/80 overflow-visible"
                      viewBox="0 0 80 100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray="4 4"
                    >
                      <path
                        d="M40 0 C40 15, 15 15, 15 35 C15 55, 65 55, 65 35 C65 15, 40 25, 40 80"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-15 h-15 text-sky-600/80 overflow-visible"
                      viewBox="0 0 80 100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray="6 3"
                    >
                      <path
                        d="M40 0 C 70 20, 10 40, 40 40 C 70 40, 10 60, 40 80"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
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
              className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between p-4 overflow-hidden"
            >
              <div className="flex items-center justify-between w-full max-w-md mx-auto pt-4 px-2 z-10">
                <button
                  type="button"
                  onClick={() => setActiveMemory(null)}
                  className="text-white bg-slate-800/80 hover:bg-slate-700 p-3 rounded-full transition shadow-xl border border-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center">
                  <p className="text-[11px] text-slate-400 font-semibold">
                    {activeMemory.location}
                  </p>
                  <h4 className="text-sm font-bold text-white tracking-wide">
                    {activeMemory.date}
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownload(activeMemory.imageUrl)}
                  className="text-white bg-slate-800/80 hover:bg-slate-700 p-3 rounded-full transition shadow-xl border border-slate-700 cursor-pointer"
                  title="Simpan ke Galeri"
                >
                  <Download className="w-5 h-5 text-sky-400" />
                </button>
              </div>

              <div className="relative flex-1 flex items-center justify-center p-2 max-w-lg mx-auto w-full">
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
                  className="relative w-full max-h-[65vh] aspect-square rounded-[36px] overflow-hidden shadow-2xl border border-white/10 flex items-center justify-center bg-black cursor-grab active:cursor-grabbing touch-none"
                >
                  <img
                    src={activeMemory.imageUrl}
                    alt={activeMemory.caption}
                    className="w-full h-full object-cover pointer-events-none"
                  />

                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[85%] w-fit bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-center shadow-lg">
                    <p className="text-xs text-white font-medium break-words">
                      {activeMemory.caption}
                    </p>
                  </div>
                </motion.div>
              </div>

              <div className="w-full max-w-md mx-auto pb-6 pt-2">
                <p className="text-[10px] text-slate-400 text-center mb-2 font-semibold">
                  Geser atau pilih foto lainnya
                </p>
                <div className="flex items-center justify-start gap-3 overflow-x-auto no-scrollbar px-2">
                  {sortedMemories.map((mem) => {
                    const isSelected = mem.id === activeMemory.id;
                    return (
                      <button
                        key={mem.id}
                        type="button"
                        onClick={() => setActiveMemory(mem)}
                        className={`w-14 h-14 rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 shrink-0 border-2 ${
                          isSelected
                            ? "border-sky-400 scale-105 shadow-lg shadow-sky-500/50"
                            : "border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={mem.imageUrl}
                          alt="Thumbnail"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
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