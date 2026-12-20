// components/BottomNav.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Heart, CalendarDays, Camera, Target, MapPin } from "lucide-react";

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const TABS = [
  { id: "feed", label: "Kenangan", icon: Heart },
  { id: "calendar", label: "Kalender", icon: CalendarDays },
  { id: "home", label: "Kamera", icon: Camera },
  { id: "bucket", label: "To-Do List", icon: Target },
  { id: "map", label: "Lokasi", icon: MapPin },
];

const LEFT_TABS = TABS.slice(0, 2);
const CAMERA_TAB = TABS[2];
const RIGHT_TABS = TABS.slice(3);

export default function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);

  useEffect(() => {
    setIsVisible(true);
  }, [activeTab]);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      if (tickingRef.current) return;
      tickingRef.current = true;

      window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const delta = currentScrollY - lastScrollYRef.current;

        if (currentScrollY <= 50) {
          setIsVisible(true);
        } else if (delta > 8) {
          setIsVisible(false);
        } else if (delta < -8) {
          setIsVisible(true);
        }

        lastScrollYRef.current = currentScrollY;
        tickingRef.current = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const renderSideTab = (tab: (typeof TABS)[number]) => {
    const Icon = tab.icon;
    const isActive = activeTab === tab.id;

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => setActiveTab(tab.id)}
        aria-label={tab.label}
        aria-current={isActive ? "page" : undefined}
        className="relative flex min-h-[52px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2"
      >
        {isActive && (
          <motion.span
            layoutId="activeTabPill"
            className="absolute inset-0 rounded-2xl border border-sky-300/35 bg-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          />
        )}

        <Icon
          aria-hidden="true"
          className={`relative z-10 h-5 w-5 transition-colors ${
            isActive ? "text-sky-200" : "text-[var(--ink-muted)]"
          }`}
        />

        <span
          className={`relative z-10 text-[10px] font-bold leading-none tracking-tight transition-colors ${
            isActive ? "text-white" : "text-[var(--ink-muted)]"
          }`}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  const CameraIcon = CAMERA_TAB.icon;
  const isCameraActive = activeTab === CAMERA_TAB.id;

  return (
    <div
      className={`fixed left-1/2 z-50 w-full max-w-md -translate-x-1/2 px-4 transition-all duration-300 ease-in-out ${
        isVisible
          ? "bottom-[calc(1rem+env(safe-area-inset-bottom))] translate-y-0 opacity-100"
          : "-bottom-28 translate-y-10 opacity-0 pointer-events-none"
      }`}
    >
      <nav
        aria-label="Navigasi utama"
        className="glass-elevated specular relative flex items-end justify-between gap-1 rounded-[32px] px-2 pb-2 pt-2"
      >
        {LEFT_TABS.map(renderSideTab)}

        {/* TOMBOL UTAMA: KAMERA TERANGKAT DI TENGAH DOCK */}
        <div className="relative flex w-[70px] shrink-0 justify-center">
          <button
            type="button"
            onClick={() => setActiveTab(CAMERA_TAB.id)}
            aria-label={CAMERA_TAB.label}
            aria-current={isCameraActive ? "page" : undefined}
            className={`relative -mt-9 flex h-[62px] w-[62px] cursor-pointer items-center justify-center rounded-full border bg-gradient-to-br from-sky-300 to-teal-300 text-[#041018] transition-transform active:scale-95 ${
              isCameraActive
                ? "border-white/60 shadow-[0_0_0_4px_rgba(56,189,248,0.22),0_16px_34px_-10px_rgba(56,189,248,0.9),inset_0_1px_0_rgba(255,255,255,0.65)]"
                : "border-white/30 shadow-[0_14px_30px_-10px_rgba(56,189,248,0.75),inset_0_1px_0_rgba(255,255,255,0.55)]"
            }`}
          >
            <Camera className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {RIGHT_TABS.map(renderSideTab)}
      </nav>
    </div>
  );
}
