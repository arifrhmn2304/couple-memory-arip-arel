// components/MemoryMap.tsx
"use client";

import dynamic from "next/dynamic";
import { MemoryItem } from "./AddMemoryModal";
import { MapPin, Sparkles, Loader2 } from "lucide-react";

const LeafletMap = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-[#040812] text-xs text-[var(--ink-muted)]">
      <Loader2 className="h-5 w-5 animate-spin text-sky-300" aria-hidden="true" />
      <span>Memuat peta kenangan...</span>
    </div>
  ),
});

interface MemoryMapProps {
  memories: MemoryItem[];
}

export default function MemoryMap({ memories }: MemoryMapProps) {
  return (
    <div className="w-full space-y-4 pb-4">
      {/* HEADER HALAMAN */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="page-eyebrow">Jejak Perjalanan</p>
          <h1 className="page-title">Peta Kenangan</h1>
          <p className="page-subtitle">
            {memories.length} pin tempat yang sudah kita kunjungi.
          </p>
        </div>
        <span className="badge-aurora shrink-0 gap-1 px-2.5 py-1 text-[10px]">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Lokasi Kita
        </span>
      </div>

      {/* FRAME KACA UNTUK PETA */}
      <div className="glass-panel specular relative w-full overflow-hidden rounded-[34px] p-1.5">
        <div className="relative h-[56vh] min-h-[420px] w-full overflow-hidden rounded-[28px] bg-[#040812]">
          <LeafletMap memories={memories} />

          <div className="pointer-events-none absolute left-3 top-3 z-[500]">
            <div className="on-photo flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold">
              <MapPin className="h-3 w-3 text-sky-300" aria-hidden="true" />
              {memories.length} momen di peta
            </div>
          </div>
        </div>
      </div>

      {/* TIPS */}
      <div className="glass-list flex items-center gap-2.5 rounded-[22px] px-4 py-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-200">
          <MapPin className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="text-[11px] font-medium leading-relaxed text-[var(--ink-soft)]">
          Ketuk marker foto di peta untuk melihat momen di tempat tersebut.
        </p>
      </div>
    </div>
  );
}
