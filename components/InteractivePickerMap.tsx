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
import { MapPin } from "lucide-react";

const DEFAULT_PADANG = { lat: -0.9471, lng: 100.4172 };

const customPinIcon = L.divIcon({
  className: "custom-picker-pin",
  html: `
    <div style="
      position: relative;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: rgba(56, 189, 248, 0.28);
        border: 1px solid rgba(125, 211, 252, 0.45);
      "></div>
      <div style="
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: linear-gradient(135deg, #7dd3fc, #5eead4);
        border: 2.5px solid #050816;
        box-shadow: 0 4px 14px rgba(56, 189, 248, 0.75);
      "></div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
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
    <div className="space-y-2.5 bg-[#040812]/70 p-2.5">
      <input
        type="text"
        placeholder="Nama jalan/tempat (opsional)"
        aria-label="Nama jalan atau tempat (opsional)"
        value={placeNameInput}
        onChange={(e) => setPlaceNameInput(e.target.value)}
        className="field-base text-xs"
      />

      <p className="flex items-center justify-center gap-1.5 rounded-full border border-sky-300/20 bg-sky-400/10 px-2 py-1.5 text-center text-[10px] font-semibold text-sky-100">
        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
        Ketuk peta untuk menaruh pin presisi
      </p>

      <div className="relative z-0 h-60 w-full overflow-hidden rounded-[20px] border border-sky-300/25 bg-[#040812]">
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

        <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 z-[400] flex justify-center">
          <div className="on-photo rounded-full px-3 py-1 text-[10px] font-bold">
            {isPinned
              ? `Pin: ${pinnedCoords.lat.toFixed(4)}, ${pinnedCoords.lng.toFixed(4)}`
              : "Sentuh peta untuk memasang pin"}
          </div>
        </div>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[400]">
          <button
            type="button"
            onClick={handleLockLocation}
            className="btn-primary min-h-11 w-full px-3 text-xs"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Kunci Posisi Pin Ini
          </button>
        </div>
      </div>
    </div>
  );
}
