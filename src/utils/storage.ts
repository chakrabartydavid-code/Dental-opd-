import {
  CaseHistoryData,
  ClinicDefaults,
  SavedPatientRecord,
} from "../types/dental";

const CASES_STORAGE_KEY = "dentascribe_ida_cases_v1";
const LEGACY_CASES_STORAGE_KEY = "ida_dental_opd_cases_v2";
const CLINIC_STORAGE_KEY = "ida_dental_clinic_defaults_v1";

// In-memory fallback when browser/iframe restricts localStorage
let memoryRecords: SavedPatientRecord[] = [];
let memoryClinicDefaults: ClinicDefaults | undefined;

export function loadClinicDefaults(): ClinicDefaults | undefined {
  try {
    const raw = window.localStorage.getItem(CLINIC_STORAGE_KEY);
    if (!raw) return memoryClinicDefaults;
    const parsed = JSON.parse(raw) as Partial<ClinicDefaults>;
    return {
      clinicName: parsed.clinicName || "SmileCare Dental Clinic & Implant Centre",
      doctorName: parsed.doctorName || "Dr. A. Sharma, BDS, MDS",
      regNo: parsed.regNo || "DCI/Reg-14892",
      clinicContact: parsed.clinicContact || "+91 98765 43210 | Main Road",
    };
  } catch {
    return memoryClinicDefaults;
  }
}

export function saveClinicDefaults(defaults: ClinicDefaults): boolean {
  memoryClinicDefaults = { ...defaults };
  try {
    window.localStorage.setItem(CLINIC_STORAGE_KEY, JSON.stringify(defaults));
    return true;
  } catch {
    return true;
  }
}

export function loadSavedRecords(): SavedPatientRecord[] {
  try {
    const raw =
      window.localStorage.getItem(CASES_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_CASES_STORAGE_KEY);
    if (!raw) return memoryRecords;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return memoryRecords;
    const normalized = parsed.map((rec) => ({
      id: rec.id || `case_${Date.now()}`,
      savedAt: rec.savedAt || new Date().toISOString(),
      savedAtShort: rec.savedAtShort || new Date().toLocaleDateString(),
      data: {
        ...rec.data,
        medications: Array.isArray(rec.data?.medications) ? rec.data.medications : [],
        toothEntries: Array.isArray(rec.data?.toothEntries) ? rec.data.toothEntries : [],
        verifiedByDoctor: Boolean(rec.data?.verifiedByDoctor),
      },
    }));
    memoryRecords = normalized;
    return normalized;
  } catch {
    return memoryRecords;
  }
}

export function writeSavedRecords(records: SavedPatientRecord[]): {
  ok: boolean;
  persistedToStorage: boolean;
} {
  memoryRecords = records;
  try {
    window.localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(records));
    return { ok: true, persistedToStorage: true };
  } catch {
    return { ok: true, persistedToStorage: false };
  }
}

export function upsertPatientRecord(
  data: CaseHistoryData,
  existingRecordId?: string | null,
  currentRecords?: SavedPatientRecord[]
): {
  records: SavedPatientRecord[];
  savedRecord: SavedPatientRecord;
  persistedToStorage: boolean;
} {
  const existing = currentRecords ?? loadSavedRecords();
  const now = new Date();
  const clonedData: CaseHistoryData = JSON.parse(JSON.stringify(data));

  if (existingRecordId) {
    const idx = existing.findIndex((r) => r.id === existingRecordId);
    if (idx >= 0) {
      const updated: SavedPatientRecord = {
        ...existing[idx],
        savedAt: now.toISOString(),
        savedAtShort: now.toLocaleDateString(),
        data: clonedData,
      };
      const next = [updated, ...existing.filter((r) => r.id !== existingRecordId)];
      const writeRes = writeSavedRecords(next);
      return {
        records: next,
        savedRecord: updated,
        persistedToStorage: writeRes.persistedToStorage,
      };
    }
  }

  const created: SavedPatientRecord = {
    id: `case_${now.getTime()}`,
    savedAt: now.toISOString(),
    savedAtShort: now.toLocaleDateString(),
    data: clonedData,
  };
  const next = [created, ...existing];
  const writeRes = writeSavedRecords(next);
  return {
    records: next,
    savedRecord: created,
    persistedToStorage: writeRes.persistedToStorage,
  };
}
