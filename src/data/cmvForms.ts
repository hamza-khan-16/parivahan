export type CmvFormCategory = "SARATHI" | "VAHAN" | "MEDICAL";

export interface CmvFormField {
  key: string;
  label: string;
  type: "text" | "date" | "select" | "yesno" | "textarea";
  placeholder?: string;
  options?: string[];
  defaultValue?: string;
  autoFillFrom?: "fullName" | "rtoCode" | "state" | "dlNumber" | "vehicleRegNo" | "address";
}

export interface CmvFormSpec {
  code: string;
  ruleCitation: string;
  category: CmvFormCategory;
  title: string;
  subtitle: string;
  purpose: string;
  feeNote: string;
  declarationText: string;
  fields: CmvFormField[];
}

export const REAL_CMV_FORMS: CmvFormSpec[] = [
  {
    code: "Form 1",
    ruleCitation: "See Rule 5(2) of Central Motor Vehicles Rules, 1989",
    category: "MEDICAL",
    title: "Application-cum-Declaration as to Physical Fitness",
    subtitle: "Mandatory self-declaration for Learner's & Non-Transport Driving Licence",
    purpose: "Statutory declaration regarding eyesight, hearing, epilepsy, and physical fitness under CMVR Rule 5(2).",
    feeNote: "Submitted along with Form 2 (No separate form fee)",
    declarationText:
      "I hereby declare that, to the best of my knowledge and belief, the particulars given above and the declaration made therein are true.",
    fields: [
      { key: "applicantName", label: "1. Name of the Applicant", type: "text", autoFillFrom: "fullName", placeholder: "Full Legal Name" },
      { key: "parentName", label: "2. Son / Wife / Daughter of", type: "text", placeholder: "Father / Mother / Spouse Name" },
      { key: "address", label: "3. Permanent Address", type: "text", autoFillFrom: "address", placeholder: "House No, Street, City, PIN" },
      { key: "dob", label: "4. Date of Birth", type: "date", defaultValue: "1996-08-14" },
      { key: "q_epilepsy", label: "(a) Do you suffer from epilepsy or sudden attacks of loss of consciousness?", type: "yesno", defaultValue: "No" },
      { key: "q_vision", label: "(b) Are you able to distinguish with each eye a motor car number plate at 25 metres?", type: "yesno", defaultValue: "Yes" },
      { key: "q_limb", label: "(c) Have you lost either hand or foot or are you suffering from any defect of muscular power?", type: "yesno", defaultValue: "No" },
      { key: "q_nightblind", label: "(d) Can you readily distinguish pigmentary colours (Red & Green) or suffer night blindness?", type: "yesno", defaultValue: "No" },
      { key: "q_hearing", label: "(e) Are you so deaf as to be unable to hear the ordinary sound signal?", type: "yesno", defaultValue: "No" },
      { key: "q_illness", label: "(f) Do you suffer from any other disease or disability likely to cause driving danger?", type: "yesno", defaultValue: "No" },
    ],
  },
  {
    code: "Form 1A",
    ruleCitation: "See Rules 5(1), 5(3), 7, 10(a), 14(d) & 18(d) of CMVR, 1989",
    category: "MEDICAL",
    title: "Medical Certificate by Registered Medical Practitioner",
    subtitle: "Required for applicants aged 40+, Transport/Commercial DL, or medical declarations",
    purpose: "Medical Officer certification verifying eyesight, colour vision, hearing, and physical fitness.",
    feeNote: "Doctor certification upload during Form 2 / Form 9 renewal",
    declarationText:
      "I certify that I have personally examined the applicant and his/her signature/thumb impression has been affixed below in my presence.",
    fields: [
      { key: "applicantName", label: "1. Name of the Applicant", type: "text", autoFillFrom: "fullName" },
      { key: "identificationMarks", label: "2. Identification Marks (1 & 2)", type: "text", placeholder: "e.g. Mole on right forearm; scar near eyebrow" },
      { key: "visionCorrected", label: "3. Distant Vision (with/without spectacles)", type: "select", options: ["6/6 Both Eyes (Without Glasses)", "6/6 Both Eyes (With Spectacles)", "Requires Ophthalmology Review"], defaultValue: "6/6 Both Eyes (Without Glasses)" },
      { key: "colourBlindness", label: "4. Colour Vision (Ishihara Test)", type: "select", options: ["Normal Red/Green Recognition", "Deficient"], defaultValue: "Normal Red/Green Recognition" },
      { key: "bloodGroup", label: "5. Blood Group & Rh Factor", type: "select", options: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"], defaultValue: "O+" },
      { key: "doctorName", label: "6. Medical Practitioner Full Name", type: "text", placeholder: "Dr. Full Name (MBBS / MD)" },
      { key: "doctorRegNo", label: "7. State Medical Council Registration No.", type: "text", placeholder: "e.g. DMC-48219 / MCI-2021" },
    ],
  },
  {
    code: "Form 2",
    ruleCitation: "See Rules 10, 14, 17 & 18 of CMVR, 1989 (Unified Application)",
    category: "SARATHI",
    title: "Application for Grant / Renewal of Learner's or Driving Licence",
    subtitle: "Unified Sarathi Form for LL, Permanent DL, Renewal & Addition of Class",
    purpose: "Official application submitted to the Licensing Authority (RTO) for grant or renewal of Learner's/Driving Licence.",
    feeNote: "₹200 LL / ₹500–₹700 DL + ₹200 Smart Card (CMVR Rule 32)",
    declarationText:
      "I hereby declare that the facts stated above are true to the best of my knowledge and I have not been disqualified from holding a driving licence.",
    fields: [
      { key: "rtoCode", label: "To: The Licensing Authority (RTO Code)", type: "text", autoFillFrom: "rtoCode" },
      { key: "serviceRequested", label: "Service Applied For", type: "select", options: ["Issue of Learner's Licence (LL)", "Issue of New Driving Licence (DL)", "Renewal of Driving Licence", "Addition of Another Vehicle Class", "Duplicate Driving Licence"], defaultValue: "Issue of Learner's Licence (LL)" },
      { key: "applicantName", label: "Full Name (as per Aadhaar / Class 10)", type: "text", autoFillFrom: "fullName" },
      { key: "parentName", label: "Father's / Mother's / Husband's Name", type: "text", placeholder: "Guardian Name" },
      { key: "dob", label: "Date of Birth", type: "date", defaultValue: "1996-08-14" },
      { key: "vehicleClass", label: "Class(es) of Vehicle Applied", type: "select", options: ["MCWOG (Gearless Two-Wheeler)", "MCWG (Motor Cycle with Gear)", "LMV (Light Motor Vehicle)", "MCWG + LMV", "TRANS (Medium / Heavy Transport)"], defaultValue: "MCWG + LMV" },
      { key: "address", label: "Present & Permanent Address", type: "text", autoFillFrom: "address" },
      { key: "existingDl", label: "Existing LL / DL No. (if applicable)", type: "text", autoFillFrom: "dlNumber", placeholder: "Optional for fresh LL" },
    ],
  },
  {
    code: "Form 4A",
    ruleCitation: "See Rule 14(b) of CMVR, 1989",
    category: "SARATHI",
    title: "Application for Issue of International Driving Permit (IDP)",
    subtitle: "1949 Geneva Convention IDP valid for 1 year abroad",
    purpose: "Official application for Indian Driving Licence holders travelling internationally.",
    feeNote: "₹1,000 Statutory Fee under CMVR Rule 32",
    declarationText:
      "I undertake to surrender the International Driving Permit if my Indian Driving Licence is suspended or cancelled.",
    fields: [
      { key: "rtoCode", label: "Issuing Authority (RTO Code)", type: "text", autoFillFrom: "rtoCode" },
      { key: "applicantName", label: "Full Name (matching Passport)", type: "text", autoFillFrom: "fullName" },
      { key: "dlNumber", label: "Valid Indian Driving Licence No.", type: "text", autoFillFrom: "dlNumber" },
      { key: "passportNo", label: "Indian Passport Number", type: "text", placeholder: "e.g. Z4829104" },
      { key: "passportValidUpto", label: "Passport Valid Upto", type: "date", defaultValue: "2032-10-15" },
      { key: "countriesVisiting", label: "Countries Visiting & Visa Reference", type: "text", placeholder: "e.g. UAE / UK / Germany · Tourist/Work Visa" },
    ],
  },
  {
    code: "Form 5",
    ruleCitation: "See Rules 14(e), 17(b) & 27(d) of CMVR, 1989",
    category: "SARATHI",
    title: "Driving Certificate Issued by Motor Driving School",
    subtitle: "Mandatory training completion certificate for Transport DL & ADTT candidates",
    purpose: "Issued by a State-licensed Motor Driving Training School certifying prescribed syllabus hours.",
    feeNote: "Issued by Authorised Driving Training Centre (ADTC) / School",
    declarationText:
      "Certified that the above candidate successfully completed theoretical and practical driving instruction as per CMVR syllabus.",
    fields: [
      { key: "schoolName", label: "Name & Licence No. of Driving School", type: "text", placeholder: "e.g. Bharat Motor Driving School (Lic: DL/DTS/112)" },
      { key: "applicantName", label: "Trainee Full Name", type: "text", autoFillFrom: "fullName" },
      { key: "vehicleClass", label: "Course Vehicle Class", type: "select", options: ["LMV (21 Days / 15 Hrs)", "TRANS / HMV (30 Days Refresher)", "MCWG (10 Days)"], defaultValue: "LMV (21 Days / 15 Hrs)" },
      { key: "enrollNo", label: "School Register Enrolment No.", type: "text", placeholder: "e.g. DTS-2026-0412" },
      { key: "fromDate", label: "Training Start Date", type: "date", defaultValue: "2026-10-01" },
      { key: "toDate", label: "Training Completion Date", type: "date", defaultValue: "2026-10-25" },
    ],
  },
  {
    code: "Form 9",
    ruleCitation: "See Rule 18(1) of CMVR, 1989",
    category: "SARATHI",
    title: "Application for Renewal of Driving Licence",
    subtitle: "Non-transport renewal (valid 10/5 years) & Transport renewal (valid 5 years)",
    purpose: "Statutory renewal form when a Driving Licence approaches expiry or within 5-year grace period.",
    feeNote: "₹400 Base Fee + ₹200 Smart Card (+ MV Act Sec 15 penalty if >30 days expired)",
    declarationText:
      "I declare that I hold no other driving licence and no licensing authority has disqualified me.",
    fields: [
      { key: "rtoCode", label: "Licensing Authority (RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "applicantName", label: "Licence Holder Name", type: "text", autoFillFrom: "fullName" },
      { key: "dlNumber", label: "Driving Licence Number", type: "text", autoFillFrom: "dlNumber" },
      { key: "address", label: "Current Correspondence Address", type: "text", autoFillFrom: "address" },
      { key: "medicalAttached", label: "Form 1A Attached (Required if Age >= 40 or Transport)", type: "yesno", defaultValue: "No" },
    ],
  },
  {
    code: "Form 20",
    ruleCitation: "See Rule 47 of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Application for Registration of a Motor Vehicle",
    subtitle: "Primary Vahan registration form filed at dealership or RTO",
    purpose: "Complete technical specification & ownership registration application under MV Act Sec 41.",
    feeNote: "₹300–₹600 Registration Fee + State Motor Vehicle Road Tax + ₹550 HSRP",
    declarationText:
      "I hereby declare that the vehicle particulars match Form 21 (Sale Certificate) and Form 22 (Roadworthiness Certificate).",
    fields: [
      { key: "rtoCode", label: "Registering Authority (RTO Code)", type: "text", autoFillFrom: "rtoCode" },
      { key: "applicantName", label: "Full Name of Person to be Registered as Owner", type: "text", autoFillFrom: "fullName" },
      { key: "address", label: "Permanent Address of Owner", type: "text", autoFillFrom: "address" },
      { key: "dealerName", label: "Dealer Name & City", type: "text", placeholder: "Authorised Dealership Name" },
      { key: "makerModel", label: "Maker's Name & Model", type: "text", placeholder: "e.g. Hyundai Creta SX / Tata Nexon EV" },
      { key: "chassisNo", label: "Chassis Number (17-Char VIN)", type: "text", placeholder: "e.g. MALB381BLNM104829" },
      { key: "engineNo", label: "Engine / Motor Number", type: "text", placeholder: "e.g. G4FLN918274" },
      { key: "fuelType", label: "Fuel Used", type: "select", options: ["PURE ELECTRIC (BEV)", "PETROL", "DIESEL (BS-VI)", "CNG / PETROL HYBRID"], defaultValue: "PETROL" },
      { key: "hypothecation", label: "Financier Name (if Hire-Purchase / Hypothecated)", type: "text", defaultValue: "None" },
    ],
  },
  {
    code: "Form 26",
    ruleCitation: "See Rule 53 of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Application for Issue of Duplicate Certificate of Registration",
    subtitle: "Lost, stolen, mutilated, or torn Smart Card RC replacement",
    purpose: "Official application for duplicate RC backed by Police Lost Report/FIR & Financier endorsement.",
    feeNote: "₹500 Duplicate RC Statutory Fee + Smart Card Fee",
    declarationText:
      "I declare that the original Certificate of Registration has been lost/destroyed/mutilated and has not been impounded by any authority.",
    fields: [
      { key: "rtoCode", label: "Registering Authority (RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "vehicleRegNo", label: "Vehicle Registration Number", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "applicantName", label: "Registered Owner Name", type: "text", autoFillFrom: "fullName" },
      { key: "reason", label: "Circumstances of Loss / Mutilation", type: "select", options: ["Lost / Misplaced", "Torn / Mutilated Smart Card", "Destroyed in Fire/Flood"], defaultValue: "Lost / Misplaced" },
      { key: "firNumber", label: "Police Station GD / E-Lost Report No. & Date", type: "text", placeholder: "e.g. E-LOST/DL/2026/09184" },
      { key: "financierConsent", label: "Financier NOC Reference (if hypothecated)", type: "text", defaultValue: "Not Applicable (No Hypothecation)" },
    ],
  },
  {
    code: "Form 28",
    ruleCitation: "See Rules 54 & 58 of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Application and Grant of No Objection Certificate (NOC)",
    subtitle: "Inter-State or Inter-RTO vehicle transfer clearance (Triplicate Format)",
    purpose: "Official NOC from Originating RTO certifying zero pending road tax, theft, or eChallan arrears.",
    feeNote: "₹300 Statutory Fee (NCRB & eChallan check auto-verified)",
    declarationText:
      "I declare that the vehicle is not involved in any theft case, pending court challan, or arrears of motor vehicle tax.",
    fields: [
      { key: "originRto", label: "Originating Registering Authority (From RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "destRto", label: "Destination State & RTO Code (To RTO)", type: "text", placeholder: "e.g. KA-01 Bengaluru, Karnataka" },
      { key: "vehicleRegNo", label: "Vehicle Registration Number", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "applicantName", label: "Registered Owner Name", type: "text", autoFillFrom: "fullName" },
      { key: "taxPaidUpto", label: "Motor Vehicle Road Tax Paid Upto", type: "text", defaultValue: "Lifetime Paid" },
      { key: "ncrbStatus", label: "Police / NCRB Clearance Status", type: "select", options: ["Clear (Verified No Theft Record)", "Pending Police Report"], defaultValue: "Clear (Verified No Theft Record)" },
    ],
  },
  {
    code: "Form 29",
    ruleCitation: "See Rule 55(1) of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Notice of Transfer of Ownership of a Motor Vehicle",
    subtitle: "Seller / Transferor statutory intimation submitted within 14 days of sale",
    purpose: "Official notice by the seller informing the Registering Authority of sale & delivery of vehicle.",
    feeNote: "Submitted jointly with Form 30",
    declarationText:
      "I have sold and delivered physical possession of the vehicle along with RC, Insurance, and PUCC to the transferee named above.",
    fields: [
      { key: "rtoCode", label: "Registering Authority (RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "vehicleRegNo", label: "Vehicle Registration Number", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "sellerName", label: "Name of Transferor (Seller)", type: "text", autoFillFrom: "fullName" },
      { key: "buyerName", label: "Name of Transferee (Buyer)", type: "text", placeholder: "Buyer Full Legal Name" },
      { key: "buyerAddress", label: "Buyer Address", type: "text", placeholder: "Buyer Complete Address with PIN" },
      { key: "saleDate", label: "Date of Sale & Delivery", type: "date", defaultValue: "2026-12-01" },
    ],
  },
  {
    code: "Form 30",
    ruleCitation: "See Rule 55(2) & (3) of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Application for Intimation and Transfer of Ownership",
    subtitle: "Part I (Transferor), Part II (Transferee) & Part III (Financier Consent)",
    purpose: "Application requesting RTO to record new registered owner on Vahan RC.",
    feeNote: "₹500 Ownership Transfer Fee + Smart Card Fee",
    declarationText:
      "We (Transferor & Transferee) declare that the ownership transfer has been effected bona fide without concealment of encumbrances.",
    fields: [
      { key: "rtoCode", label: "Registering Authority (RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "vehicleRegNo", label: "Vehicle Registration Number", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "sellerName", label: "Part I · Transferor (Seller) Name", type: "text", autoFillFrom: "fullName" },
      { key: "buyerName", label: "Part II · Transferee (Buyer) Name", type: "text", placeholder: "Buyer Full Legal Name" },
      { key: "buyerAddress", label: "Part II · Transferee Permanent Address", type: "text", placeholder: "Full Address for RC Smart Card Dispatch" },
      { key: "financierConsent", label: "Part III · Consent of Financier (if hypothecated)", type: "select", options: ["Not Hypothecated", "Financier Consent Attached"], defaultValue: "Not Hypothecated" },
    ],
  },
  {
    code: "Form 35",
    ruleCitation: "See Rule 61(1) of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Notice of Termination of Agreement of Hire-Purchase / Lease / Hypothecation",
    subtitle: "Loan closure HP removal notice signed jointly by owner & bank",
    purpose: "Removes Bank/NBFC hypothecation endorsement from Registration Certificate after full loan settlement.",
    feeNote: "₹500 HP Termination Fee (Instant via e-Sign Bank Integration)",
    declarationText:
      "We hereby declare that the agreement of hire-purchase/lease/hypothecation entered into between us has terminated with full satisfaction.",
    fields: [
      { key: "rtoCode", label: "Registering Authority (RTO)", type: "text", autoFillFrom: "rtoCode" },
      { key: "vehicleRegNo", label: "Vehicle Registration Number", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "ownerName", label: "Registered Owner Name", type: "text", autoFillFrom: "fullName" },
      { key: "financierName", label: "Bank / NBFC Financier Name", type: "text", placeholder: "e.g. State Bank of India / HDFC Bank" },
      { key: "nocRefNo", label: "Bank Loan Closure / Form 35 NOC Ref No.", type: "text", placeholder: "e.g. HP-NOC-2026-8841" },
      { key: "terminationDate", label: "Date of Termination", type: "date", defaultValue: "2026-12-01" },
    ],
  },
  {
    code: "Form 38",
    ruleCitation: "See Rule 62 of Central Motor Vehicles Rules, 1989",
    category: "VAHAN",
    title: "Application for Renewal of Certificate of Fitness (Transport Vehicles)",
    subtitle: "Mandatory periodic inspection at Automated Testing Station (ATS) / RTO",
    purpose: "Commercial goods/passenger vehicle safety, emission, braking, speed-governor, and AIS-140 compliance certification.",
    feeNote: "₹800 Inspection Fee + ATS Automated Testing Charges",
    declarationText:
      "I certify that the vehicle complies with brakes, steering, lighting, reflective tape, speed limiter, and BS emission norms.",
    fields: [
      { key: "rtoCode", label: "Inspecting Authority / ATS (RTO Code)", type: "text", autoFillFrom: "rtoCode" },
      { key: "vehicleRegNo", label: "Transport Vehicle Registration No.", type: "text", autoFillFrom: "vehicleRegNo" },
      { key: "ownerName", label: "Registered Owner / Fleet Operator", type: "text", autoFillFrom: "fullName" },
      { key: "speedGovernor", label: "Speed Limiting Device (SLD) Sealed & Working", type: "yesno", defaultValue: "Yes" },
      { key: "vltdAis140", label: "AIS-140 GPS & Panic Button Active", type: "yesno", defaultValue: "Yes" },
      { key: "reflectiveTape", label: "AIS-090 Retro-Reflective Tape Fitted", type: "yesno", defaultValue: "Yes" },
    ],
  },
];
