
import React, { useEffect, useRef } from 'react';
import { LocationData } from '../types';

interface MapDisplayProps {
  location?: LocationData;
  isLoading: boolean;
}

const MapDisplay: React.FC<MapDisplayProps> = ({ location, isLoading }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      // @ts-ignore (Leaflet is loaded globally)
      mapRef.current = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false
      }).setView([20, 0], 2);

      // @ts-ignore
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
      }).addTo(mapRef.current);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !location) return;

    const { lat, lng } = location;

    // Remove existing markers
    if (markerRef.current) mapRef.current.removeLayer(markerRef.current);
    if (circleRef.current) mapRef.current.removeLayer(circleRef.current);

    // Update view
    mapRef.current.flyTo([lat, lng], 12, {
      duration: 2.5,
      easeLinearity: 0.25
    });

    // Add pulsing circle
    // @ts-ignore
    circleRef.current = L.circle([lat, lng], {
      radius: 5000,
      color: '#22c55e',
      fillColor: '#22c55e',
      fillOpacity: 0.1,
      weight: 1
    }).addTo(mapRef.current);

    // Add marker
    // @ts-ignore
    markerRef.current = L.circleMarker([lat, lng], {
      radius: 8,
      fillColor: "#22c55e",
      color: "#fff",
      weight: 2,
      opacity: 1,
      fillOpacity: 1
    }).addTo(mapRef.current)
      .bindPopup(`<b>${location.city}</b><br/>Confidence: ${location.score}%`)
      .openPopup();

  }, [location]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
      <div ref={mapContainerRef} className="map-container" />
      
      {isLoading && (
        <div className="absolute inset-0 z-20 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-emerald-400 font-mono text-sm tracking-widest uppercase animate-pulse">Scanning Satellite Grid...</p>
          </div>
        </div>
      )}

      {/* Map Overlays for aesthetic */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <div className="bg-slate-900/80 border border-slate-700 p-2 rounded-lg backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                ACTIVE SIGNAL
            </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-1 pointer-events-none">
          <div className="text-[10px] mono text-emerald-500/60 leading-tight">LAT: {location?.lat.toFixed(4) || "0.0000"}</div>
          <div className="text-[10px] mono text-emerald-500/60 leading-tight">LNG: {location?.lng.toFixed(4) || "0.0000"}</div>
      </div>

      <div className="scanline"></div>
    </div>
  );
};

export default MapDisplay;
