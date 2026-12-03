import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import {
  applications,
  appointments,
  challans,
  documents,
  drivingLicences,
  grievances,
  notifications,
  payments,
  rtoOffices,
  users,
  vehicles,
} from "./src/db/schema.ts";
import {
  type AuthenticatedRequest,
  maskMobile,
  rateLimitMiddleware,
  recordAuditLog,
  requireAuth,
  requireRole,
  resolveOptionalAuth,
  signDemoToken,
} from "./server/middleware/security.ts";
import { ensureDatabaseSeeded } from "./server/services/seedService.ts";
import {
  adminService,
  analyzeFraudChallan,
  applicationService,
  appointmentService,
  challanService,
  citizenService,
  documentService,
  feeCalculatorService,
  grievanceService,
  vehicleService,
} from "./server/services/domainServices.ts";
import { runParivahanOneAssistant } from "./server/services/aiService.ts";
import { translateTextBatch } from "./server/services/translateService.ts";
import { OPENAPI_SPEC, renderSwaggerHtml } from "./server/services/openApiSpec.ts";

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const PUBLIC_FAQS = [
  {
    id: "faq-prototype",
    category: "Platform Notice",
    question: "Is Parivahan One an official Government of India website?",
    answer:
      "No. Parivahan One is an independent prototype platform engineered for demonstration, UX modernization, and end-to-end transport workflow testing. All DigiLocker, mParivahan, payment, and RTO records are simulated inside PostgreSQL.",
  },
  {
    id: "faq-sarathi",
    category: "Driving Licence (SARATHI)",
    question: "What age and documents are validated for Learner & Driving Licence applications?",
    answer:
      "Applicants must be at least 16 years old for Gearless Two-Wheelers (MCWOG) with guardian consent, or 18+ for LMV/MCWG. Address & identity can be pre-filled via Smart Document OCR (Tesseract) right in your browser.",
  },
  {
    id: "faq-vahan",
    category: "Vehicle Registration (VAHAN)",
    question: "How do state-specific rules affect road tax and EV exemptions?",
    answer:
      "Road tax percentages vary by state and fuel type. For instance, Delhi and Maharashtra offer 0% EV tax incentives inside our Fee Calculator, whereas Karnataka and Gujarat use distinct state slabs.",
  },
  {
    id: "faq-fraud",
    category: "eChallan & Fraud Safety",
    question: "How does Parivahan One detect fake SMS challans?",
    answer:
      "Our Fraud Analyzer inspects Challan ID syntax (State-RTO-Year-Serial), payment link domains, penalty ranges under the MV Act, and enforcement metadata to warn citizens before they click phishing URLs.",
  },
];

const STATE_ELIGIBILITY_RULES: Record<
  string,
  {
    facelessSarathi: boolean;
    evTaxWaiverPct: number;
    adttMandatory: boolean;
    sakalaOrSlaDays: number;
    notes: string;
  }
