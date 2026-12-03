import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "../../src/db/index.ts";
import {
  applications,
  appointments,
  auditLogs,
  challans,
  documents,
  drivingLicences,
  grievances,
  notifications,
  payments,
  rtoOffices,
  users,
  vehicles,
} from "../../src/db/schema.ts";
import { maskMobile, recordAuditLog } from "../middleware/security.ts";

function nowIst(): string {
  return (
    new Date()
      .toLocaleString("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
      .replace(",", "") + " IST"
  );
}

// 1. Fraud & Fake Challan Verification Engine
export function analyzeFraudChallan(input: {
  challanId: string;
  regNo: string;
  amount: number;
  location: string;
  paymentUrl?: string;
  issuedAt?: string;
}) {
  const flags: string[] = [];
  let riskScore = 5;

  const cleanId = input.challanId.trim().toUpperCase();
  if (!/^CH-[A-Z]{2}\d{2}-\d{4}-\d{4,6}$/.test(cleanId)) {
    riskScore += 42;
    flags.push("Challan ID format does not match standard State-RTO pattern (CH-XX00-YYYY-NNNNN)");
  }
  if (cleanId.includes("FAKE") || cleanId.includes("SMS") || cleanId.includes("TEST")) {
    riskScore += 35;
    flags.push("Suspicious keyword or third-party SMS identifier detected");
  }
  if (input.paymentUrl) {
    const urlLower = input.paymentUrl.toLowerCase();
    if (!urlLower.includes("parivahan") && !urlLower.includes("gov.in")) {
      riskScore += 45;
      flags.push("Unverified external payment domain detected (potential phishing URL)");
    }
  }
  if (input.amount > 25000 || input.amount <= 0) {
    riskScore += 20;
    flags.push("Fine amount deviates from standard MV Act penalty slab");
  }
  if (input.location.toLowerCase().includes("unverified")) {
    riskScore += 18;
    flags.push("Missing verified junction camera or enforcement badge location");
  }

  riskScore = Math.min(99, riskScore);
  const verdict =
    riskScore >= 60 ? "HIGH RISK / LIKELY FAKE" : riskScore >= 30 ? "SUSPICIOUS — VERIFY" : "LOW RISK / VERIFIED FORMAT";

  if (flags.length === 0) {
    flags.push("Challan format and MV Act penalty range match standard prototype rules");
  }

  return { riskScore, verdict, flags };
}

// 2. State-Aware Dynamic Fee & Road Tax Calculator
export const feeCalculatorService = {
  calculate(params: {
    module: "SARATHI" | "VAHAN";
    serviceType: string;
    state: string;
    vehicleClass: string;
    fuelType: string;
    vehiclePriceInr: number;
    engineCc: number;
    daysLate: number;
  }) {
    const breakdown: Array<{ label: string; amount: number; rule: string }> = [];

    if (params.module === "SARATHI") {
      const baseMap: Record<string, number> = {
        "Learner Licence": 200,
        "New Driving Licence": 500,
        "Driving Test Appointment": 300,
        "DL Renewal": 400,
        "Duplicate DL": 400,
        "Address Change": 200,
        "Add Vehicle Class": 500,
        "International Driving Permit": 1000,
      };
      const base = baseMap[params.serviceType] ?? 400;
      breakdown.push({ label: `${params.serviceType} Statutory Fee`, amount: base, rule: "CMVR Rule 32" });
      breakdown.push({ label: "Smart Card & Biometric Capture", amount: 200, rule: "Standard Form 7" });
      if (params.daysLate > 30) {
        const latePenalty = Math.min(5000, Math.ceil(params.daysLate / 365) * 1000);
        breakdown.push({ label: "Late Renewal Grace Penalty", amount: latePenalty, rule: "MV Act Sec 15" });
      }
    } else {
      const baseRegMap: Record<string, number> = {
        "New Vehicle Registration": params.vehicleClass.includes("Two") ? 300 : 600,
        "RC Renewal (15 Yrs)": params.vehicleClass.includes("Two") ? 1000 : 5000,
        "Duplicate RC": 500,
        "Ownership Transfer": 500,
        "Hypothecation Termination": 500,
        "NOC Inter-State": 300,
        "Fitness Inspection (Form 38)": 800,
        "National / State Permit": 1650,
      };
      const baseFee = baseRegMap[params.serviceType] ?? 600;
      breakdown.push({ label: `${params.serviceType} Fee`, amount: baseFee, rule: "CMVR Rule 81" });

      if (params.serviceType === "New Vehicle Registration") {
        let taxPct = params.vehiclePriceInr > 1000000 ? 0.1 : 0.08;
        if (params.state === "Karnataka") taxPct += 0.04;
        if (params.state === "Maharashtra") taxPct += 0.02;
        if (params.fuelType.includes("ELECTRIC")) {
          taxPct = params.state === "Delhi" || params.state === "Maharashtra" ? 0 : 0.02;
        }
        const roadTax = Math.round(params.vehiclePriceInr * taxPct);
        breakdown.push({
          label: `${params.state} Road Tax (${Math.round(taxPct * 100)}%)`,
          amount: roadTax,
          rule: params.fuelType.includes("ELECTRIC")
            ? `${params.state} EV Incentive Applied`
            : `${params.state} State Motor Vehicles Taxation`,
        });
        breakdown.push({ label: "HSRP Plate + Smart Card", amount: 550, rule: "Mandatory Rule 50" });
      }
      if (params.daysLate > 0) {
        breakdown.push({ label: "Late Delay Penalty", amount: Math.min(3000, params.daysLate * 50), rule: "State Penalty Slab" });
      }
    }

    const totalAmount = breakdown.reduce((sum, item) => sum + item.amount, 0);
    return { totalAmount, breakdown, state: params.state, disclaimer: "Simulated fee estimate for prototype demonstration." };
  },
};

// 3. Citizen Overview & Profile Service
export const citizenService = {
  async getDashboardOverview(userUid: string) {
    const [userVehicles, userDls, userApps, userChallans, userDocs, userApts, userGrievances, userNotifs] =
      await Promise.all([
        db.select().from(vehicles).where(eq(vehicles.userUid, userUid)),
        db.select().from(drivingLicences).where(eq(drivingLicences.userUid, userUid)),
        db.select().from(applications).where(eq(applications.userUid, userUid)).orderBy(desc(applications.createdAt)),
        db.select().from(challans).where(eq(challans.userUid, userUid)).orderBy(desc(challans.createdAt)),
        db.select().from(documents).where(eq(documents.userUid, userUid)),
        db.select().from(appointments).where(eq(appointments.userUid, userUid)).orderBy(desc(appointments.createdAt)),
        db.select().from(grievances).where(eq(grievances.userUid, userUid)),
        db.select().from(notifications).where(eq(notifications.userUid, userUid)).orderBy(desc(notifications.createdAt)),
      ]);

    const pendingChallans = userChallans.filter((c) => c.status === "Pending");
    const expiringDocs = userDocs.filter((d) => d.status !== "VERIFIED");

    return {
      counts: {
        vehicles: userVehicles.length,
        licences: userDls.length,
        applications: userApps.length,
        pendingChallans: pendingChallans.length,
        pendingChallanAmount: pendingChallans.reduce((s, c) => s + c.amount, 0),
        documents: userDocs.length,
        expiringDocuments: expiringDocs.length,
        appointments: userApts.length,
        openGrievances: userGrievances.filter((g) => g.status !== "RESOLVED").length,
        unreadNotifications: userNotifs.filter((n) => !n.read).length,
      },
      vehicles: userVehicles,
      licences: userDls,
      applications: userApps,
      challans: userChallans,
      documents: userDocs,
      appointments: userApts,
      grievances: userGrievances,
      notifications: userNotifs,
    };
  },

  async updatePreferences(userUid: string, prefs: { state?: string; preferredLanguage?: string; accessibilityEnabled?: boolean }) {
    const updates: Record<string, unknown> = {};
    if (prefs.state) updates.state = prefs.state;
    if (prefs.preferredLanguage) updates.preferredLanguage = prefs.preferredLanguage;
    if (typeof prefs.accessibilityEnabled === "boolean") {
      updates.accessibilityEnabled = prefs.accessibilityEnabled;
    }
    const [updated] = await db.update(users).set(updates).where(eq(users.uid, userUid)).returning();
    return updated;
  },
};

// 4. Driving Licence (SARATHI) & Vehicle (VAHAN) Applications Service
export const applicationService = {
  async listForUser(userUid: string, q?: string, moduleFilter?: string) {
    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.userUid, userUid))
      .orderBy(desc(applications.createdAt));

    return rows.filter((a) => {
      if (moduleFilter && moduleFilter !== "ALL" && a.module !== moduleFilter) return false;
      if (q && q.trim()) {
        const needle = q.trim().toLowerCase();
        return (
          a.id.toLowerCase().includes(needle) ||
          a.applicantName.toLowerCase().includes(needle) ||
          a.serviceName.toLowerCase().includes(needle) ||
          (a.vehicleRegNo?.toLowerCase().includes(needle) ?? false) ||
          (a.dlNumber?.toLowerCase().includes(needle) ?? false)
        );
      }
      return true;
    });
  },

  async findApplicationNumbers(userUid: string, applicantName: string, rtoCode?: string) {
    const rows = await db.select().from(applications).where(eq(applications.userUid, userUid));
    return rows.filter(
      (a) =>
        a.applicantName.toLowerCase().includes(applicantName.trim().toLowerCase()) &&
        (!rtoCode || a.rtoCode.toUpperCase() === rtoCode.toUpperCase())
    );
  },

  async createApplication(params: {
    userUid: string;
    actorRole: string;
    applicantName: string;
    mobile: string;
    module: "SARATHI" | "VAHAN";
    category: string;
    serviceName: string;
    rtoCode: string;
    vehicleRegNo?: string;
    dlNumber?: string;
    feeAmount: number;
    formPayload: Record<string, unknown>;
  }) {
    const rtoRows = await db.select().from(rtoOffices).where(eq(rtoOffices.code, params.rtoCode.toUpperCase()));
    const rto = rtoRows[0] ?? (await db.select().from(rtoOffices))[0];
    const prefix = params.module === "SARATHI" ? "P1-SAR" : "P1-VAH";
    const id = `${prefix}-${rto.code.replace("-", "")}-${Math.floor(10000 + Math.random() * 89999)}`;
    const eta = new Date();
    eta.setDate(eta.getDate() + 7);
    const ts = nowIst();

    const milestones = [
      { step: 1, title: "Application Submitted", department: `Parivahan One ${params.module}`, status: "completed", timestamp: ts, remarks: `Submitted for ${params.serviceName}.` },
      { step: 2, title: "Fee Settlement (Simulated)", department: "e-Treasury Demo", status: "completed", timestamp: ts, remarks: `INR ${params.feeAmount.toLocaleString("en-IN")} paid.` },
      { step: 3, title: "Document & OCR Scrutiny", department: "Faceless Scrutiny Pool", status: "in_progress", timestamp: ts, remarks: "Queued for digital verification." },
      { step: 4, title: params.module === "SARATHI" ? "Biometrics / Track Test" : "Physical / Financer Verification", department: rto.code, status: "pending", timestamp: null, remarks: "Pending Step 3." },
      { step: 5, title: "RTO Officer Approval", department: `${rto.code} Authority`, status: "pending", timestamp: null, remarks: "Pending Step 4." },
      { step: 6, title: "Digital Issuance & Sync", department: "Document Wallet", status: "pending", timestamp: null, remarks: "Available digitally upon approval." },
    ];

    const created = await db.transaction(async (tx) => {
      const [app] = await tx
        .insert(applications)
        .values({
          id,
          userUid: params.userUid,
          applicantName: params.applicantName.trim(),
          mobileMasked: maskMobile(params.mobile),
          module: params.module,
          category: params.category,
          serviceName: params.serviceName,
          rtoCode: rto.code,
          rtoName: rto.name,
          state: rto.state,
          submittedDate: new Date().toISOString().slice(0, 10),
          estimatedCompletion: eta.toISOString().slice(0, 10),
          currentStage: 3,
          overallStatus: "Under Scrutiny",
          feePaid: params.feeAmount,
          paymentStatus: "PAID",
          counterNo: params.module === "SARATHI" ? "Sarathi Counter 01" : "Vahan Counter 02",
          vehicleRegNo: params.vehicleRegNo || null,
          dlNumber: params.dlNumber || null,
          formPayloadJson: params.formPayload,
          milestonesJson: milestones,
        })
        .returning();

      await tx.insert(payments).values({
        paymentId: `PAY-${Math.floor(100000 + Math.random() * 899999)}`,
        userUid: params.userUid,
        targetType: "APPLICATION_FEE",
        targetId: id,
        amount: params.feeAmount,
        method: "UPI",
        status: "SUCCESS",
        receiptNo: `RCPT-${id}`,
        paidAt: ts,
      });

      await tx.insert(notifications).values({
        userUid: params.userUid,
        type: "APPLICATION",
        title: `Application ${id} Submitted`,
        message: `${params.serviceName} registered at ${rto.code} (${rto.city}).`,
        severity: "info",
        read: false,
        actionTab: "tracker",
      });

      return app;
    });

    await recordAuditLog({
      actorUid: params.userUid,
      actorRole: params.actorRole,
      action: "CREATE_APPLICATION",
      resourceType: "APPLICATION",
      resourceId: id,
      summary: `${params.module} request: ${params.serviceName}`,
    });

    return created;
  },

  async cancelApplication(userUid: string, actorRole: string, appId: string) {
    const rows = await db
      .select()
      .from(applications)
      .where(and(eq(applications.id, appId), eq(applications.userUid, userUid)));
    if (!rows.length) return null;
    const app = rows[0];
    if (app.overallStatus === "Approved" || app.overallStatus === "Dispatched") {
      throw new Error("Approved or dispatched applications cannot be withdrawn.");
    }
    const [updated] = await db
      .update(applications)
      .set({ overallStatus: "Withdrawn / Cancelled" })
      .where(eq(applications.id, appId))
      .returning();

    await recordAuditLog({
      actorUid: userUid,
      actorRole,
      action: "WITHDRAW_APPLICATION",
      resourceType: "APPLICATION",
      resourceId: appId,
      summary: `Citizen withdrew application ${appId}`,
    });
    return updated;
  },
};

