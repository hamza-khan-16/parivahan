import type { RtoOffice } from "../types";

export interface LiveAddressInfo {
  displayName: string;
  locality: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
}

export interface NearbyOsmRto {
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export interface LiveRtoResolution {
  coords: { lat: number; lng: number; accuracy: number };
  liveAddress: LiveAddressInfo;
  nearestRto: (RtoOffice & { distanceKm: number }) | null;
  rankedRtos: Array<RtoOffice & { distanceKm: number }>;
  nearbyOsmRtos: NearbyOsmRto[];
}

export async function requestLiveLocationAndResolveRto(): Promise<LiveRtoResolution> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    throw new Error("Live geolocation is not supported by this browser.");
  }

  // Always check browser permission state and invoke getCurrentPosition with maximumAge: 0
  // so fresh live GPS access is requested every time the user activates live location.
  let permState: PermissionState | "unknown" = "unknown";
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: "geolocation" });
      permState = status.state;
    }
  } catch {
    permState = "unknown";
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) => {
        if (err.code === err.PERMISSION_DENIED || permState === "denied") {
          reject(
            new Error(
              "Live location access was blocked or denied. Please allow Location permission in your browser site settings and try again."
            )
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(new Error("Live GPS request timed out. Please retry with location enabled."));
          return;
        }
        reject(new Error("Unable to detect live GPS coordinates from your device."));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });

  const lat = pos.coords.latitude;
  const lng = pos.coords.longitude;
  const accuracy = Math.round(pos.coords.accuracy || 0);

  const resp = await fetch("/api/rtos/nearest-live", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || "Failed to match real RTOs for your live location.");
  }

  return {
    coords: { lat, lng, accuracy },
    liveAddress: data.liveAddress,
    nearestRto: data.nearestRto || null,
    rankedRtos: data.rankedRtos || [],
    nearbyOsmRtos: data.nearbyOsmRtos || [],
  };
}
