import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    uid: text("uid").notNull().unique(),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    mobileMasked: text("mobile_masked").notNull().default("XXXXXX0000"),
    role: text("role").notNull().default("citizen"), // 'citizen' | 'fleet_owner' | 'rto_officer' | 'admin'
    state: text("state").notNull().default("Delhi"),
    preferredLanguage: text("preferred_language").notNull().default("en"),
    accessibilityEnabled: boolean("accessibility_enabled").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("users_uid_idx").on(t.uid), index("users_role_idx").on(t.role)]
);

export const rtoOffices = pgTable(
  "rto_offices",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    state: text("state").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    hasSmartTrack: boolean("has_smart_track").notNull().default(true),
    avgWaitMins: integer("avg_wait_mins").notNull().default(20),
    phone: text("phone").notNull().default("1800-11-0000 (Demo)"),
    workingHours: text("working_hours").notNull().default("09:30 - 17:30 IST (Mon-Sat)"),
    baysJson: jsonb("bays_json").notNull(),
    slotsJson: jsonb("slots_json").notNull(),
    stateServicesJson: jsonb("state_services_json").notNull(),
  },
  (t) => [index("rto_state_idx").on(t.state)]
);

export const drivingLicences = pgTable(
  "driving_licences",
  {
    id: serial("id").primaryKey(),
    dlNumber: text("dl_number").notNull().unique(),
    userUid: text("user_uid").notNull(),
    holderName: text("holder_name").notNull(),
    dob: text("dob").notNull(),
    bloodGroup: text("blood_group").notNull(),
    address: text("address").notNull(),
    vehicleClassesJson: jsonb("vehicle_classes_json").notNull(),
    rtoCode: text("rto_code").notNull(),
    issueDate: text("issue_date").notNull(),
    validUpto: text("valid_upto").notNull(),
    status: text("status").notNull().default("ACTIVE"),
    endorsementsJson: jsonb("endorsements_json").notNull(),
    qrSignature: text("qr_signature").notNull(),
    digilockerSynced: boolean("digilocker_synced").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("dl_user_uid_idx").on(t.userUid)]
);

export const vehicles = pgTable(
  "vehicles",
  {
    regNo: text("reg_no").primaryKey(),
    userUid: text("user_uid").notNull(),
    ownerNameMasked: text("owner_name_masked").notNull(),
    chassisMasked: text("chassis_masked").notNull(),
    engineMasked: text("engine_masked").notNull(),
    makerModel: text("maker_model").notNull(),
    fuelType: text("fuel_type").notNull(),
    vehicleClass: text("vehicle_class").notNull(),
    engineCc: integer("engine_cc").notNull().default(1498),
    rtoCode: text("rto_code").notNull(),
    state: text("state").notNull().default("Delhi"),
    registrationDate: text("registration_date").notNull(),
    fitnessValidUpto: text("fitness_valid_upto").notNull(),
    insuranceValidUpto: text("insurance_valid_upto").notNull(),
    insuranceProvider: text("insurance_provider").notNull(),
    policyNo: text("policy_no").notNull(),
    puccValidUpto: text("pucc_valid_upto").notNull(),
    puccCertNo: text("pucc_cert_no").notNull(),
    roadTaxStatus: text("road_tax_status").notNull(),
    taxReceiptNo: text("tax_receipt_no").notNull(),
    taxAmountPaid: integer("tax_amount_paid").notNull().default(0),
    hypothecation: text("hypothecation").notNull().default("None"),
    rcStatus: text("rc_status").notNull().default("ACTIVE"),
    hsrpFitted: boolean("hsrp_fitted").notNull().default(true),
    assignedDriver: text("assigned_driver").notNull(),
    driverDlNo: text("driver_dl_no").notNull(),
    driverDlValidUpto: text("driver_dl_valid_upto").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    speedKmh: integer("speed_kmh").notNull().default(0),
    headingDeg: integer("heading_deg").notNull().default(0),
    locationLabel: text("location_label").notNull(),
    guardianJson: jsonb("guardian_json").notNull(),
    digilockerSynced: boolean("digilocker_synced").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("vehicles_user_uid_idx").on(t.userUid), index("vehicles_rto_idx").on(t.rtoCode)]
);

export const applications = pgTable(
  "applications",
  {
    id: text("id").primaryKey(),
    userUid: text("user_uid").notNull(),
    applicantName: text("applicant_name").notNull(),
    mobileMasked: text("mobile_masked").notNull(),
    module: text("module").notNull().default("SARATHI"), // 'SARATHI' | 'VAHAN' | 'E_CHALLAN'
    category: text("category").notNull(),
    serviceName: text("service_name").notNull(),
    rtoCode: text("rto_code").notNull(),
    rtoName: text("rto_name").notNull(),
    state: text("state").notNull(),
    submittedDate: text("submitted_date").notNull(),
    estimatedCompletion: text("estimated_completion").notNull(),
    currentStage: integer("current_stage").notNull().default(1),
    overallStatus: text("overall_status").notNull().default("Submitted"),
    feePaid: integer("fee_paid").notNull().default(0),
    paymentStatus: text("payment_status").notNull().default("PAID"),
    counterNo: text("counter_no").notNull(),
    dispatchTrackingNo: text("dispatch_tracking_no"),
    vehicleRegNo: text("vehicle_reg_no"),
    dlNumber: text("dl_number"),
    formPayloadJson: jsonb("form_payload_json").notNull(),
    milestonesJson: jsonb("milestones_json").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("apps_user_uid_idx").on(t.userUid),
    index("apps_status_idx").on(t.overallStatus),
    index("apps_rto_idx").on(t.rtoCode),
  ]
);

