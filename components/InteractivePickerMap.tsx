// components/InteractivePickerMap.tsx
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_PADANG = { lat: -0.9471, lng: 100.4172 };

const customPinIcon = L.divIcon({
  className: "custom-picker-pin",
  html: `
    <div style="
      position: relative;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        position: absolute;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: rgba(56, 189, 248, 0.35);
      "></div>
      <div style="
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #0ea5e9;
        border: 2.5px solid #ffffff;
        box-shadow: 0 4px 12px rgba(2, 132, 199, 0.7);
      "></div>
    </div>
  `,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

interface InteractivePickerMapProps {
  onSelectCoords: (lat: number, lng: number, placeName?: string) => void;
  initialCoords?: { lat: number; lng: number } | null;
  initialPlaceName?: string;
}

function MapClickListener({
  onLocationSelect,
}: {
  onLocationSelect: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapViewController({
  lat,
  lng,
}: {
  lat: number | null;
  lng: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (lat !== null && lng !== null) {
      map.flyTo([lat, lng], 15, { duration: 0.6 });
    }
  }, [map, lat, lng]);

  return null;
}

export default function InteractivePickerMap({
  onSelectCoords,
  initialCoords = null,
  initialPlaceName = "",
}: InteractivePickerMapProps) {
  const [placeNameInput, setPlaceNameInput] = useState(initialPlaceName);
  const [pinnedCoords, setPinnedCoords] = useState<{
    lat: number;
    lng: number;
  }>(initialCoords ?? DEFAULT_PADANG);
  const [isPinned, setIsPinned] = useState(Boolean(initialCoords));

  const initLat = initialCoords?.lat ?? null;
  const initLng = initialCoords?.lng ?? null;

  useEffect(() => {
    if (initLat !== null && initLng !== null) {
      setPinnedCoords({ lat: initLat, lng: initLng });
      setIsPinned(true);
    }
  }, [initLat, initLng]);

  useEffect(() => {
    if (initialPlaceName) {
      setPlaceNameInput(initialPlaceName);
    }
  }, [initialPlaceName]);

  const handleMapClick = (lat: number, lng: number) => {
    setPinnedCoords({ lat, lng });
    setIsPinned(true);
  };

  const handleLockLocation = () => {
    const trimmed = placeNameInput.trim();
    onSelectCoords(
      pinnedCoords.lat,
      pinnedCoords.lng,
      trimmed !== "" ? trimmed : undefined
    );
  };

  return (
    <div className="space-y-2 p-2 bg-slate-900/60">
      <div>
        <input
          type="text"
          placeholder="Nama jalan/tempat (opsional)"
          value={placeNameInput}
          onChange={(e) => setPlaceNameInput(e.target.value)}
          className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400 bg-slate-950 text-white placeholder:text-slate-400 shadow-inner"
        />
      </div>

      <p className="text-[10px] text-sky-300 font-semibold text-center bg-sky-950/60 py-1 px-2 rounded-lg border border-sky-500/20">
        👉 Klik di peta untuk tancap pin 📍 presisi
      </p>

      <div className="w-full h-56 rounded-2xl overflow-hidden border border-sky-500/30 relative bg-slate-950 shadow-inner z-0">
        <MapContainer
          center={[pinnedCoords.lat, pinnedCoords.lng]}
          zoom={initialCoords ? 15 : 14}
          scrollWheelZoom={true}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewController lat={initLat} lng={initLng} />
          <MapClickListener onLocationSelect={handleMapClick} />

          {isPinned && (
            <Marker
              position={[pinnedCoords.lat, pinnedCoords.lng]}
              icon={customPinIcon}
            />
          )}
        </MapContainer>

        <div className="absolute top-2 left-2 right-2 z-[400] bg-slate-900/90 backdrop-blur-md px-3 py-1 rounded-xl border border-sky-500/30 text-center shadow-md pointer-events-none">
          <p className="text-[10px] text-sky-300 font-bold">
            {isPinned
              ? `📍 Pin: ${pinnedCoords.lat.toFixed(4)}, ${pinnedCoords.lng.toFixed(4)}`
              : "👇 Sentuh di peta untuk pasang pin"}
          </p>
        </div>

        <div className="absolute bottom-2 left-2 right-2 z-[400]">
          <button
            type="button"
            onClick={handleLockLocation}
            className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:scale-95 text-white font-bold py-2 px-3 rounded-xl text-xs shadow-lg transition cursor-pointer border border-sky-400/30"
          >
            📌 Kunci Posisi Pin Ini
          </button>
        </div>
      </div>
    </div>
  );
}