// 5. eChallan & Transactional Payment Service
export const challanService = {
  async listAndSearch(userUid: string, q?: string) {
    const rows = await db
      .select()
      .from(challans)
      .where(eq(challans.userUid, userUid))
      .orderBy(desc(challans.createdAt));

    if (!q || !q.trim()) return rows;
    const needle = q.trim().toUpperCase();
    return rows.filter(
      (c) =>
        c.challanId.toUpperCase().includes(needle) ||
        c.regNo.toUpperCase().includes(needle) ||
        c.offence.toUpperCase().includes(needle)
    );
  },

  async payChallan(userUid: string, actorRole: string, challanId: string, method: string) {
    const rows = await db
      .select()
      .from(challans)
      .where(and(eq(challans.challanId, challanId), eq(challans.userUid, userUid)));
    if (!rows.length) return null;
    const ch = rows[0];
    if (ch.status === "Paid") throw new Error("Challan is already settled.");
    if (ch.fraudRiskScore >= 60) {
      throw new Error("Payment blocked: High fraud-risk notice cannot be settled until grievance verification.");
    }

    const receiptNo = `ECH-${Math.floor(1000000 + Math.random() * 8999999)}`;
    const txRef = `TXN-P1-${Math.floor(1000000 + Math.random() * 8999999)}`;
    const ts = nowIst();

    const updated = await db.transaction(async (tx) => {
      const [paidCh] = await tx
        .update(challans)
        .set({ status: "Paid", receiptNo, transactionRef: txRef })
        .where(eq(challans.challanId, challanId))
        .returning();

      await tx.insert(payments).values({
        paymentId: `PAY-${Math.floor(100000 + Math.random() * 899999)}`,
        userUid,
        targetType: "CHALLAN",
        targetId: challanId,
        amount: ch.amount,
        method: method || "UPI",
        status: "SUCCESS",
        receiptNo,
        paidAt: ts,
      });

      await tx.insert(notifications).values({
        userUid,
        type: "CHALLAN",
        title: `Challan ${challanId} Settled`,
        message: `Receipt ${receiptNo} issued for INR ${ch.amount.toLocaleString("en-IN")}.`,
        severity: "info",
        read: false,
        actionTab: "echallan",
      });
      return paidCh;
    });

    await recordAuditLog({
      actorUid: userUid,
      actorRole,
      action: "PAY_CHALLAN",
      resourceType: "CHALLAN",
      resourceId: challanId,
      summary: `Settled INR ${ch.amount} (${receiptNo})`,
    });
    return updated;
  },
};

