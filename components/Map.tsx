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
          <div style="position:relative;width:48px;height:48px;cursor:pointer;">
            <div style="box-sizing:border-box;width:48px;height:48px;border-radius:50%;padding:3px;background:linear-gradient(135deg,#7dd3fc,#5eead4);box-shadow:0 10px 24px -8px rgba(56,189,248,0.75);">
              <img src="${primaryImage}" loading="lazy" style="box-sizing:border-box;display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;border:2px solid #050816;" />
            </div>
            ${
              count > 1
                ? `<div style="position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:9999px;background:#050816;border:1px solid rgba(125,211,252,0.7);color:#e0f2fe;font-size:9px;font-weight:800;line-height:18px;text-align:center;box-shadow:0 4px 10px rgba(2,8,23,0.7);">+${count - 1}</div>`
                : ""
            }
          </div>
        `,
        iconSize: [48, 48],
        iconAnchor: [24, 24],
        popupAnchor: [0, -28],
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
      <div className="flex h-full w-full items-center justify-center bg-[#040812] text-xs text-[var(--ink-muted)]">
        Memuat peta...
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[400px] w-full">
      <MapContainer
        center={initialCenter ?? PADANG_CENTER}
        zoom={13}
        scrollWheelZoom={false}
        style={{
          height: "100%",
          width: "100%",
          background: "#040812",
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
                <div className="no-scrollbar max-h-[300px] w-[248px] space-y-3 overflow-y-auto p-0.5 text-[var(--ink)]">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-sky-200">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="max-w-[132px] truncate">
                        {group.items[0].location}
                      </span>
                    </div>
                    <span className="badge-aurora shrink-0 px-2 py-0.5 text-[9px]">
                      {count} Momen
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.items.map((m) => (
                      <div
                        key={m.id}
                        className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-2"
                      >
                        <div className="relative h-28 w-full overflow-hidden rounded-xl bg-[#040812]">
                          <img
                            src={m.imageUrl}
                            alt={m.location}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="space-y-1 px-0.5 pb-0.5">
                          <div className="flex items-center gap-1 text-[9px] font-semibold text-[var(--ink-muted)]">
                            <Calendar
                              className="h-2.5 w-2.5 text-sky-300"
                              aria-hidden="true"
                            />
                            <span>{m.date}</span>
                          </div>
                          <p className="line-clamp-2 text-[11px] font-medium leading-snug text-[var(--ink-soft)]">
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
