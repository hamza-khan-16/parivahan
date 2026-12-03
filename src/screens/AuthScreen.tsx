import React, { useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { KeyRound, LogOut, ShieldCheck, Truck, UserCheck, Users } from "lucide-react";
import { auth, googleAuthProvider } from "../lib/firebase";
import { apiFetch, setAuthSession } from "../lib/authClient";
import type { ScreenId, UserProfile } from "../types";
import { Button, Card, SectionHeader } from "../components/ui/Primitives";

interface AuthScreenProps {
  currentUser: UserProfile | null;
  allStates: string[];
  onAuthenticated: (user: UserProfile) => void;
  onSignedOut: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  currentUser,
  allStates,
  onAuthenticated,
  onSignedOut,
  onNavigate,
}) => {
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileName, setProfileName] = useState(currentUser?.fullName || "");
  const [profileState, setProfileState] = useState(currentUser?.state || "Delhi");
  const [profileRole, setProfileRole] = useState<"citizen" | "fleet_owner">(
    currentUser?.role === "fleet_owner" ? "fleet_owner" : "citizen"
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleDemoLogin = async (role: "citizen" | "fleet_owner" | "admin") => {
    setLoadingRole(role);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Demo sign-in failed");
      setAuthSession(data.token, data.user);
      setProfileName(data.user.fullName);
      setProfileState(data.user.state);
      onAuthenticated(data.user);
      onNavigate(role === "admin" ? "admin" : "citizen");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoadingRole(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setAuthSession(idToken, null);
      const meRes = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const meData = await meRes.json();
      if (!meRes.ok) throw new Error(meData.error || "Failed to sync user profile");
      setAuthSession(idToken, meData.user);
      setProfileName(meData.user.fullName);
      setProfileState(meData.user.state);
      onAuthenticated(meData.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in cancelled or failed.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveMessage(null);
    try {
      const res = await apiFetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profileName,
          state: profileState,
          role: profileRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      onAuthenticated(data.user);
      setSaveMessage("Profile and state jurisdiction saved to PostgreSQL.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if demo session
    }
    setAuthSession(null, null);
    onSignedOut();
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Authentication & RBAC"
        title="Citizen Sign-In, Registration & Demo Switcher"
        subtitle="Sign in with Firebase Google Authentication or switch instantly between seeded Citizen, Fleet Owner, and RTO Officer Admin accounts."
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Google Auth + Profile Registration */}
        <Card className="lg:col-span-6 p-6 space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B45309]">
              Firebase Identity Provider
            </p>
            <h3 className="text-lg font-bold text-[#0F2942] mt-1">
              {currentUser ? "Active Signed-In Profile" : "Citizen & Fleet Registration"}
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Tokens are kept in memory only (never stored in localStorage) and verified server-side on every API call.
            </p>
          </div>

          {!currentUser ? (
            <div className="space-y-4">
              <Button
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full justify-center py-2.5"
              >
                <KeyRound className="w-4 h-4" />
                {googleLoading ? "Connecting to Google Sign-In..." : "Continue with Google (Firebase Auth)"}
              </Button>
              <p className="text-xs text-slate-500">
                First-time Google users are automatically provisioned in PostgreSQL as a Citizen account and can immediately customize their name, state, or fleet owner role.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#0F2942]">{currentUser.fullName}</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {currentUser.email} · Role: <span className="font-semibold uppercase">{currentUser.role}</span> ·{" "}
                    {currentUser.state}
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </Button>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 border-t border-slate-200">
                <h4 className="text-sm font-bold text-[#0F2942]">Complete / Update Citizen Profile</h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State Jurisdiction</label>
                    <select
                      value={profileState}
                      onChange={(e) => setProfileState(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {allStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  {currentUser.role !== "admin" && currentUser.role !== "rto_officer" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Account Type</label>
                      <select
                        value={profileRole}
                        onChange={(e) => setProfileRole(e.target.value as "citizen" | "fleet_owner")}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="citizen">Citizen</option>
                        <option value="fleet_owner">Fleet Owner</option>
                      </select>
                    </div>
                  )}
                </div>
                <Button type="submit" size="sm">
                  Save Profile Settings
                </Button>
                {saveMessage && <p className="text-xs font-medium text-emerald-700">{saveMessage}</p>}
              </form>
            </div>
          )}
        </Card>

        {/* Demo Role Switcher */}
        <Card className="lg:col-span-6 p-6 space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B45309]">
              Instant Evaluator Access
            </p>
            <h3 className="text-lg font-bold text-[#0F2942] mt-1">Prototype Role Switcher</h3>
            <p className="text-xs text-slate-600 mt-1">
              Test strict account data isolation and Role-Based Access Control across seeded PostgreSQL records.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#0F2942] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#0F2942]">Demo Citizen: Aarav Sharma</div>
                  <div className="text-xs text-slate-600">
                    Delhi · 2 Vehicles · Active DL · 2 Challans (1 Fake SMS flagged) · Expiring PUCC/Fitness
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => handleDemoLogin("citizen")}
                disabled={loadingRole !== null}
              >
                {loadingRole === "citizen" ? "Signing in..." : "Enter"}
              </Button>
            </div>

            <div className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Truck className="w-5 h-5 text-[#0F2942] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#0F2942]">Demo Fleet Owner: Priya Kulkarni</div>
                  <div className="text-xs text-slate-600">
                    Maharashtra · Commercial Goods Carrier MH02ER9044 · National Permit Workflow
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleDemoLogin("fleet_owner")}
                disabled={loadingRole !== null}
              >
                {loadingRole === "fleet_owner" ? "Signing in..." : "Enter"}
              </Button>
            </div>

            <div className="p-4 border border-amber-200 bg-amber-50/40 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#0F2942]">Demo RTO Officer / Admin</div>
                  <div className="text-xs text-slate-600">
                    RBAC Admin Role · Review Citizen Applications, Resolve Grievances, Inspect Audit Logs
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="accent"
                onClick={() => handleDemoLogin("admin")}
                disabled={loadingRole !== null}
              >
                {loadingRole === "admin" ? "Signing in..." : "Admin Login"}
              </Button>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2 text-xs text-slate-500">
            <Users className="w-4 h-4 shrink-0" />
            <span>Each persona sees only their scoped vehicles, licences, documents, and challans.</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
