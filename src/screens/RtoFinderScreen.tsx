import React, { useMemo, useState } from "react";
import { APIProvider, AdvancedMarker, InfoWindow, Map, Pin } from "@vis.gl/react-google-maps";
import { CalendarCheck2, Clock, LocateFixed, MapPin, Navigation, Phone, Radio, ShieldAlert } from "lucide-react";
import type { CitizenDashboardPayload, RtoOffice, ScreenId, UserProfile } from "../types";
import { Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";
import { requestLiveLocationAndResolveRto, type LiveRtoResolution } from "../lib/liveLocation";

interface RtoFinderScreenProps {
  user: UserProfile | null;
  rtos: RtoOffice[];
  dashboard: CitizenDashboardPayload | null;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const RtoFinderScreen: React.FC<RtoFinderScreenProps> = ({
  user,
  rtos,
  dashboard,
  onRefresh,
  onNavigate,
}) => {
  const [stateFilter, setStateFilter] = useState("All");
  const [selectedRtoCode, setSelectedRtoCode] = useState(rtos[0]?.code || "DL-14");
  const [infoOpenCode, setInfoOpenCode] = useState<string | null>(null);
  const [liveResolution, setLiveResolution] = useState<LiveRtoResolution | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // Smart Slot Booking State
  const [applicantName, setApplicantName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState("9810048412");
  const [serviceType, setServiceType] = useState("Automated Driving Test (ADTT Bay)");
  const [slotDate, setSlotDate] = useState("2026-12-06");
  const [timeSlot, setTimeSlot] = useState("02:00 - 03:00 PM");
  const [bookingResult, setBookingResult] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Vehicle Telemetry & Guardian Geofence Action
  const [telemetryMsg, setTelemetryMsg] = useState<string | null>(null);

  const states = ["All", ...Array.from(new Set(rtos.map((r) => r.state)))];
  const userCoords = liveResolution?.coords ?? null;

  const rtosWithDistance = useMemo(() => {
    const base = stateFilter === "All" ? rtos : rtos.filter((r) => r.state === stateFilter);
    const mapped = base.map((r) => ({
      ...r,
      distanceKm: userCoords ? haversineKm(userCoords.lat, userCoords.lng, r.lat, r.lng) : null,
    }));
    if (userCoords) {
      mapped.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return mapped;
  }, [rtos, stateFilter, userCoords]);

  const selectedRto =
    rtosWithDistance.find((r) => r.code === selectedRtoCode) ?? rtosWithDistance[0] ?? rtos[0];

  const handleFindNearestGps = async () => {
    setLocating(true);
    setGpsStatus("Requesting browser live location permission and resolving real local RTOs...");
    try {
      const resolved = await requestLiveLocationAndResolveRto();
      setLiveResolution(resolved);
      setStateFilter("All");
      if (resolved.nearestRto) {
        setSelectedRtoCode(resolved.nearestRto.code);
        setInfoOpenCode(resolved.nearestRto.code);
        setGpsStatus(
          `Live Location (${resolved.liveAddress.locality}${resolved.liveAddress.city ? `, ${resolved.liveAddress.city}` : ""}${resolved.liveAddress.postcode ? ` – ${resolved.liveAddress.postcode}` : ""}) · Nearest RTO: ${resolved.nearestRto.code} (${resolved.nearestRto.distanceKm} km away)`
        );
      }
    } catch (err) {
      setGpsStatus(err instanceof Error ? err.message : "Live GPS lookup failed.");
    } finally {
      setLocating(false);
    }
  };

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate("auth");
      return;
    }
    setBookingError(null);
    setBookingResult(null);
    const res = await apiFetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicantName: applicantName.trim() || user.fullName,
        mobile: mobile.trim(),
        rtoCode: selectedRto.code,
        serviceType,
        date: slotDate,
        timeSlot,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBookingError(data.error || "Slot booking failed");
      return;
    }
    setBookingResult(
      `Slot Confirmed: ${data.appointment.appointmentId} · QR Token ${data.appointment.qrToken} · Linked App ${data.appointment.applicationId}`
    );
    onRefresh();
  };

  const handleTickTelemetry = async () => {
    const res = await apiFetch("/api/vehicles/tick-telemetry", { method: "POST" });
    if (res.ok) {
      setTelemetryMsg("Updated live GPS vehicle coordinates in PostgreSQL.");
      onRefresh();
    }
  };

  const handleSyncVehicleLiveGps = async (regNo: string) => {
    setTelemetryMsg("Requesting live location permission to center telemetry & geofence...");
    try {
      const resolved = await requestLiveLocationAndResolveRto();
      setLiveResolution(resolved);
      const zoneLabel = resolved.liveAddress.city
        ? `${resolved.liveAddress.locality}, ${resolved.liveAddress.city}`
        : resolved.liveAddress.locality;
      const res = await apiFetch("/api/vehicles/geofence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regNo,
          enabled: true,
          zoneName: zoneLabel.slice(0, 70),
          centerLat: resolved.coords.lat,
          centerLng: resolved.coords.lng,
          setLiveLocation: true,
        }),
      });
      if (res.ok) {
        setTelemetryMsg(
          `${regNo} live GPS & Guardian Zone synced to ${zoneLabel} (${resolved.coords.lat.toFixed(4)}, ${resolved.coords.lng.toFixed(4)}).`
        );
        onRefresh();
      }
    } catch (err) {
      setTelemetryMsg(err instanceof Error ? err.message : "Could not sync vehicle live GPS.");
    }
  };

  const handleToggleGeofenceTest = async (regNo: string, simulateBreach: boolean) => {
    const res = await apiFetch("/api/vehicles/geofence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        regNo,
        simulateBreach,
        returnInside: !simulateBreach,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTelemetryMsg(
        simulateBreach
          ? `Guardian Alert triggered for ${regNo} (${data.distanceMeters}m from center).`
          : `${regNo} returned safely inside geofence perimeter.`
      );
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Real Indian RTO Network & ADTT Tracks"
        title="RTO Finder, Live Location & Smart Appointment Booking"
        subtitle="Use real-time browser GPS to resolve your current locality, inspect real local RTOs across India, view ADTT track bays, and book QR gate slots."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => void handleFindNearestGps()}
              disabled={locating}
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {locating ? "Asking Live GPS..." : "Use Live Location"}
            </Button>
            <select
              aria-label="Filter RTO by State"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-white text-[#0F2942]"
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st === "All" ? `All States (${rtos.length} RTOs)` : st}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {gpsStatus && (
        <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 text-xs text-[#0F2942] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span>{gpsStatus}</span>
            {selectedRto && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRto.lat},${selectedRto.lng}`}
                target="_blank"
                rel="noreferrer"
                className="text-[#1E3A8A] underline shrink-0"
              >
                Open Google Maps Directions
              </a>
            )}
          </div>
          {liveResolution?.nearbyOsmRtos && liveResolution.nearbyOsmRtos.length > 0 && (
            <div className="pt-2 border-t border-slate-200">
              <span className="font-bold uppercase tracking-wider text-[10px] text-[#B45309]">
                Nearby Local RTO Offices Resolved for Live Area:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1.5">
                {liveResolution.nearbyOsmRtos.map((o, idx) => (
                  <a
                    key={idx}
                    href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:border-[#1E3A8A] block"
                  >
                    <div className="font-bold text-[#0F2942] truncate">{o.name}</div>
                    <div className="text-[11px] text-slate-600 truncate">{o.address}</div>
                    <div className="text-[11px] font-semibold text-[#1E3A8A] mt-0.5 tabular-nums">
                      {o.distanceKm} km away · Directions
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Map + Selected RTO Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 overflow-hidden min-h-[400px] flex flex-col">
          {MAPS_API_KEY ? (
            <div className="w-full h-[400px]">
              <APIProvider apiKey={MAPS_API_KEY} libraries={["marker"]}>
                <Map
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{
                    lat: selectedRto?.lat ?? 28.5893,
                    lng: selectedRto?.lng ?? 77.2591,
                  }}
                  center={
                    userCoords
                      ? { lat: userCoords.lat, lng: userCoords.lng }
                      : selectedRto
                        ? { lat: selectedRto.lat, lng: selectedRto.lng }
                        : undefined
                  }
                  defaultZoom={11}
                  gestureHandling="greedy"
                  internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                >
                  {rtosWithDistance.map((rto) => (
                    <AdvancedMarker
                      key={rto.code}
                      position={{ lat: rto.lat, lng: rto.lng }}
                      title={`${rto.code} - ${rto.name}`}
                      onClick={() => {
                        setSelectedRtoCode(rto.code);
                        setInfoOpenCode(rto.code);
                      }}
                    >
                      <Pin
                        background={selectedRto?.code === rto.code ? "#D97706" : "#0F2942"}
                        glyphColor="#FFFFFF"
                        borderColor="#FFFFFF"
                      />
                    </AdvancedMarker>
                  ))}

                  {userCoords && (
                    <AdvancedMarker
                      position={{ lat: userCoords.lat, lng: userCoords.lng }}
                      title={`Your Live GPS Location (±${userCoords.accuracy}m)`}
                    >
                      <Pin background="#138808" glyphColor="#FFFFFF" borderColor="#FFFFFF" />
                    </AdvancedMarker>
                  )}

                  {(dashboard?.vehicles ?? []).map((v) => (
                    <AdvancedMarker
                      key={v.regNo}
                      position={{ lat: v.lat, lng: v.lng }}
                      title={`${v.regNo} (${v.speedKmh} km/h)`}
                    >
                      <Pin
                        background={v.guardianJson.breached ? "#BE123C" : "#047857"}
                        glyphColor="#FFFFFF"
                        borderColor="#FFFFFF"
                      />
                    </AdvancedMarker>
                  ))}

                  {infoOpenCode && selectedRto && (
                    <InfoWindow
                      position={{ lat: selectedRto.lat, lng: selectedRto.lng }}
                      onCloseClick={() => setInfoOpenCode(null)}
                    >
                      <div className="p-1 text-xs max-w-[230px]">
                        <div className="font-bold text-[#0F2942]">
                          {selectedRto.code} · {selectedRto.city}
                        </div>
                        <div className="text-slate-600 mt-0.5">{selectedRto.address}</div>
                        <div className="font-semibold text-[#B45309] mt-1">
                          Avg Wait: {selectedRto.avgWaitMins} mins
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>
              </APIProvider>
            </div>
          ) : (
            <div className="p-6 flex-1 bg-slate-50 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#B45309]">
                  Real Indian RTO Spatial Coordinates
                </p>
                <h3 className="text-base font-bold text-[#0F2942] mt-1">
                  Active Verified RTO Locations ({rtosWithDistance.length})
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Add `VITE_GOOGLE_MAPS_API_KEY` for interactive map tiles; live GPS distance calculation, reverse-geocoded local RTO matching, and Google Maps directions remain active.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-4 max-h-[260px] overflow-y-auto pr-1">
                {rtosWithDistance.map((r) => (
                  <button
                    key={r.code}
                    onClick={() => setSelectedRtoCode(r.code)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      selectedRto?.code === r.code
                        ? "bg-[#0F2942] text-white border-[#0F2942]"
                        : "bg-white border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-xs font-bold flex items-center justify-between">
                      <span>
                        {r.code} · {r.city}
                      </span>
                      {r.distanceKm !== null && (
                        <span className="text-[11px] opacity-85 tabular-nums">
                          {r.distanceKm.toFixed(1)} km
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5 font-mono tabular-nums">
                      {r.lat.toFixed(4)}, {r.lng.toFixed(4)} · {r.state}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Selected RTO Details & ADTT Bays */}
        <Card className="lg:col-span-5 p-6 space-y-4">
          {selectedRto && (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#B45309]">
                    {selectedRto.code} · {selectedRto.state}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" /> {selectedRto.avgWaitMins} min avg wait
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0F2942] mt-1">{selectedRto.name}</h3>
                <p className="text-xs text-slate-700 mt-1.5 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>{selectedRto.address}</span>
                </p>
                <div className="text-xs text-slate-600 mt-1.5 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#0F2942]" />
                    {selectedRto.phone}
                  </span>
                  <span>· {selectedRto.workingHours}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono text-slate-500 tabular-nums">
                    GPS: {selectedRto.lat.toFixed(4)}, {selectedRto.lng.toFixed(4)}
                  </span>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRto.lat},${selectedRto.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#1E3A8A] hover:underline"
                  >
                    <Navigation className="w-3 h-3" />
                    Directions in Google Maps
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Smart Track ADTT Bays
                </h4>
                <div className="space-y-2">
                  {selectedRto.baysJson.map((b) => (
                    <div key={b.bayId} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                      <div className="flex justify-between font-bold text-[#0F2942]">
                        <span>{b.label}</span>
                        <span className={b.status === "Testing Live" ? "text-[#B45309]" : "text-emerald-700"}>
                          {b.status}
                        </span>
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        Sensors: {b.sensorsActive.join(", ")} · Pass Rate {b.avgPassRate}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* All Real Indian RTO Directory Cards */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
              Verified Indian RTO Directory
            </p>
            <h3 className="text-base font-bold text-[#0F2942]">
              Select Any Regional Transport Office ({rtosWithDistance.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Click an office card to focus the map, inspect ADTT tracks, or book a slot.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
          {rtosWithDistance.map((r) => {
            const isActive = selectedRto?.code === r.code;
            return (
              <button
                key={r.code}
                type="button"
                onClick={() => {
                  setSelectedRtoCode(r.code);
                  setInfoOpenCode(r.code);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#0F2942] text-white border-[#0F2942]"
                    : "bg-slate-50 border-slate-200 hover:border-[#1E3A8A] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="font-mono">{r.code} · {r.city}</span>
                  <span className={isActive ? "text-amber-300" : "text-[#B45309]"}>
                    {r.distanceKm !== null
                      ? `${r.distanceKm.toFixed(1)} km · ${r.avgWaitMins}m wait`
                      : `${r.state} · ${r.avgWaitMins}m wait`}
                  </span>
                </div>
                <div className={`text-xs font-semibold mt-1 line-clamp-1 ${isActive ? "text-white" : "text-[#0F2942]"}`}>
                  {r.name}
                </div>
                <div className={`text-[11px] mt-1 line-clamp-1 ${isActive ? "text-slate-200" : "text-slate-600"}`}>
                  {r.address}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Smart Slot Booking + Vehicle Live Telemetry & Geofencing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-[#B45309]" />
            Book Smart RTO / ADTT Slot at {selectedRto?.code}
          </h3>

          {bookingError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {bookingError}
            </div>
          )}
          {bookingResult && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
              {bookingResult}
            </div>
          )}

          <form onSubmit={handleBookSlot} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Name</label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">10-Digit Mobile</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Automated Driving Test (ADTT Bay)">Driving Test (ADTT)</option>
                  <option value="Learner Licence Biometrics">Learner Licence Biometrics</option>
                  <option value="RC Inspection & Transfer">RC Inspection & Transfer</option>
                  <option value="Commercial Fitness Inspection">Fitness Inspection</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Smart Slot Window</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  {(selectedRto?.slotsJson ?? []).map((sl) => (
                    <option key={sl.windowId} value={sl.timeLabel}>
                      {sl.timeLabel} ({sl.crowdLevel} · ~{sl.predictedWaitMins}m wait)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button type="submit" className="w-full">
              {user ? `Confirm Slot & Generate QR Pass (${selectedRto?.code})` : "Sign In to Book Slot"}
            </Button>
          </form>
        </Card>

        {/* Live Vehicle Telemetry & Guardian Geofencing */}
        <Card className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
              <Navigation className="w-5 h-5 text-emerald-700" />
              Live Vehicle Telemetry & Guardian Geofence
            </h3>
            {user && (
              <Button size="sm" variant="secondary" onClick={handleTickTelemetry}>
                <Radio className="w-3.5 h-3.5" />
                Tick Live GPS
              </Button>
            )}
          </div>

          {telemetryMsg && (
            <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold text-[#0F2942]">
              {telemetryMsg}
            </div>
          )}

          {!user ? (
            <p className="text-xs text-slate-600">
              Sign in as Citizen or Fleet Owner to view live GPS vehicle positions, sync vehicles to your live location, and test Guardian Mode geofencing.
            </p>
          ) : (dashboard?.vehicles ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No vehicles registered under your account.</p>
          ) : (
            <div className="space-y-3">
              {dashboard?.vehicles.map((v) => (
                <div key={v.regNo} className="p-3.5 border border-slate-200 rounded-lg text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm text-[#0F2942]">{v.regNo}</span>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        v.guardianJson.breached ? "text-rose-700" : "text-emerald-700"
                      }`}
                    >
                      {v.guardianJson.breached && <ShieldAlert className="w-3.5 h-3.5" />}
                      {v.guardianJson.breached ? "GEOFENCE BREACHED" : "Inside Perimeter"}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {v.locationLabel} · <span className="font-mono tabular-nums">{v.speedKmh} km/h</span> · Zone:{" "}
                    {v.guardianJson.zoneName} ({Math.round(v.guardianJson.radiusMeters / 1000)} km)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => void handleSyncVehicleLiveGps(v.regNo)}
                    >
                      <LocateFixed className="w-3 h-3" />
                      Sync to My Live GPS
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleGeofenceTest(v.regNo, !v.guardianJson.breached)}
                    >
                      {v.guardianJson.breached ? "Return Inside Zone" : "Test Breach Alert"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