// 6. Vehicle Registration & Telemetry Service
export const vehicleService = {
  async addVehicle(params: {
    userUid: string;
    actorRole: string;
    ownerName: string;
    regNo: string;
    makerModel: string;
    fuelType: string;
    vehicleClass: string;
    engineCc: number;
    rtoCode: string;
  }) {
    const cleanReg = params.regNo.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const rtoRows = await db.select().from(rtoOffices).where(eq(rtoOffices.code, params.rtoCode.toUpperCase()));
    const rto = rtoRows[0] ?? (await db.select().from(rtoOffices))[0];
    const [created] = await db
      .insert(vehicles)
      .values({
        regNo: cleanReg,
        userUid: params.userUid,
        ownerNameMasked: `${params.ownerName.slice(0, 2).toUpperCase()}*** ${params.ownerName.split(" ").pop()?.toUpperCase() || "CITIZEN"}`,
        chassisMasked: `P1CHASSIS****${Math.floor(10 + Math.random() * 89)}`,
        engineMasked: `P1ENG****${Math.floor(100 + Math.random() * 899)}`,
        makerModel: params.makerModel.trim(),
        fuelType: params.fuelType,
        vehicleClass: params.vehicleClass,
        engineCc: params.engineCc,
        rtoCode: rto.code,
        state: rto.state,
        registrationDate: new Date().toISOString().slice(0, 10),
        fitnessValidUpto: "2039-12-01",
        insuranceValidUpto: "2027-12-01",
        insuranceProvider: "Simulated Comprehensive Cover",
        policyNo: `POL-${cleanReg}-2026`,
        puccValidUpto: params.fuelType.includes("ELECTRIC") ? "Exempt (EV)" : "2027-06-01",
        puccCertNo: `PUCC-${cleanReg.slice(0, 4)}-${Math.floor(10000 + Math.random() * 89999)}`,
        roadTaxStatus: "Paid (Lifetime)",
        taxReceiptNo: `TAX-${cleanReg}-2026`,
        taxAmountPaid: 48000,
        hypothecation: "None",
        rcStatus: "ACTIVE",
        hsrpFitted: true,
        assignedDriver: params.ownerName,
        driverDlNo: "DL-LINKED-DEMO",
        driverDlValidUpto: "2038-12-31",
        lat: rto.lat + (Math.random() - 0.5) * 0.015,
        lng: rto.lng + (Math.random() - 0.5) * 0.015,
        speedKmh: 28,
        headingDeg: 90,
        locationLabel: `${rto.city} Corridor`,
        guardianJson: {
          enabled: true,
          zoneName: `${rto.city} Perimeter`,
          centerLat: rto.lat,
          centerLng: rto.lng,
          radiusMeters: 9000,
          breached: false,
          lastBreachAt: null,
        },
        digilockerSynced: true,
      })
      .returning();

    await recordAuditLog({
      actorUid: params.userUid,
      actorRole: params.actorRole,
      action: "REGISTER_VEHICLE",
      resourceType: "VEHICLE",
      resourceId: cleanReg,
      summary: `Registered ${params.makerModel} (${cleanReg}) at ${rto.code}`,
    });
    return created;
  },

  async tickTelemetry(userUid: string) {
    const list = await db.select().from(vehicles).where(eq(vehicles.userUid, userUid));
    for (const v of list) {
      const rad = (v.headingDeg * Math.PI) / 180;
      const newLat = Number((v.lat + Math.cos(rad) * 0.0012).toFixed(5));
      const newLng = Number((v.lng + Math.sin(rad) * 0.0012).toFixed(5));
      const newHeading = (v.headingDeg + Math.floor((Math.random() - 0.5) * 20) + 360) % 360;
      const newSpeed = Math.max(18, Math.min(72, v.speedKmh + Math.floor((Math.random() - 0.5) * 8)));
      await db
        .update(vehicles)
        .set({ lat: newLat, lng: newLng, headingDeg: newHeading, speedKmh: newSpeed })
        .where(eq(vehicles.regNo, v.regNo));
    }
    return db.select().from(vehicles).where(eq(vehicles.userUid, userUid));
  },
};

