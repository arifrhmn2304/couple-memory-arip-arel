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
const BGM_URL =
  "https://raw.githubusercontent.com/arifrhmn2304/couple-memory-arip-arel/main/our-song.mp3";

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
    <header className="w-full pt-4 pb-3">
      <div className="w-full bg-slate-900/90 backdrop-blur-2xl rounded-3xl p-4 border border-sky-500/20 shadow-2xl shadow-sky-950/50 relative overflow-hidden flex items-center justify-between">
        {/* KONTEN UTAMA: COUNTER TAHUN, BULAN, HARI */}
        <div className="flex items-center gap-3 z-10 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500/20 to-blue-600/10 border border-sky-500/30 flex items-center justify-center shadow-inner shrink-0">
            <Heart className="w-5 h-5 fill-sky-400 text-sky-400 animate-pulse" />
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                Our Memories
              </span>
              <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
            </div>

            <div className="flex items-baseline flex-wrap gap-x-1.5 text-white min-h-[18px]">
              {duration ? (
                <>
                  {duration.years > 0 && (
                    <span className="text-xs font-bold">
                      {duration.years}{" "}
                      <span className="text-[10px] text-sky-300 font-normal">
                        Tahun
                      </span>
                    </span>
                  )}
                  {duration.months > 0 && (
                    <span className="text-xs font-bold">
                      {duration.months}{" "}
                      <span className="text-[10px] text-sky-300 font-normal">
                        Bulan
                      </span>
                    </span>
                  )}
                  <span className="text-xs font-bold">
                    {duration.days}{" "}
                    <span className="text-[10px] text-sky-300 font-normal">
                      Hari ✨
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-[10px] text-slate-500 font-medium">
                  Menghitung waktu...
                </span>
              )}
            </div>
          </div>
        </div>

        {/* WIDGET KANAN: TOMBOL MUSIK & JAM DIGITAL */}
        <div className="flex items-center gap-2 z-10 shrink-0">
          <button
            type="button"
            onClick={toggleMusic}
            className={`p-2 rounded-2xl border transition shadow-sm flex items-center justify-center cursor-pointer ${
              isPlayingMusic
                ? "bg-sky-500 text-white border-sky-400 shadow-sky-500/40 animate-pulse"
                : "bg-sky-950/60 text-sky-400 border-sky-500/30 hover:bg-sky-900/60"
            }`}
            title={isPlayingMusic ? "Matikan Musik" : "Putar Backsound"}
            aria-label={isPlayingMusic ? "Matikan Musik" : "Putar Musik"}
          >
            {isPlayingMusic ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <Music className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="px-3 py-1.5 rounded-2xl bg-sky-950/60 border border-sky-500/30 text-sky-300 text-xs font-black tracking-wider shadow-sm flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
            <span>{currentTime}</span>
          </div>
        </div>

        <div className="absolute right-[-20px] top-[-20px] w-28 h-28 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
      </div>
    </header>
  );
}