> = {
  Delhi: {
    facelessSarathi: true,
    evTaxWaiverPct: 100,
    adttMandatory: true,
    sakalaOrSlaDays: 7,
    notes: "100% Faceless Sarathi & Vahan workflows; ADTT automated track test mandatory at DL-14.",
  },
  Maharashtra: {
    facelessSarathi: true,
    evTaxWaiverPct: 100,
    adttMandatory: true,
    sakalaOrSlaDays: 10,
    notes: "Dealer-point registration & Lok Adalat eChallan settlement active across Mumbai & Pune.",
  },
  Karnataka: {
    facelessSarathi: true,
    evTaxWaiverPct: 80,
    adttMandatory: true,
    sakalaOrSlaDays: 7,
    notes: "SLA-backed processing with instant e-Sign Hypothecation Termination at Koramangala KA-01.",
  },
  "Uttar Pradesh": {
    facelessSarathi: true,
    evTaxWaiverPct: 75,
    adttMandatory: true,
    sakalaOrSlaDays: 12,
    notes: "AIS-140 VLTD verification enforced for commercial permits in Noida UP-16.",
  },
  "Tamil Nadu": {
    facelessSarathi: true,
    evTaxWaiverPct: 100,
    adttMandatory: false,
    sakalaOrSlaDays: 7,
    notes: "Contactless DL renewal and Smart Card RC issuance across Chennai Central TN-01.",
  },
  Gujarat: {
    facelessSarathi: true,
    evTaxWaiverPct: 50,
    adttMandatory: true,
    sakalaOrSlaDays: 8,
    notes: "ADTT automated testing and lump-sum lifetime road tax calculation in Ahmedabad GJ-01.",
  },
  Telangana: {
    facelessSarathi: true,
    evTaxWaiverPct: 100,
    adttMandatory: true,
    sakalaOrSlaDays: 7,
    notes: "T-App Folio & RTA Khairatabad TG-09 contactless slot booking with 100% EV tax exemption.",
  },
  Haryana: {
    facelessSarathi: true,
    evTaxWaiverPct: 75,
    adttMandatory: true,
    sakalaOrSlaDays: 10,
    notes: "Saral Haryana integrated contactless Sarathi DL & automated ADTT drive track at Gurugram HR-26.",
  },
  Rajasthan: {
    facelessSarathi: true,
    evTaxWaiverPct: 50,
    adttMandatory: true,
    sakalaOrSlaDays: 8,
    notes: "Jhalana Dungri RJ-14 ADTT track testing and state EV rebate active across Jaipur RTO.",
  },
  Chandigarh: {
    facelessSarathi: true,
    evTaxWaiverPct: 100,
    adttMandatory: true,
    sakalaOrSlaDays: 7,
    notes: "UT Chandigarh RLA Sector 17 faceless renewal & 100% EV motor vehicle tax waiver.",
  },
  "West Bengal": {
    facelessSarathi: true,
    evTaxWaiverPct: 50,
    adttMandatory: false,
    sakalaOrSlaDays: 10,
    notes: "Beltala Kolkata WB-01 PVD online Vahan & Sarathi counter with eChallan disposal.",
  },
  Kerala: {
    facelessSarathi: true,
    evTaxWaiverPct: 75,
    adttMandatory: true,
    sakalaOrSlaDays: 7,
    notes: "Kerala MVD automated testing & AI camera eChallan grievance integration at KL-01 & KL-07.",
  },
};

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const demoLoginSchema = z.object({
  role: z.enum(["citizen", "fleet_owner", "admin"]),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(60),
  role: z.enum(["citizen", "fleet_owner"]).optional(),
});

const preferencesSchema = z.object({
  state: z.string().trim().min(2).max(60).optional(),
  preferredLanguage: z.string().trim().min(2).max(10).optional(),
  accessibilityEnabled: z.boolean().optional(),
});

const createApplicationSchema = z.object({
  applicantName: z.string().trim().min(2, "Applicant full name is required").max(120),
  mobile: z.string().trim().regex(/^\d{10}$/, "Enter a valid 10-digit Indian mobile number"),
  dob: z.string().trim().optional(),
  module: z.enum(["SARATHI", "VAHAN"]),
  category: z.string().trim().min(2).max(80),
  serviceName: z.string().trim().min(2).max(160),
  rtoCode: z.string().trim().min(3).max(12),
  vehicleRegNo: z.string().trim().max(20).optional(),
  dlNumber: z.string().trim().max(30).optional(),
  vehicleClass: z.string().trim().max(40).optional(),
  feeAmount: z.number().int().min(0).max(500000).optional(),
  formPayload: z.record(z.string(), z.unknown()).optional(),
});

const addVehicleSchema = z.object({
  regNo: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}\d{1,2}[A-Za-z]{1,3}\d{3,4}$/, "Use valid Indian registration format e.g. DL01AB1234"),
  makerModel: z.string().trim().min(2).max(100),
  fuelType: z.string().trim().min(2).max(40),
  vehicleClass: z.string().trim().min(2).max(60),
  engineCc: z.number().int().min(0).max(10000).default(1498),
  rtoCode: z.string().trim().min(3).max(12),
});

const geofenceSchema = z.object({
  regNo: z.string().trim().min(4).max(20),
  enabled: z.boolean().optional(),
  zoneName: z.string().trim().min(2).max(80).optional(),
  radiusMeters: z.number().int().min(500).max(100000).optional(),
  simulateBreach: z.boolean().optional(),
  returnInside: z.boolean().optional(),
  centerLat: z.number().min(-90).max(90).optional(),
  centerLng: z.number().min(-180).max(180).optional(),
  setLiveLocation: z.boolean().optional(),
});

const liveLocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const payChallanSchema = z.object({
  method: z.enum(["UPI", "NETBANKING", "CARD", "TREASURY_DEMO"]).default("UPI"),
});

const fraudCheckSchema = z.object({
  challanId: z.string().trim().min(3).max(60),
  regNo: z.string().trim().min(3).max(20),
  amount: z.number().min(0).max(1000000),
  location: z.string().trim().max(150).default("Reported SMS Notice"),
  paymentUrl: z.string().trim().max(300).optional(),
});

