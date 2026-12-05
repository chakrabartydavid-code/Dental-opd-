export type SurfaceKey = "M" | "D" | "B" | "L" | "O";
export type SurfaceCondition = "clear" | "caries" | "restoration" | "fracture" | "sealant";
export type ToothOverlay =
  | "normal"
  | "missing"
  | "rct"
  | "crown"
  | "root_stump"
  | "implant"
  | "impacted";

export type DentitionMode = "permanent" | "primary";

export interface ToothSurfaceMap {
  M: SurfaceCondition;
  D: SurfaceCondition;
  B: SurfaceCondition;
  L: SurfaceCondition;
  O: SurfaceCondition;
}

export interface ToothState {
  surfaces: ToothSurfaceMap;
  overlay: ToothOverlay;
}

export type ToothChartState = Record<string, ToothState>;

export interface ToothEntry {
  id: string;
  teeth: string;
  exams: string[];
  surfaceSummary: string;
  investigations: string[];
  diagnosis: string;
  provDiagnosis: string;
  notes: string;
  treatment: string;
  treatmentNotes: string;
}

export interface MedicationItem {
  id: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface CaseFields {
  clinicName: string;
  doctorName: string;
  regNo: string;
  clinicContact: string;
  opdNo: string;
  visitDate: string;
  patientName: string;
  age: string;
  sex: string;
  phone: string;
  address: string;
  occupation: string;
  chiefComplaint: string;
  hopiOnset: string;
  hopiAggravating: string;
  hopiRelieving: string;
  hopiDetails: string;
  dentalNotes: string;
  habitNotes: string;
  familyNotes: string;
  currentMedications: string;
  allergiesAndMedicalNotes: string;
  vitalsNotes: string;
  extraOralNotes: string;
  softTissueNotes: string;
  occlusionNotes: string;
  radiologyFindings: string;
  labFindings: string;
  differentialDiagnosis: string;
  definitiveDiagnosis: string;
  treatmentPlan: string;
  prescriptionAdvice: string;
  followUpDate: string;
}

export interface CheckboxGroupsState {
  pastDentalChecks: string[];
  habitChecks: string[];
  medicalChecks: string[];
  familyChecks: string[];
  extraOralChecks: string[];
  softTissueChecks: string[];
  investigationChecks: string[];
}

export interface UncertainFieldNote {
  field: string;
  note: string;
}

export interface CaseHistoryData {
  fields: CaseFields;
  checkboxes: CheckboxGroupsState;
  consent: boolean;
  dentitionMode: DentitionMode;
  toothChartState: ToothChartState;
  toothEntries: ToothEntry[];
  medications: MedicationItem[];
  verifiedByDoctor: boolean;
  verifiedAt?: string;
}

export interface SavedPatientRecord {
  id: string;
  savedAt: string;
  savedAtShort: string;
  data: CaseHistoryData;
}

export interface ClinicDefaults {
  clinicName: string;
  doctorName: string;
  regNo: string;
  clinicContact: string;
}

export interface OcrToothFinding {
  fdi: string;
  surfaces?: SurfaceKey[];
  surfaceCondition?: SurfaceCondition;
  overlay?: ToothOverlay;
  exams?: string[];
  investigations?: string[];
  diagnosis?: string;
  provDiagnosis?: string;
  notes?: string;
  treatment?: string;
  treatmentNotes?: string;
}

export interface OcrExtractionResult {
  rawTranscription?: string;
  fields?: Partial<CaseFields>;
  checkboxes?: Partial<CheckboxGroupsState>;
  toothFindings?: OcrToothFinding[];
  medications?: Array<{
    drugName?: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
    instructions?: string;
  }>;
  uncertainFields?: UncertainFieldNote[];
}

export const CHECKBOX_GROUPS: Record<keyof CheckboxGroupsState, string[]> = {
  pastDentalChecks: [
    "Previous dental visit / checkup",
    "Oral prophylaxis (scaling)",
    "Restoration / Filling",
    "Root canal treatment (RCT)",
    "Crown / Bridge / Denture",
    "Extraction / Minor surgery",
    "Previous LA given (no reaction)",
  ],
  habitChecks: [
    "Brushes once daily",
    "Brushes twice daily",
    "Interdental aid / Mouthwash",
    "Tobacco smoking",
    "Smokeless tobacco / Gutka / Paan",
    "Alcohol consumption",
    "Bruxism / Clenching",
  ],
  medicalChecks: [
    "No significant medical illness",
    "Diabetes Mellitus",
    "Hypertension",
    "Heart / CVS / Rheumatic fever",
    "Asthma / Respiratory / TB",
    "Bleeding disorder / Anticoagulants",
    "Liver / Kidney / Thyroid / Epilepsy",
    "Hepatitis / HIV / Infectious illness",
    "Drug / LA / Latex allergy",
    "Pregnancy / Lactation",
  ],
  familyChecks: [
    "Non-contributory",
    "Diabetes / HTN / Heart disease",
    "Bleeding disorder / Malignancy",
    "Dental / jaw traits",
  ],
  extraOralChecks: [
    "Build & gait normal",
    "Facial symmetry & profile normal",
    "Facial asymmetry / Swelling",
    "Lips competent & normal",
    "TMJ normal (no click/pain)",
    "TMJ clicking / tenderness",
    "Lymph nodes non-palpable",
    "Lymph nodes palpable",
  ],
  softTissueChecks: [
    "Mucosa, tongue, palate & floor normal",
    "Gingiva normal (colour & contour)",
    "Gingivitis / Bleeding on probing",
    "Periodontal pockets / Recession",
    "Ulcer / White-red patch / Growth",
    "Intra-oral swelling / Sinus tract",
  ],
  investigationChecks: [
    "IOPA Radiograph",
    "Bitewing Radiograph",
    "OPG (Panoramic)",
    "CBCT / Occlusal",
    "Pulp Vitality (Cold/EPT)",
    "Blood Sugar (FBS/RBS/HbA1c)",
    "CBC / PT-INR / BT-CT",
    "Biopsy / Histopathology",
  ],
};

export const PERMANENT_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const PERMANENT_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const PRIMARY_UPPER = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const PRIMARY_LOWER = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export const SURFACE_COLORS: Record<SurfaceCondition, string> = {
  clear: "#ffffff",
  caries: "#e11d48",
  restoration: "#0284c7",
  fracture: "#d97706",
  sealant: "#059669",
};

export const ORAL_EXAM_OPTIONS = [
  "Dental Caries",
  "Deep Dental Caries",
  "Tooth Missing",
  "Root Stump",
  "Tender on Percussion (TOP+)",
  "Mobility Grade I",
  "Mobility Grade II",
  "Mobility Grade III",
  "Furcation Involvement",
  "Attrition / Abrasion / Erosion",
  "Crown Fracture",
  "Impacted / Partially Erupted",
  "Existing Restoration / Crown",
];

export const TOOTH_INVESTIGATION_OPTIONS = [
  "IOPA Radiograph",
  "Bitewing Radiograph",
  "OPG",
  "CBCT Mandible",
  "CBCT Maxilla",
  "Pulp Vitality Test (Cold/EPT)",
];

export const TREATMENT_OPTIONS = [
  "Composite Restoration",
  "GIC Restoration",
  "Indirect Pulp Capping (IPC)",
  "Root Canal Treatment (RCT)",
  "RCT + Full Coverage Crown",
  "Full Coverage Crown / Bridge",
  "Simple Extraction",
  "Surgical Extraction / Disimpaction",
  "Scaling & Root Planing (SRP)",
  "Dental Implant",
  "Removable / Fixed Prosthesis",
  "Pit & Fissure Sealant",
  "Observation / Follow-up",
];

export const DIAGNOSIS_SUGGESTIONS = [
  "Dental Caries (Enamel/Dentin)",
  "Symptomatic Irreversible Pulpitis",
  "Pulp Necrosis with Symptomatic Apical Periodontitis",
  "Acute Periapical Abscess",
  "Chronic Generalized Periodontitis",
  "Localized Periodontitis",
  "Root Stump / Non-Restorable Tooth",
  "Impacted Mandibular Third Molar",
  "Edentulous Space",
];

export const PROV_DIAGNOSIS_SUGGESTIONS = [
  "Reversible Pulpitis",
  "Irreversible Pulpitis",
  "Apical Periodontitis",
  "Periodontal Disease",
  "Pericoronitis",
  "Dentinal Hypersensitivity",
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function createEmptyCaseData(clinicDefaults?: ClinicDefaults): CaseHistoryData {
  return {
    fields: {
      clinicName: clinicDefaults?.clinicName ?? "SmileCare Dental Clinic & Implant Centre",
      doctorName: clinicDefaults?.doctorName ?? "Dr. A. Sharma, BDS, MDS",
      regNo: clinicDefaults?.regNo ?? "DCI/Reg-14892",
      clinicContact: clinicDefaults?.clinicContact ?? "+91 98765 43210 | Main Road",
      opdNo: "",
      visitDate: getTodayIsoDate(),
      patientName: "",
      age: "",
      sex: "",
      phone: "",
      address: "",
      occupation: "",
      chiefComplaint: "",
      hopiOnset: "",
      hopiAggravating: "",
      hopiRelieving: "",
      hopiDetails: "",
      dentalNotes: "",
      habitNotes: "",
      familyNotes: "",
      currentMedications: "",
      allergiesAndMedicalNotes: "",
      vitalsNotes: "",
      extraOralNotes: "",
      softTissueNotes: "",
      occlusionNotes: "",
      radiologyFindings: "",
      labFindings: "",
      differentialDiagnosis: "",
      definitiveDiagnosis: "",
      treatmentPlan: "",
      prescriptionAdvice: "",
      followUpDate: "",
    },
    checkboxes: {
      pastDentalChecks: [],
      habitChecks: [],
      medicalChecks: [],
      familyChecks: [],
      extraOralChecks: [],
      softTissueChecks: [],
      investigationChecks: [],
    },
    consent: false,
    dentitionMode: "permanent",
    toothChartState: {},
    toothEntries: [],
    medications: [],
    verifiedByDoctor: false,
  };
}
