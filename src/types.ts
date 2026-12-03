export type ScreenId =
  | "home"
  | "auth"
  | "citizen"
  | "sarathi"
  | "vahan"
  | "echallan"
  | "documents"
  | "tracker"
  | "rto-finder"
  | "ai-assistant"
  | "fee-calculator"
  | "grievances"
  | "admin";

export type LanguageCode =
  | "en"
  | "hi"
  | "bn"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "mr"
  | "gu"
  | "pa"
  | "or";

export type UserRole = "citizen" | "fleet_owner" | "rto_officer" | "admin";

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  mobileMasked: string;
  role: UserRole;
  state: string;
  preferredLanguage: string;
  accessibilityEnabled: boolean;
  isDemoSession: boolean;
}

export interface TrackBay {
  bayId: string;
  label: string;
  testModule: string;
  vehicleClass: string;
  status: "Available" | "Testing Live" | "Calibrating";
  activeCandidate: string | null;
  activeAppId: string | null;
  sensorsActive: string[];
  avgPassRate: number;
  lastRunScore: number;
}

export interface SlotWindow {
  windowId: string;
  timeLabel: string;
  totalCapacity: number;
  bookedCount: number;
  predictedWaitMins: number;
  crowdLevel: "Low" | "Moderate" | "Peak";
}

export interface RtoOffice {
  code: string;
  name: string;
  state: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  hasSmartTrack: boolean;
  avgWaitMins: number;
  phone: string;
  workingHours: string;
  baysJson: TrackBay[];
  slotsJson: SlotWindow[];
  stateServicesJson: string[];
}

export interface MilestoneStep {
  step: number;
  title: string;
  department: string;
  status: "completed" | "in_progress" | "pending";
  timestamp: string | null;
  remarks: string;
}

export interface ApplicationRecord {
  id: string;
  userUid: string;
  applicantName: string;
  mobileMasked: string;
  module: "SARATHI" | "VAHAN" | "E_CHALLAN";
  category: string;
  serviceName: string;
  rtoCode: string;
  rtoName: string;
  state: string;
  submittedDate: string;
  estimatedCompletion: string;
  currentStage: number;
  overallStatus: string;
  feePaid: number;
  paymentStatus: string;
  counterNo: string;
  dispatchTrackingNo: string | null;
  vehicleRegNo: string | null;
  dlNumber: string | null;
  formPayloadJson: Record<string, unknown>;
  milestonesJson: MilestoneStep[];
}

export interface DrivingLicenceRecord {
  id: number;
  dlNumber: string;
  userUid: string;
  holderName: string;
  dob: string;
  bloodGroup: string;
  address: string;
  vehicleClassesJson: string[];
  rtoCode: string;
  issueDate: string;
  validUpto: string;
  status: string;
  endorsementsJson: string[];
  qrSignature: string;
  digilockerSynced: boolean;
}

export interface GuardianConfig {
  enabled: boolean;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  breached: boolean;
  lastBreachAt: string | null;
}

export interface VehicleRecord {
  regNo: string;
  userUid: string;
  ownerNameMasked: string;
  chassisMasked: string;
  engineMasked: string;
  makerModel: string;
  fuelType: string;
  vehicleClass: string;
  engineCc: number;
  rtoCode: string;
  state: string;
  registrationDate: string;
  fitnessValidUpto: string;
  insuranceValidUpto: string;
  insuranceProvider: string;
  policyNo: string;
  puccValidUpto: string;
  puccCertNo: string;
  roadTaxStatus: string;
  taxReceiptNo: string;
  taxAmountPaid: number;
  hypothecation: string;
  rcStatus: string;
  hsrpFitted: boolean;
  assignedDriver: string;
  driverDlNo: string;
  driverDlValidUpto: string;
  lat: number;
  lng: number;
  speedKmh: number;
  headingDeg: number;
  locationLabel: string;
  guardianJson: GuardianConfig;
  digilockerSynced: boolean;
}

export interface ChallanRecord {
  challanId: string;
  userUid: string;
  regNo: string;
  dlNo: string | null;
  violatorMasked: string;
  offence: string;
  reasonDetail: string;
  section: string;
  amount: number;
  location: string;
  state: string;
  issuedAt: string;
  cameraOrOfficer: string;
  status: "Pending" | "Paid" | "Disputed" | "Cancelled";
  receiptNo: string | null;
  transactionRef: string | null;
  fraudRiskScore: number;
  fraudFlagsJson: string[];
}

export interface PaymentRecord {
  paymentId: string;
  userUid: string;
  targetType: string;
  targetId: string;
  amount: number;
  method: string;
  status: string;
  receiptNo: string;
  paidAt: string;
}

export interface WalletDocumentRecord {
  docId: string;
  userUid: string;
  docType: string;
  title: string;
  refNumber: string;
  issuer: string;
  vehicleRegNo: string | null;
  validFrom: string;
  validUpto: string;
  status: string;
  qrCodePayload: string;
  ocrExtractedText: string | null;
  digilockerUri: string;
  mparivahanToken: string;
}

export interface AppointmentRecord {
  appointmentId: string;
  userUid: string;
  applicationId: string;
  applicantName: string;
  mobileMasked: string;
  rtoCode: string;
  rtoName: string;
  serviceType: string;
  date: string;
  timeSlot: string;
  predictedWaitMins: number;
  assignedCounterOrBay: string;
  qrToken: string;
  status: string;
}

export interface GrievanceRecord {
  grievanceId: string;
  userUid: string;
  category: string;
  referenceId: string;
  subject: string;
  description: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
  officerRemarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: number;
  userUid: string;
  type: string;
  title: string;
  message: string;
  severity: "info" | "warning" | "critical";
  read: boolean;
  actionTab: string | null;
}

export interface AuditLogRecord {
  id: number;
  actorUid: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  createdAt: string;
}

export interface CitizenDashboardPayload {
  counts: {
    vehicles: number;
    licences: number;
    applications: number;
    pendingChallans: number;
    pendingChallanAmount: number;
    documents: number;
    expiringDocuments: number;
    appointments: number;
    openGrievances: number;
    unreadNotifications: number;
  };
  vehicles: VehicleRecord[];
  licences: DrivingLicenceRecord[];
  applications: ApplicationRecord[];
  challans: ChallanRecord[];
  documents: WalletDocumentRecord[];
  appointments: AppointmentRecord[];
  grievances: GrievanceRecord[];
  notifications: NotificationRecord[];
}

export interface StateEligibilityRule {
  facelessSarathi: boolean;
  evTaxWaiverPct: number;
  adttMandatory: boolean;
  sakalaOrSlaDays: number;
  notes: string;
}

export interface PublicOverviewPayload {
  rtos: RtoOffice[];
  allStates: string[];
  stateRules: Record<string, StateEligibilityRule>;
  faqs: Array<{ id: string; category: string; question: string; answer: string }>;
  publicStats: {
    rtoCount: number;
    smartTrackCount: number;
    avgWaitMins: number;
    supportedLanguages: number;
  };
  userCounts: {
    vehicles: number;
    applications: number;
    pendingChallans: number;
    unreadNotifications: number;
  };
}
