// components/Map.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MemoryItem } from "./AddMemoryModal";
import { Calendar, MapPin } from "lucide-react";

const PADANG_CENTER: [number, number] = [-0.9471, 100.4172];
const CLUSTER_RADIUS_METERS = 30;

function hasValidCoords(item: MemoryItem): boolean {
  return (
    typeof item.lat === "number" &&
    Number.isFinite(item.lat) &&
    typeof item.lng === "number" &&
    Number.isFinite(item.lng)
  );
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function hitungJarakMeter(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371e3;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const deltaP = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaP / 2) * Math.sin(deltaP / 2) +
    Math.cos(p1) *
      Math.cos(p2) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function MapController({ center }: { center: [number, number] | null }) {
  const map = useMap();
  const hasCenteredRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (center && !hasCenteredRef.current) {
      map.setView(center, 13, { animate: false });
      hasCenteredRef.current = true;
    }
  }, [map, center]);

  return null;
}

interface MemoryGroup {
  key: string;
  lat: number;
  lng: number;
  items: MemoryItem[];
  icon: L.DivIcon;
}

interface MapProps {
  memories: MemoryItem[];
}

export default function Map({ memories }: MapProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const initialCenter = useMemo<[number, number] | null>(() => {
    const firstWithCoords = memories.find(hasValidCoords);
    return firstWithCoords
      ? [firstWithCoords.lat!, firstWithCoords.lng!]
      : null;
  }, [memories]);

  const groupedMemories = useMemo<MemoryGroup[]>(() => {
    const rawGroups: { lat: number; lng: number; items: MemoryItem[] }[] = [];

    memories.forEach((item) => {
      const lat = hasValidCoords(item) ? item.lat! : PADANG_CENTER[0];
      const lng = hasValidCoords(item) ? item.lng! : PADANG_CENTER[1];

      const existingGroup = rawGroups.find(
        (group) =>
          hitungJarakMeter(group.lat, group.lng, lat, lng) <=
          CLUSTER_RADIUS_METERS
      );

      if (existingGroup) {
        existingGroup.items.push(item);
      } else {
        rawGroups.push({ lat, lng, items: [item] });
      }
    });

    return rawGroups.map((group) => {
      const primaryImage = escapeAttr(group.items[0].imageUrl);
      const count = group.items.length;

      const icon = L.divIcon({
        className: "custom-photo-marker",
        html: `
          <div style="
            position: relative;
            width: 44px;
            height: 44px;
            border-radius: 50%;
            overflow: hidden;
            border: 2.5px solid #38bdf8;
            box-shadow: 0 10px 25px rgba(14, 165, 233, 0.6);
            background: #0f172a;
            cursor: pointer;
          ">
            <img src="${primaryImage}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover;" />
            ${
              count > 1
                ? `<div style="
                    position: absolute;
                    bottom: 0;
                    right: 0;
                    background: #0284c7;
                    color: white;
                    font-size: 9px;
                    font-weight: 800;
                    padding: 1px 4px;
                    border-top-left-radius: 6px;
                  ">+${count - 1}</div>`
                : ""
            }
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -26],
      });

      return {
        key: group.items[0].id,
        lat: group.lat,
        lng: group.lng,
        items: group.items,
        icon,
      };
    });
  }, [memories]);

  if (!isMounted) {
    return (
      <div className="w-full h-[400px] bg-slate-950 flex items-center justify-center text-xs text-sky-400">
        Memuat Peta... 🗺️
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[400px] relative">
      <MapContainer
        center={initialCenter ?? PADANG_CENTER}
        zoom={13}
        scrollWheelZoom={false}
        style={{
          height: "400px",
          width: "100%",
          borderRadius: "1.75rem",
          background: "#020617",
        }}
      >
        <MapController center={initialCenter} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {groupedMemories.map((group) => {
          const count = group.items.length;

          return (
            <Marker
              key={group.key}
              position={[group.lat, group.lng]}
              icon={group.icon}
            >
              <Popup className="custom-modern-popup">
                <div className="w-60 max-h-[280px] overflow-y-auto space-y-3 p-0.5 no-scrollbar text-slate-100">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <div className="flex items-center gap-1 text-[11px] font-bold text-sky-400 min-w-0">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate max-w-[140px]">
                        {group.items[0].location}
                      </span>
                    </div>
                    <span className="bg-sky-950/80 px-2 py-0.5 rounded-full text-[9px] border border-sky-500/30 text-sky-300 font-bold shrink-0">
                      {count} Momen
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.items.map((m) => (
                      <div
                        key={m.id}
                        className="bg-slate-900/80 rounded-2xl p-2 border border-slate-800/80 space-y-2 shadow-inner"
                      >
                        <div className="w-full h-28 rounded-xl overflow-hidden bg-slate-950 relative">
                          <img
                            src={m.imageUrl}
                            alt={m.location}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-0.5 px-0.5">
                          <div className="flex items-center gap-1 text-[9px] text-slate-400 font-medium">
                            <Calendar className="w-2.5 h-2.5 text-sky-400" />
                            <span>{m.date}</span>
                          </div>
                          <p className="text-[11px] text-slate-200 font-normal leading-snug line-clamp-2">
                            {m.caption}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}