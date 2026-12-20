// components/DashboardHeader.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { Heart, Sparkles, Clock, Music, Volume2 } from "lucide-react";

interface RelationshipDuration {
  years: number;
  months: number;
  days: number;
}

const RELATIONSHIP_START = { year: 2022, month: 1, day: 17 }; // 17 Februari 2022 (bulan mulai 0)
const BGM_URL = "/our-song.mp3";

function calculateRelationshipDuration(today: Date): RelationshipDuration {
  let years = today.getFullYear() - RELATIONSHIP_START.year;
  let months = today.getMonth() - RELATIONSHIP_START.month;
  let days = today.getDate() - RELATIONSHIP_START.day;

  if (days < 0) {
    months--;
    const prevMonthLastDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      0
    ).getDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  return { years, months, days };
}

function StatCell({ value, unit }: { value: number; unit: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-1 py-0.5">
      <span className="text-xl font-extrabold leading-none tracking-tight text-white tabular-nums">
        {value}
      </span>
      <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        {unit}
      </span>
    </div>
  );
}

export default function DashboardHeader() {
  const [currentTime, setCurrentTime] = useState<string>("--:--");
  const [duration, setDuration] = useState<RelationshipDuration | null>(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastDateKeyRef = useRef<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);

      const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      if (dateKey !== lastDateKeyRef.current) {
        lastDateKeyRef.current = dateKey;
        setDuration(calculateRelationshipDuration(now));
      }
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  const toggleMusic = async () => {
    if (!audioRef.current) {
      const audio = new Audio(BGM_URL);
      audio.preload = "none";
      audio.loop = true;
      audio.volume = 0.4;
      audio.addEventListener("pause", () => setIsPlayingMusic(false));
      audio.addEventListener("play", () => setIsPlayingMusic(true));
      audioRef.current = audio;
    }

    const audio = audioRef.current;
    if (!audio.paused) {
      audio.pause();
      return;
    }

    try {
      await audio.play();
    } catch (err) {
      console.warn("Audio belum bisa diputar:", err);
      setIsPlayingMusic(false);
    }
  };

  return (
    <header className="w-full pb-2 pt-3">
      <div className="glass-shell specular relative overflow-hidden rounded-[30px] px-4 pb-3.5 pt-4">
        {/* Cahaya aurora halus di sudut kartu */}
        <div
          className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.28),transparent_70%)]"
          aria-hidden="true"
        />

        {/* BARIS ATAS: IDENTITAS + MUSIK + JAM */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-300/30 bg-gradient-to-br from-sky-400/30 to-teal-300/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
              <Heart
                className="h-[18px] w-[18px] fill-sky-300 text-sky-300"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.26em] text-[var(--ink-soft)]">
                Our Memories
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-[var(--ink-muted)]">
                <Sparkles className="h-3 w-3 text-sky-300" aria-hidden="true" />
                Sejak 17 Februari 2022
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={isPlayingMusic ? "Matikan Musik" : "Putar Musik"}
              aria-pressed={isPlayingMusic}
              title={isPlayingMusic ? "Matikan Musik" : "Putar Backsound"}
              className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition active:scale-95 ${
                isPlayingMusic
                  ? "border-sky-200/60 bg-gradient-to-br from-sky-300 to-teal-300 text-[#041018] shadow-[0_10px_24px_-10px_rgba(56,189,248,0.8)]"
                  : "border-white/10 bg-white/5 text-sky-300 hover:bg-white/10"
              }`}
            >
              {isPlayingMusic ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Music className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div
              className="glass-inset flex h-11 items-center gap-1.5 rounded-full px-3"
              aria-label={`Jam sekarang ${currentTime}`}
            >
              <Clock className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span className="text-xs font-extrabold tracking-wider text-[var(--ink)] tabular-nums">
                {currentTime}
              </span>
            </div>
          </div>
        </div>

        {/* BARIS BAWAH: COUNTER DURASI (render setelah mount) */}
        <div className="glass-inset relative z-10 mt-3.5 grid grid-cols-3 divide-x divide-white/[0.07] rounded-2xl px-1 py-2.5">
          {duration ? (
            <>
              <StatCell value={duration.years} unit="Tahun" />
              <StatCell value={duration.months} unit="Bulan" />
              <StatCell value={duration.days} unit="Hari" />
            </>
          ) : (
            <div className="col-span-3 flex items-center justify-center gap-2 py-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-300" />
              Menghitung waktu...
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