// 7. Documents, Grievances, Appointments & Admin Services
export const documentService = {
  async saveOcrDocument(params: {
    userUid: string;
    docType: string;
    title: string;
    refNumber: string;
    vehicleRegNo?: string;
    validUpto: string;
    ocrText: string;
  }) {
    const docId = `DOC-OCR-${Math.floor(10000 + Math.random() * 89999)}`;
    const [doc] = await db
      .insert(documents)
      .values({
        docId,
        userUid: params.userUid,
        docType: params.docType,
        title: params.title,
        refNumber: params.refNumber.toUpperCase(),
        issuer: "Parivahan One OCR Vault (Simulated)",
        vehicleRegNo: params.vehicleRegNo || null,
        validFrom: new Date().toISOString().slice(0, 10),
        validUpto: params.validUpto,
        status: "VERIFIED",
        qrCodePayload: `PARIVAHAN-ONE|${params.docType}|${params.refNumber.toUpperCase()}|OCR`,
        ocrExtractedText: params.ocrText.slice(0, 1000),
        digilockerUri: `in.gov.transport.sim://${params.docType.toLowerCase()}/${params.refNumber}`,
        mparivahanToken: `MPV-OCR-${Math.floor(100000 + Math.random() * 899999)}`,
      })
      .returning();
    return doc;
  },
};

