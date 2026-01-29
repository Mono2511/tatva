"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix Leaflet Icons
const fixLeafletIcons = () => {
  // @ts-ignore
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
};

interface ProductionLocation {
  lat: number;
  lng: number;
  city: string;
  state: string;
}

interface YieldMapProps {
  locations: ProductionLocation[];
  userLocation: { lat: number; lng: number } | null;
  selectedCrop: string;
  focusedLocation?: { lat: number; lng: number } | null;
}

const MapUpdater = ({
  locations,
  userLocation,
  focusedLocation,
}: {
  locations: ProductionLocation[];
  userLocation: { lat: number; lng: number } | null;
  focusedLocation?: { lat: number; lng: number } | null;
}) => {
  const map = useMap();

  // Handle focused location (FlyTo)
  useEffect(() => {
    if (focusedLocation) {
      map.flyTo([focusedLocation.lat, focusedLocation.lng], 12, {
        animate: true,
        duration: 5,
      });
    }
  }, [focusedLocation, map]);

  // Handle bounds fitting (FitBounds)
  useEffect(() => {
    if (!map) return;

    // Only fit bounds if we are NOT focusing on a specific location
    // or if this is an initial load/update of locations
    if (focusedLocation) return;

    // Create bounds
    const bounds = L.latLngBounds([]);
    let hasPoints = false;

    if (userLocation) {
      bounds.extend([userLocation.lat, userLocation.lng]);
      hasPoints = true;
    }

    locations.forEach((loc) => {
      bounds.extend([loc.lat, loc.lng]);
      hasPoints = true;
    });

    if (hasPoints && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [locations, userLocation, map]);

  return null;
};

const YieldMap = ({
  locations,
  userLocation,
  selectedCrop,
  focusedLocation,
}: YieldMapProps) => {
  useEffect(() => {
    fixLeafletIcons();
  }, []);

  return (
    <div className="w-full h-full">
      <MapContainer
        center={[20, 78]} // Center of India
        zoom={10}
        className="w-full h-full"
        style={{ height: "100%", width: "100%", borderRadius: "2.5rem" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapUpdater
          locations={locations}
          userLocation={userLocation}
          focusedLocation={focusedLocation}
        />

        {/* User Location Marker (Blue) */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]}>
            <Popup>
              <div className="text-black text-sm p-1">
                <strong>Your Location</strong>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Production Location Markers (Default Green-ish blue of Leaflet is fine, or custom) */}
        {locations.map((loc, idx) => (
          <Marker key={`loc-${idx}`} position={[loc.lat, loc.lng]}>
            <Popup>
              <div className="text-black text-sm p-1">
                <strong>
                  {loc.city}, {loc.state}
                </strong>
                <br />
                <em className="text-xs text-gray-600">
                  {selectedCrop} Production Area
                </em>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default YieldMap;