const ocrSaveSchema = z.object({
  docType: z.enum(["DL", "RC", "INSURANCE", "PUCC", "FITNESS", "PERMIT", "TAX"]),
  title: z.string().trim().min(3).max(120),
  refNumber: z.string().trim().min(3).max(40),
  vehicleRegNo: z.string().trim().max(20).optional(),
  validUpto: z.string().trim().min(4).max(25),
  ocrText: z.string().trim().min(2).max(4000),
});

const qrVerifySchema = z.object({
  payload: z.string().trim().min(3).max(300),
});

const appointmentSchema = z.object({
  applicantName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().regex(/^\d{10}$/, "Valid 10-digit mobile required"),
  rtoCode: z.string().trim().min(3).max(12),
  serviceType: z.string().trim().min(3).max(120),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  timeSlot: z.string().trim().min(3).max(40),
  applicationId: z.string().trim().max(40).optional(),
});

const grievanceSchema = z.object({
  category: z.string().trim().min(2).max(60),
  referenceId: z.string().trim().min(2).max(60),
  subject: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(2000),
});

const feeCalcSchema = z.object({
  module: z.enum(["SARATHI", "VAHAN"]),
  serviceType: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(60),
  vehicleClass: z.string().trim().min(2).max(80),
  fuelType: z.string().trim().min(2).max(40),
  vehiclePriceInr: z.number().min(10000).max(50000000),
  engineCc: z.number().min(0).max(10000).default(1200),
  daysLate: z.number().min(0).max(3650).default(0),
});

const aiAssistantSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  language: z.string().trim().min(2).max(40).default("English"),
  history: z
    .array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(1500) }))
    .max(12)
    .default([]),
});

const translateSchema = z.object({
  targetLang: z.string().trim().min(2).max(10),
  texts: z.array(z.string().max(1000)).max(80),
});

const adminReviewSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  remarks: z.string().trim().max(500).default(""),
});

const adminGrievanceSchema = z.object({
  status: z.enum(["IN_REVIEW", "RESOLVED", "REJECTED"]),
  remarks: z.string().trim().min(2).max(500),
});

