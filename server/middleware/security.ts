import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../../src/db/index.ts";
import { auditLogs, users } from "../../src/db/schema.ts";
import { adminAuth } from "../../src/lib/firebase-admin.ts";

export interface AuthUser {
  uid: string;
  email: string;
  fullName: string;
  mobileMasked: string;
  role: "citizen" | "fleet_owner" | "rto_officer" | "admin";
  state: string;
  preferredLanguage: string;
  accessibilityEnabled: boolean;
  isDemoSession: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

const DEMO_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

interface DemoTokenPayload {
  uid: string;
  email: string;
  role: AuthUser["role"];
  exp: number;
}

export function signDemoToken(user: {
  uid: string;
  email: string;
  role: AuthUser["role"];
}): string {
  const payload: DemoTokenPayload = {
    uid: user.uid,
    email: user.email,
    role: user.role,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", DEMO_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");
  return `demo.${encoded}.${sig}`;
}

function verifyDemoToken(token: string): DemoTokenPayload | null {
  if (!token.startsWith("demo.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", DEMO_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as DemoTokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  fullName?: string;
  role?: AuthUser["role"];
  state?: string;
}): Promise<AuthUser> {
  const cleanEmail = params.email.trim().toLowerCase();
  const displayName =
    params.fullName?.trim() || cleanEmail.split("@")[0] || "Citizen User";
  const result = await db
    .insert(users)
    .values({
      uid: params.uid,
      email: cleanEmail,
      fullName: displayName,
      role: params.role || "citizen",
      state: params.state || "Delhi",
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: cleanEmail,
      },
    })
    .returning();

  const row = result[0];
  return {
    uid: row.uid,
    email: row.email,
    fullName: row.fullName,
    mobileMasked: row.mobileMasked,
    role: row.role as AuthUser["role"],
    state: row.state,
    preferredLanguage: row.preferredLanguage,
    accessibilityEnabled: row.accessibilityEnabled,
    isDemoSession: row.uid.startsWith("demo_"),
  };
}

export async function resolveOptionalAuth(
  req: AuthenticatedRequest
): Promise<AuthUser | undefined> {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return undefined;
  const token = header.slice(7).trim();
  if (!token) return undefined;

  // 1. Check hackathon demo signed token
  if (token.startsWith("demo.")) {
    const demoPayload = verifyDemoToken(token);
    if (!demoPayload) return undefined;
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, demoPayload.uid));
    if (!rows.length) return undefined;
    const row = rows[0];
    return {
      uid: row.uid,
      email: row.email,
      fullName: row.fullName,
      mobileMasked: row.mobileMasked,
      role: row.role as AuthUser["role"],
      state: row.state,
      preferredLanguage: row.preferredLanguage,
      accessibilityEnabled: row.accessibilityEnabled,
      isDemoSession: true,
    };
  }

  // 2. Verify Firebase ID Token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@firebase.parivahan-one.local`;
    return await getOrCreateUser({
      uid: decoded.uid,
      email,
      fullName: decoded.name || email.split("@")[0],
    });
  } catch {
    return undefined;
  }
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await resolveOptionalAuth(req);
    if (!user) {
      res.status(401).json({
        error: "Authentication required. Sign in with Google or a demo citizen account.",
      });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    console.error("Auth verification failed:", err);
    res.status(401).json({ error: "Invalid or expired session token." });
  }
};

export const requireRole = (...allowedRoles: AuthUser["role"][]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: `Access denied. Requires role: ${allowedRoles.join(" or ")}.`,
      });
      return;
    }
    next();
  };
};

// Sliding-window API rate limiter
const rateBuckets = new Map<string, number[]>();

export function rateLimitMiddleware(maxRequests = 120, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${ip}:${req.path.startsWith("/api/ai") ? "ai" : "api"}`;
    const limit = req.path.startsWith("/api/ai") ? 25 : maxRequests;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= limit) {
      res.setHeader("Retry-After", "60");
      res.status(429).json({
        error: "Rate limit exceeded. Please wait before sending more requests.",
      });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
}) {
  try {
    await db.insert(auditLogs).values(params);
  } catch (err) {
    console.error("Failed to persist audit log:", err);
  }
}

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length < 4) return "XXXXXX0000";
  return `XXXXXX${digits.slice(-4)}`;
}
