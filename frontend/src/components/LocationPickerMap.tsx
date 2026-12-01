'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, Search } from 'lucide-react';

interface LocationPickerMapProps {
  locationName: string;
  lat: number | null;
  lng: number | null;
  onChange: (next: { locationName: string; lat: number; lng: number }) => void;
}

const DEFAULT_LAT = 23.8103;
const DEFAULT_LNG = 90.4125;

function createPinIcon() {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#4f46e5;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const data = await res.json();
    const addr = data.address || {};
    const city = addr.city || addr.town || addr.village || addr.state;
    const country = addr.country;
    if (city && country) return `${city}, ${country}`;
    return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

export default function LocationPickerMap({
  locationName,
  lat,
  lng,
  onChange,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const initialLat = lat ?? DEFAULT_LAT;
  const initialLng = lng ?? DEFAULT_LNG;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([initialLat, initialLng], lat !== null ? 12 : 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    const handleSelect = async (nextLat: number, nextLng: number) => {
      const name = await reverseGeocode(nextLat, nextLng);
      onChange({ locationName: name, lat: nextLat, lng: nextLng });
    };

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      handleSelect(pos.lat, pos.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      handleSelect(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && lat !== null && lng !== null) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 11));
    }
  }, [lat, lng]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setStatusNote(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchQuery.trim())}`,
        { headers: { Accept: 'application/json' } }
      );
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        const hit = results[0];
        const nextLat = Number(hit.lat);
        const nextLng = Number(hit.lon);
        const shortName = String(hit.display_name || searchQuery).split(',').slice(0, 2).join(',').trim();
        onChange({ locationName: shortName, lat: nextLat, lng: nextLng });
      } else {
        setStatusNote('Location not found. Try a city or country name.');
      }
    } catch {
      setStatusNote('Unable to search OpenStreetMap right now.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusNote('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setStatusNote(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        const name = await reverseGeocode(nextLat, nextLng);
        onChange({ locationName: name, lat: nextLat, lng: nextLng });
        setLocating(false);
      },
      () => {
        setStatusNote('Location permission denied or unavailable.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Search city or address on OpenStreetMap..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {searching ? 'Searching...' : 'Search'}
        </button>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? 'Locating...' : 'Use Current Location'}
        </button>
      </div>

      {statusNote && <p className="text-xs text-amber-700">{statusNote}</p>}

      <div
        ref={containerRef}
        className="h-64 w-full overflow-hidden rounded-xl border border-slate-200 z-0"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
          <MapPin className="h-3.5 w-3.5 text-indigo-600" />
          {locationName || 'Click on the map or drag the pin to set your location'}
        </span>
        {lat !== null && lng !== null && (
          <span className="font-mono text-[11px] text-slate-400">
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        )}
      </div>
    </div>
  );
}