function handleZodError(res: Response, parsed: z.ZodSafeParseError<unknown>) {
  res.status(400).json({
    error: parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "),
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));
  app.use("/api", rateLimitMiddleware(140, 60_000));

  // Lazy PostgreSQL seeding middleware — avoids eager startup DB probes
  app.use("/api", async (req: Request, res: Response, next: NextFunction) => {
    if (req.path === "/health" || req.path === "/openapi.json" || req.path === "/docs") {
      next();
      return;
    }
    try {
      await ensureDatabaseSeeded();
      next();
    } catch (err) {
      console.error("Database initialization failed:", err);
      res.status(503).json({ error: "PostgreSQL service temporarily unavailable. Please retry." });
    }
  });

  // Health & OpenAPI Docs
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      service: "parivahan-one-prototype",
      database: "postgresql-drizzle",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/openapi.json", (_req: Request, res: Response) => {
    res.json(OPENAPI_SPEC);
  });

  app.get("/api/docs", (_req: Request, res: Response) => {
    res.type("html").send(renderSwaggerHtml());
  });

  // Public Overview & State Registry
  app.get("/api/public/overview", async (req: AuthenticatedRequest, res: Response) => {
    try {
      const stateFilter = typeof req.query.state === "string" ? req.query.state.trim() : "";
      const allRtos = await db.select().from(rtoOffices);
      const rtos = stateFilter && stateFilter !== "All"
        ? allRtos.filter((r) => r.state.toLowerCase() === stateFilter.toLowerCase())
        : allRtos;

      const optionalUser = await resolveOptionalAuth(req);
      let userCounts = { vehicles: 0, applications: 0, pendingChallans: 0, unreadNotifications: 0 };
      if (optionalUser) {
        const dash = await citizenService.getDashboardOverview(optionalUser.uid);
        userCounts = {
          vehicles: dash.counts.vehicles,
          applications: dash.counts.applications,
          pendingChallans: dash.counts.pendingChallans,
          unreadNotifications: dash.counts.unreadNotifications,
        };
      }

      res.json({
        rtos,
        allStates: Array.from(new Set(allRtos.map((r) => r.state))),
        stateRules: STATE_ELIGIBILITY_RULES,
        faqs: PUBLIC_FAQS,
        publicStats: {
          rtoCount: allRtos.length,
          smartTrackCount: allRtos.filter((r) => r.hasSmartTrack).length,
          avgWaitMins: Math.round(
            allRtos.reduce((sum, r) => sum + r.avgWaitMins, 0) / Math.max(1, allRtos.length)
          ),
          supportedLanguages: 11,
        },
        userCounts,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to load public overview." });
    }
  });

  // Live Browser GPS Reverse-Geocode + Nearest Real RTOs Lookup
  app.post("/api/rtos/nearest-live", async (req: Request, res: Response) => {
    const parsed = liveLocationSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const { lat, lng } = parsed.data;
    try {
      const allRtos = await db.select().from(rtoOffices);

      // Free OpenStreetMap Nominatim Reverse Geocode for real live address/city/state
      let liveAddress: {
        displayName: string;
        locality: string;
        city: string;
        state: string;
        postcode: string;
        country: string;
      } = {
        displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        locality: "Detected GPS Coordinates",
        city: "",
        state: "",
        postcode: "",
        country: "",
      };

      try {
        const revResp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
          {
            headers: {
              "User-Agent": "ParivahanOnePrototype/1.0 (https://parivahan-one.demo)",
              "Accept-Language": "en",
            },
            signal: AbortSignal.timeout(4500),
          }
        );
        if (revResp.ok) {
          const revJson = (await revResp.json()) as {
            display_name?: string;
            address?: {
              suburb?: string;
              neighbourhood?: string;
              road?: string;
              city?: string;
              town?: string;
              village?: string;
              state_district?: string;
              state?: string;
              postcode?: string;
              country?: string;
            };
          };
          const a = revJson.address || {};
          const resolvedCity = a.city || a.town || a.village || a.state_district || "";
          const resolvedLocality = a.suburb || a.neighbourhood || a.road || resolvedCity || "Detected GPS Point";
          liveAddress = {
            displayName: revJson.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            locality: resolvedLocality,
            city: resolvedCity,
            state: a.state || "",
            postcode: a.postcode || "",
            country: a.country || "",
          };
        }
      } catch {
        // Proceed smoothly with coordinates if offline/throttled
      }

      const rankedRtos = allRtos
        .map((r) => ({
          ...r,
          distanceKm: Number((haversineMeters(lat, lng, r.lat, r.lng) / 1000).toFixed(2)),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      // Query real nearby RTO / Transport Offices around the live GPS area via OSM Nominatim
      let nearbyOsmRtos: Array<{ name: string; address: string; lat: number; lng: number; distanceKm: number }> = [];
      if (liveAddress.city || liveAddress.state) {
        try {
          const qText = `Regional Transport Office ${liveAddress.city || liveAddress.state}`;
          const osmResp = await fetch(
            `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(qText)}&limit=3`,
            {
              headers: {
                "User-Agent": "ParivahanOnePrototype/1.0 (https://parivahan-one.demo)",
                "Accept-Language": "en",
              },
              signal: AbortSignal.timeout(3500),
            }
          );
          if (osmResp.ok) {
            const osmJson = (await osmResp.json()) as Array<{
              display_name?: string;
              name?: string;
              lat?: string;
              lon?: string;
            }>;
            nearbyOsmRtos = (osmJson || [])
              .filter((o) => o.lat && o.lon)
              .map((o) => {
                const oLat = Number(o.lat);
                const oLng = Number(o.lon);
                return {
                  name: o.name || "Regional Transport Office",
                  address: o.display_name || "",
                  lat: oLat,
                  lng: oLng,
                  distanceKm: Number((haversineMeters(lat, lng, oLat, oLng) / 1000).toFixed(2)),
                };
              })
              .sort((a, b) => a.distanceKm - b.distanceKm);
          }
        } catch {
          // Optional enrichment
        }
      }

      res.json({
        liveAddress,
        nearestRto: rankedRtos[0] || null,
        rankedRtos: rankedRtos.slice(0, 8),
        nearbyOsmRtos,
      });
    } catch (err) {
      console.error("Live nearest RTO error:", err);
      res.status(500).json({ error: "Failed to resolve live location RTO data." });
    }
  });

  // Auth & Profile Routes
  app.post("/api/auth/demo-login", async (req: Request, res: Response) => {
    const parsed = demoLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const uidMap = {
      citizen: "demo_aarav",
      fleet_owner: "demo_priya",
      admin: "demo_officer",
    } as const;
    const uid = uidMap[parsed.data.role];
    const rows = await db.select().from(users).where(eq(users.uid, uid));
    if (!rows.length) {
      res.status(404).json({ error: "Demo account not seeded yet." });
      return;
    }
    const row = rows[0];
    const token = signDemoToken({
      uid: row.uid,
      email: row.email,
      role: row.role as "citizen" | "fleet_owner" | "rto_officer" | "admin",
    });

    await recordAuditLog({
      actorUid: row.uid,
      actorRole: row.role,
      action: "DEMO_LOGIN",
      resourceType: "SESSION",
      resourceId: row.uid,
      summary: `Signed in via demo role (${row.role})`,
    });

    res.json({
      token,
      user: {
        uid: row.uid,
        email: row.email,
        fullName: row.fullName,
        mobileMasked: row.mobileMasked,
        role: row.role,
        state: row.state,
        preferredLanguage: row.preferredLanguage,
        accessibilityEnabled: row.accessibilityEnabled,
        isDemoSession: true,
      },
    });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.patch("/api/auth/profile", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const user = req.authUser!;
    const updates: Record<string, unknown> = {
      fullName: parsed.data.fullName,
      state: parsed.data.state,
    };
    if (parsed.data.role && user.role !== "admin" && user.role !== "rto_officer") {
      updates.role = parsed.data.role;
    }
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, user.uid))
      .returning();

    res.json({
      user: {
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        mobileMasked: updated.mobileMasked,
        role: updated.role,
        state: updated.state,
        preferredLanguage: updated.preferredLanguage,
        accessibilityEnabled: updated.accessibilityEnabled,
        isDemoSession: user.isDemoSession,
      },
    });
  });

  app.patch("/api/citizen/preferences", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const updated = await citizenService.updatePreferences(req.authUser!.uid, parsed.data);
    res.json({ user: updated });
  });

  // Citizen 360 Dashboard
  app.get("/api/citizen/dashboard", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const overview = await citizenService.getDashboardOverview(req.authUser!.uid);
      res.json(overview);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to load citizen dashboard." });
    }
  });

  // Applications (Sarathi & Vahan)
  app.get("/api/applications", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const moduleFilter = typeof req.query.module === "string" ? req.query.module : undefined;
    const list = await applicationService.listForUser(req.authUser!.uid, q, moduleFilter);
    res.json({ applications: list });
  });

  app.get("/api/applications/find", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.query.name === "string" ? req.query.name : "";
    const rtoCode = typeof req.query.rtoCode === "string" ? req.query.rtoCode : undefined;
    if (name.trim().length < 2) {
      res.status(400).json({ error: "Enter at least 2 characters of applicant name." });
      return;
    }
    const matches = await applicationService.findApplicationNumbers(req.authUser!.uid, name, rtoCode);
    res.json({ applications: matches });
  });

  app.post("/api/applications", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const data = parsed.data;

    // Automatic Business Rule Validation
    if (data.module === "SARATHI" && data.dob) {
      const dobDate = new Date(data.dob);
      if (Number.isNaN(dobDate.getTime())) {
        res.status(400).json({ error: "Invalid Date of Birth provided." });
        return;
      }
      const age = (Date.now() - dobDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      const minAge = data.vehicleClass === "MCWOG" && data.category === "Learner Licence" ? 16 : 18;
      if (age < minAge) {
        res.status(400).json({
          error: `Applicant age (${Math.floor(age)}) does not meet minimum requirement of ${minAge} years for ${data.vehicleClass || data.serviceName}.`,
        });
        return;
      }
    }
    if (data.module === "VAHAN" && data.serviceName !== "New Vehicle Registration" && !data.vehicleRegNo) {
      res.status(400).json({ error: "Vehicle registration number is required for existing RC services." });
      return;
    }

    const rtoRows = await db.select().from(rtoOffices).where(eq(rtoOffices.code, data.rtoCode.toUpperCase()));
    const rto = rtoRows[0] ?? (await db.select().from(rtoOffices))[0];
    const calc = feeCalculatorService.calculate({
      module: data.module,
      serviceType: data.serviceName,
      state: rto.state,
      vehicleClass: data.vehicleClass || "Motor Car (LMV)",
      fuelType: "PETROL",
      vehiclePriceInr: 750000,
      engineCc: 1197,
      daysLate: 0,
    });

    const created = await applicationService.createApplication({
      userUid: req.authUser!.uid,
      actorRole: req.authUser!.role,
      applicantName: data.applicantName,
      mobile: data.mobile,
      module: data.module,
      category: data.category,
      serviceName: data.serviceName,
      rtoCode: rto.code,
      vehicleRegNo: data.vehicleRegNo?.toUpperCase(),
      dlNumber: data.dlNumber?.toUpperCase(),
      feeAmount: data.feeAmount ?? calc.totalAmount,
      formPayload: data.formPayload || { dob: data.dob, vehicleClass: data.vehicleClass },
    });
    res.status(201).json({ application: created });
  });

  app.patch("/api/applications/:id/withdraw", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const updated = await applicationService.cancelApplication(
        req.authUser!.uid,
        req.authUser!.role,
        String(req.params.id || "")
      );
      if (!updated) {
        res.status(404).json({ error: "Application not found in your account." });
        return;
      }
      res.json({ application: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Unable to withdraw application." });
    }
  });

  // Vehicles & Geofencing
  app.post("/api/vehicles", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = addVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const existing = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.regNo, parsed.data.regNo.toUpperCase()));
    if (existing.length > 0) {
      res.status(409).json({ error: `Vehicle ${parsed.data.regNo.toUpperCase()} already exists in registry.` });
      return;
    }
    const created = await vehicleService.addVehicle({
      userUid: req.authUser!.uid,
      actorRole: req.authUser!.role,
      ownerName: req.authUser!.fullName,
      ...parsed.data,
    });
    res.status(201).json({ vehicle: created });
  });

  app.post("/api/vehicles/tick-telemetry", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const list = await vehicleService.tickTelemetry(req.authUser!.uid);
    res.json({ vehicles: list });
  });

  app.post("/api/vehicles/geofence", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = geofenceSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const cleanReg = parsed.data.regNo.toUpperCase();
    const rows = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.regNo, cleanReg), eq(vehicles.userUid, req.authUser!.uid)));
    if (!rows.length) {
      res.status(404).json({ error: `Vehicle ${cleanReg} not found in your account.` });
      return;
    }
    const v = rows[0];
    const currentGuardian = v.guardianJson as {
      enabled: boolean;
      zoneName: string;
      centerLat: number;
      centerLng: number;
      radiusMeters: number;
      breached: boolean;
      lastBreachAt: string | null;
    };

    const nextGuardian = {
      ...currentGuardian,
      enabled: parsed.data.enabled ?? currentGuardian.enabled,
      zoneName: parsed.data.zoneName ?? currentGuardian.zoneName,
      radiusMeters: parsed.data.radiusMeters ?? currentGuardian.radiusMeters,
      centerLat: parsed.data.centerLat ?? currentGuardian.centerLat,
      centerLng: parsed.data.centerLng ?? currentGuardian.centerLng,
    };

    let nextLat = v.lat;
    let nextLng = v.lng;
    let nextLabel = v.locationLabel;

    if (parsed.data.setLiveLocation && parsed.data.centerLat !== undefined && parsed.data.centerLng !== undefined) {
      nextLat = Number(parsed.data.centerLat.toFixed(5));
      nextLng = Number(parsed.data.centerLng.toFixed(5));
      nextLabel = `Live Browser GPS (${parsed.data.zoneName || "Synced Zone"})`;
    } else if (parsed.data.simulateBreach) {
      const deg = (nextGuardian.radiusMeters + 1500) / 111000;
      nextLat = Number((nextGuardian.centerLat + deg).toFixed(5));
      nextLng = Number((nextGuardian.centerLng + deg * 0.5).toFixed(5));
      nextLabel = `Outside ${nextGuardian.zoneName} (+1.5 km breach)`;
    } else if (parsed.data.returnInside) {
      nextLat = Number((nextGuardian.centerLat + 0.003).toFixed(5));
      nextLng = Number((nextGuardian.centerLng - 0.002).toFixed(5));
      nextLabel = `Inside ${nextGuardian.zoneName}`;
    }

    const dist = haversineMeters(nextLat, nextLng, nextGuardian.centerLat, nextGuardian.centerLng);
    nextGuardian.breached = nextGuardian.enabled && dist > nextGuardian.radiusMeters;
    if (nextGuardian.breached) {
      nextGuardian.lastBreachAt = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
    }

    const [updated] = await db
      .update(vehicles)
      .set({
        lat: nextLat,
        lng: nextLng,
        locationLabel: nextLabel,
        guardianJson: nextGuardian,
      })
      .where(eq(vehicles.regNo, cleanReg))
      .returning();

    if (nextGuardian.breached) {
      await db.insert(notifications).values({
        userUid: req.authUser!.uid,
        type: "GEOFENCE",
        title: `Guardian Breach: ${cleanReg}`,
        message: `${cleanReg} moved ${dist}m from ${nextGuardian.zoneName} (limit ${nextGuardian.radiusMeters}m).`,
        severity: "critical",
        read: false,
        actionTab: "rto-finder",
      });
    }

    res.json({ vehicle: updated, distanceMeters: dist });
  });

  app.get("/api/vehicles/lookup/:regNo", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const clean = String(req.params.regNo || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const rows = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.regNo, clean), eq(vehicles.userUid, req.authUser!.uid)));
    if (!rows.length) {
      res.status(404).json({ error: `Vehicle ${clean} not found under your account.` });
      return;
    }
    res.json({ vehicle: rows[0] });
  });

  // eChallan & Payments
  app.get("/api/challans", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const list = await challanService.listAndSearch(req.authUser!.uid, q);
    res.json({ challans: list });
  });

  app.post("/api/challans/:id/pay", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = payChallanSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    try {
      const updated = await challanService.payChallan(
        req.authUser!.uid,
        req.authUser!.role,
        String(req.params.id || ""),
        parsed.data.method
      );
      if (!updated) {
        res.status(404).json({ error: "Challan not found under your account." });
        return;
      }
      res.json({ challan: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Payment failed." });
    }
  });

  app.post("/api/challans/verify-fraud", (req: Request, res: Response) => {
    const parsed = fraudCheckSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const analysis = analyzeFraudChallan(parsed.data);
    res.json(analysis);
  });

  // Public Masked eChallan Status Lookup (matches real Parivahan eChallan public check without leaking PII)
  app.get("/api/challans/public-lookup", async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim().toUpperCase() : "";
    if (q.length < 4) {
      res.status(400).json({ error: "Enter at least 4 characters of Vehicle Reg No or Challan ID." });
      return;
    }
    const all = await db.select().from(challans).orderBy(desc(challans.createdAt));
    const matches = all
      .filter((c) => c.challanId.toUpperCase().includes(q) || c.regNo.toUpperCase().includes(q))
      .slice(0, 6)
      .map((c) => ({
        challanId: c.challanId,
        regNoMasked: `${c.regNo.slice(0, 4)}****${c.regNo.slice(-2)}`,
        offence: c.offence,
        section: c.section,
        amount: c.amount,
        status: c.status,
        state: c.state,
        issuedAt: c.issuedAt,
        fraudRiskScore: c.fraudRiskScore,
      }));
    res.json({ matches });
  });

  // Public Masked Application Status Lookup (matches real Sarathi/Vahan Know Your Application Status)
  app.get("/api/applications/public-status/:id", async (req: Request, res: Response) => {
    const appId = String(req.params.id || "").trim().toUpperCase();
    if (appId.length < 6) {
      res.status(400).json({ error: "Enter a valid Application ID (e.g. P1-SAR-DL14-10048)." });
      return;
    }
    const rows = await db.select().from(applications).where(eq(applications.id, appId));
    if (!rows.length) {
      res.status(404).json({ error: `No application found matching "${appId}".` });
      return;
    }
    const a = rows[0];
    res.json({
      application: {
        id: a.id,
        module: a.module,
        serviceName: a.serviceName,
        rtoCode: a.rtoCode,
        rtoName: a.rtoName,
        state: a.state,
        submittedDate: a.submittedDate,
        estimatedCompletion: a.estimatedCompletion,
        currentStage: a.currentStage,
        overallStatus: a.overallStatus,
        milestonesJson: a.milestonesJson,
      },
    });
  });

  app.get("/api/payments", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const list = await db
      .select()
      .from(payments)
      .where(eq(payments.userUid, req.authUser!.uid))
      .orderBy(desc(payments.createdAt));
    res.json({ payments: list });
  });

  // Digital Documents, OCR & QR Verification
  app.get("/api/documents", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const [docs, dls] = await Promise.all([
      db.select().from(documents).where(eq(documents.userUid, req.authUser!.uid)),
      db.select().from(drivingLicences).where(eq(drivingLicences.userUid, req.authUser!.uid)),
    ]);
    res.json({ documents: docs, licences: dls });
  });

  app.post("/api/documents/ocr-save", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = ocrSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const created = await documentService.saveOcrDocument({
      userUid: req.authUser!.uid,
      ...parsed.data,
    });
    await recordAuditLog({
      actorUid: req.authUser!.uid,
      actorRole: req.authUser!.role,
      action: "OCR_SAVE_DOCUMENT",
      resourceType: "DOCUMENT",
      resourceId: created.docId,
      summary: `Saved OCR document ${parsed.data.docType} (${parsed.data.refNumber})`,
    });
    res.status(201).json({ document: created });
  });

  app.post("/api/documents/verify-qr", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = qrVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const needle = parsed.data.payload.trim().toUpperCase();
    const userDocs = await db.select().from(documents).where(eq(documents.userUid, req.authUser!.uid));
    const matched = userDocs.find(
      (d) =>
        d.qrCodePayload.toUpperCase() === needle ||
        d.refNumber.toUpperCase() === needle ||
        d.docId.toUpperCase() === needle ||
        d.mparivahanToken.toUpperCase() === needle
    );

    if (matched) {
      res.json({
        verified: true,
        source: "Parivahan One Digital Wallet (Simulated Signature)",
        document: matched,
      });
      return;
    }
    const validSyntax = needle.startsWith("PARIVAHAN-ONE|") || needle.startsWith("MPV-");
    res.json({
      verified: false,
      source: validSyntax ? "Format recognized, not linked to signed-in account" : "Unrecognized QR signature",
      document: null,
    });
  });

  // Smart RTO Appointments
  app.get("/api/appointments", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const list = await db
      .select()
      .from(appointments)
      .where(eq(appointments.userUid, req.authUser!.uid))
      .orderBy(desc(appointments.createdAt));
    res.json({ appointments: list });
  });

  app.post("/api/appointments", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = appointmentSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const apt = await appointmentService.bookSlot({
      userUid: req.authUser!.uid,
      actorRole: req.authUser!.role,
      ...parsed.data,
    });
    res.status(201).json({ appointment: apt });
  });

  // Grievances
  app.get("/api/grievances", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const list = await db
      .select()
      .from(grievances)
      .where(eq(grievances.userUid, req.authUser!.uid));
    res.json({ grievances: list });
  });

  app.post("/api/grievances", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = grievanceSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const created = await grievanceService.create({
      userUid: req.authUser!.uid,
      actorRole: req.authUser!.role,
      ...parsed.data,
    });
    res.status(201).json({ grievance: created });
  });

  // Notifications
  app.patch("/api/notifications/read-all", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.userUid, req.authUser!.uid));
    res.json({ ok: true });
  });

  // Fee Calculator
  app.post("/api/fee-calculator", (req: Request, res: Response) => {
    const parsed = feeCalcSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    const estimate = feeCalculatorService.calculate(parsed.data);
    res.json(estimate);
  });

  // Gemini Multilingual AI Assistant
  app.post("/api/ai/assistant", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = aiAssistantSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    try {
      const result = await runParivahanOneAssistant({
        userUid: req.authUser!.uid,
        message: parsed.data.message,
        language: parsed.data.language,
        history: parsed.data.history,
      });
      res.json(result);
    } catch (err) {
      console.error("AI assistant error:", err);
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : "AI Assistant is temporarily unavailable. Check server GEMINI_API_KEY.",
      });
    }
  });

  // Whole-Page Batch Translation (Google Cloud Translate API v2 + Gemini fallback)
  app.post("/api/translate", async (req: Request, res: Response) => {
    const parsed = translateSchema.safeParse(req.body);
    if (!parsed.success) {
      handleZodError(res, parsed);
      return;
    }
    try {
      const result = await translateTextBatch(parsed.data.texts, parsed.data.targetLang);
      res.json(result);
    } catch (err) {
      console.error("Translate endpoint error:", err);
      res.json({ translations: parsed.data.texts, provider: "passthrough" });
    }
  });

  // Admin & RTO Officer Console (RBAC Protected)
  app.get(
    "/api/admin/dashboard",
    requireAuth,
    requireRole("admin", "rto_officer"),
    async (req: AuthenticatedRequest, res: Response) => {
      const page = Math.max(1, Number(req.query.page || 1));
      const pageSize = Math.min(25, Math.max(5, Number(req.query.pageSize || 10)));
      const search = typeof req.query.q === "string" ? req.query.q : "";
      const payload = await adminService.getPaginatedDashboard(page, pageSize, search);
      res.json(payload);
    }
  );

  app.patch(
    "/api/admin/applications/:id/review",
    requireAuth,
    requireRole("admin", "rto_officer"),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = adminReviewSchema.safeParse(req.body);
      if (!parsed.success) {
        handleZodError(res, parsed);
        return;
      }
      const updated = await adminService.reviewApplication(
        req.authUser!.uid,
        String(req.params.id || ""),
        parsed.data.decision,
        parsed.data.remarks
      );
      if (!updated) {
        res.status(404).json({ error: "Application ID not found." });
        return;
      }
      res.json({ application: updated });
    }
  );

  app.patch(
    "/api/admin/grievances/:id",
    requireAuth,
    requireRole("admin", "rto_officer"),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = adminGrievanceSchema.safeParse(req.body);
      if (!parsed.success) {
        handleZodError(res, parsed);
        return;
      }
      const updated = await adminService.resolveGrievance(
        req.authUser!.uid,
        String(req.params.id || ""),
        parsed.data.status,
        parsed.data.remarks
      );
      if (!updated) {
        res.status(404).json({ error: "Grievance ID not found." });
        return;
      }
      res.json({ grievance: updated });
    }
  );

  // Vite / Static Frontend Serving
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("/{*path}", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Parivahan One prototype listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