export const challans = pgTable(
  "challans",
  {
    challanId: text("challan_id").primaryKey(),
    userUid: text("user_uid").notNull(),
    regNo: text("reg_no").notNull(),
    dlNo: text("dl_no"),
    violatorMasked: text("violator_masked").notNull(),
    offence: text("offence").notNull(),
    reasonDetail: text("reason_detail").notNull(),
    section: text("section").notNull(),
    amount: integer("amount").notNull(),
    location: text("location").notNull(),
    state: text("state").notNull().default("Delhi"),
    issuedAt: text("issued_at").notNull(),
    cameraOrOfficer: text("camera_or_officer").notNull(),
    status: text("status").notNull().default("Pending"), // 'Pending' | 'Paid' | 'Disputed' | 'Cancelled'
    receiptNo: text("receipt_no"),
    transactionRef: text("transaction_ref"),
    fraudRiskScore: integer("fraud_risk_score").notNull().default(5),
    fraudFlagsJson: jsonb("fraud_flags_json").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("challans_user_uid_idx").on(t.userUid),
    index("challans_reg_no_idx").on(t.regNo),
    index("challans_status_idx").on(t.status),
  ]
);

export const payments = pgTable(
  "payments",
  {
    paymentId: text("payment_id").primaryKey(),
    userUid: text("user_uid").notNull(),
    targetType: text("target_type").notNull(), // 'CHALLAN' | 'APPLICATION_FEE' | 'ROAD_TAX'
    targetId: text("target_id").notNull(),
    amount: integer("amount").notNull(),
    method: text("method").notNull(),
    status: text("status").notNull().default("SUCCESS"), // 'SUCCESS' | 'PENDING_BANK' | 'FAILED'
    receiptNo: text("receipt_no").notNull(),
    paidAt: text("paid_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("payments_user_uid_idx").on(t.userUid), index("payments_status_idx").on(t.status)]
);

export const documents = pgTable(
  "documents",
  {
    docId: text("doc_id").primaryKey(),
    userUid: text("user_uid").notNull(),
    docType: text("doc_type").notNull(), // 'DL' | 'RC' | 'INSURANCE' | 'PUCC' | 'FITNESS' | 'PERMIT' | 'TAX'
    title: text("title").notNull(),
    refNumber: text("ref_number").notNull(),
    issuer: text("issuer").notNull(),
    vehicleRegNo: text("vehicle_reg_no"),
    validFrom: text("valid_from").notNull(),
    validUpto: text("valid_upto").notNull(),
    status: text("status").notNull().default("VERIFIED"),
    qrCodePayload: text("qr_code_payload").notNull(),
    ocrExtractedText: text("ocr_extracted_text"),
    digilockerUri: text("digilocker_uri").notNull(),
    mparivahanToken: text("mparivahan_token").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("docs_user_uid_idx").on(t.userUid), index("docs_type_idx").on(t.docType)]
);

export const appointments = pgTable(
  "appointments",
  {
    appointmentId: text("appointment_id").primaryKey(),
    userUid: text("user_uid").notNull(),
    applicationId: text("application_id").notNull(),
    applicantName: text("applicant_name").notNull(),
    mobileMasked: text("mobile_masked").notNull(),
    rtoCode: text("rto_code").notNull(),
    rtoName: text("rto_name").notNull(),
    serviceType: text("service_type").notNull(),
    date: text("date").notNull(),
    timeSlot: text("time_slot").notNull(),
    predictedWaitMins: integer("predicted_wait_mins").notNull().default(15),
    assignedCounterOrBay: text("assigned_counter_or_bay").notNull(),
    qrToken: text("qr_token").notNull(),
    status: text("status").notNull().default("Confirmed"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("apts_user_uid_idx").on(t.userUid), index("apts_rto_idx").on(t.rtoCode)]
);

export const grievances = pgTable(
  "grievances",
  {
    grievanceId: text("grievance_id").primaryKey(),
    userUid: text("user_uid").notNull(),
    category: text("category").notNull(),
    referenceId: text("reference_id").notNull(),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("OPEN"), // 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED'
    officerRemarks: text("officer_remarks"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("grievances_user_uid_idx").on(t.userUid), index("grievances_status_idx").on(t.status)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userUid: text("user_uid").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    severity: text("severity").notNull().default("info"), // 'info' | 'warning' | 'critical'
    read: boolean("read").notNull().default(false),
    actionTab: text("action_tab"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("notifications_user_uid_idx").on(t.userUid)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actorUid: text("actor_uid").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("audit_actor_idx").on(t.actorUid)]
);