export const grievanceService = {
  async create(params: {
    userUid: string;
    actorRole: string;
    category: string;
    referenceId: string;
    subject: string;
    description: string;
  }) {
    const grievanceId = `GRV-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const ts = nowIst();
    const [row] = await db
      .insert(grievances)
      .values({
        grievanceId,
        userUid: params.userUid,
        category: params.category,
        referenceId: params.referenceId,
        subject: params.subject,
        description: params.description,
        status: "OPEN",
        officerRemarks: "Logged in citizen grievance queue.",
        createdAt: ts,
        updatedAt: ts,
      })
      .returning();

    await recordAuditLog({
      actorUid: params.userUid,
      actorRole: params.actorRole,
      action: "FILE_GRIEVANCE",
      resourceType: "GRIEVANCE",
      resourceId: grievanceId,
      summary: `${params.category}: ${params.subject}`,
    });
    return row;
  },
};

export const appointmentService = {
  async bookSlot(params: {
    userUid: string;
    actorRole: string;
    applicantName: string;
    mobile: string;
    rtoCode: string;
    serviceType: string;
    date: string;
    timeSlot: string;
    applicationId?: string;
  }) {
    const rtoRows = await db.select().from(rtoOffices).where(eq(rtoOffices.code, params.rtoCode.toUpperCase()));
    const rto = rtoRows[0] ?? (await db.select().from(rtoOffices))[0];
    const aptId = `APT-${rto.code.replace("-", "")}-${Math.floor(1000 + Math.random() * 8999)}`;
    const qrToken = `P1-QR-${rto.code.replace("-", "")}-${Math.floor(1000 + Math.random() * 8999)}`;

    let linkedAppId = params.applicationId;
    if (!linkedAppId) {
      const createdApp = await applicationService.createApplication({
        userUid: params.userUid,
        actorRole: params.actorRole,
        applicantName: params.applicantName,
        mobile: params.mobile,
        module: params.serviceType.toLowerCase().includes("rc") ? "VAHAN" : "SARATHI",
        category: params.serviceType.toLowerCase().includes("rc") ? "Vehicle RC" : "Driving Licence",
        serviceName: params.serviceType,
        rtoCode: rto.code,
        feeAmount: 500,
        formPayload: { bookedSlot: `${params.date} ${params.timeSlot}` },
      });
      linkedAppId = createdApp.id;
    }

    const [apt] = await db
      .insert(appointments)
      .values({
        appointmentId: aptId,
        userUid: params.userUid,
        applicationId: linkedAppId,
        applicantName: params.applicantName.trim(),
        mobileMasked: maskMobile(params.mobile),
        rtoCode: rto.code,
        rtoName: rto.name,
        serviceType: params.serviceType,
        date: params.date,
        timeSlot: params.timeSlot,
        predictedWaitMins: rto.avgWaitMins,
        assignedCounterOrBay: "Smart Counter / ADTT Bay 01",
        qrToken,
        status: "Confirmed",
      })
      .returning();

    await recordAuditLog({
      actorUid: params.userUid,
      actorRole: params.actorRole,
      action: "BOOK_APPOINTMENT",
      resourceType: "APPOINTMENT",
      resourceId: aptId,
      summary: `${rto.code} slot ${params.date} ${params.timeSlot}`,
    });
    return apt;
  },
};

export const adminService = {
  async getPaginatedDashboard(page = 1, pageSize = 10, search = "") {
    const offset = (page - 1) * pageSize;
    const [allApps, allGrievances, logs, rtos, allChallans] = await Promise.all([
      db.select().from(applications).orderBy(desc(applications.createdAt)),
      db.select().from(grievances),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(30),
      db.select().from(rtoOffices),
      db.select().from(challans),
    ]);

    const filteredApps = search.trim()
      ? allApps.filter(
          (a) =>
            a.id.toLowerCase().includes(search.toLowerCase()) ||
            a.applicantName.toLowerCase().includes(search.toLowerCase()) ||
            a.rtoCode.toLowerCase().includes(search.toLowerCase())
        )
      : allApps;

    return {
      pagination: {
        page,
        pageSize,
        totalApplications: filteredApps.length,
        totalPages: Math.max(1, Math.ceil(filteredApps.length / pageSize)),
      },
      applications: filteredApps.slice(offset, offset + pageSize),
      grievances: allGrievances,
      auditLogs: logs,
      stats: {
        totalApplications: allApps.length,
        pendingApproval: allApps.filter((a) => a.overallStatus === "Under Scrutiny" || a.overallStatus === "Track Test Pending").length,
        approvedCount: allApps.filter((a) => a.overallStatus === "Approved").length,
        openGrievances: allGrievances.filter((g) => g.status === "OPEN" || g.status === "IN_REVIEW").length,
        flaggedFraudChallans: allChallans.filter((c) => c.fraudRiskScore >= 60).length,
        rtoCount: rtos.length,
      },
    };
  },

  async reviewApplication(adminUid: string, appId: string, decision: "APPROVE" | "REJECT", remarks: string) {
    const rows = await db.select().from(applications).where(eq(applications.id, appId));
    if (!rows.length) return null;
    const app = rows[0];
    const ts = nowIst();
    const milestones = Array.isArray(app.milestonesJson) ? [...(app.milestonesJson as Array<Record<string, unknown>>)] : [];
    for (const m of milestones) {
      if (decision === "APPROVE") {
        m.status = "completed";
        if (!m.timestamp) m.timestamp = ts;
      }
    }
    const [updated] = await db
      .update(applications)
      .set({
        currentStage: decision === "APPROVE" ? 6 : app.currentStage,
        overallStatus: decision === "APPROVE" ? "Approved" : "Action Required",
        milestonesJson: milestones,
      })
      .where(eq(applications.id, appId))
      .returning();

    await db.insert(notifications).values({
      userUid: app.userUid,
      type: "APPLICATION",
      title: `Application ${appId} ${decision === "APPROVE" ? "Approved" : "Updated"}`,
      message: remarks || `Reviewed by Parivahan One Officer (${adminUid}).`,
      severity: decision === "APPROVE" ? "info" : "warning",
      read: false,
      actionTab: "tracker",
    });

    await recordAuditLog({
      actorUid: adminUid,
      actorRole: "admin",
      action: `ADMIN_${decision}_APP`,
      resourceType: "APPLICATION",
      resourceId: appId,
      summary: remarks || `Application ${decision}`,
    });

    return updated;
  },

  async resolveGrievance(adminUid: string, grievanceId: string, status: "IN_REVIEW" | "RESOLVED" | "REJECTED", remarks: string) {
    const rows = await db.select().from(grievances).where(eq(grievances.grievanceId, grievanceId));
    if (!rows.length) return null;
    const [updated] = await db
      .update(grievances)
      .set({ status, officerRemarks: remarks, updatedAt: nowIst() })
      .where(eq(grievances.grievanceId, grievanceId))
      .returning();

    await recordAuditLog({
      actorUid: adminUid,
      actorRole: "admin",
      action: "RESOLVE_GRIEVANCE",
      resourceType: "GRIEVANCE",
      resourceId: grievanceId,
      summary: `${status}: ${remarks}`,
    });
    return updated;
  },

  async searchPublicRegistry(query: string) {
    return db
      .select()
      .from(rtoOffices)
      .where(or(ilike(rtoOffices.name, `%${query}%`), ilike(rtoOffices.state, `%${query}%`), ilike(rtoOffices.city, `%${query}%`)));
  },
};
