import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  Printer,
  Save,
  ScanText,
  X,
} from "lucide-react";
import {
  CaseFields,
  CaseHistoryData,
  CHECKBOX_GROUPS,
  CheckboxGroupsState,
  createEmptyCaseData,
  MedicationItem,
  OcrExtractionResult,
  SavedPatientRecord,
  SurfaceCondition,
  SurfaceKey,
  ToothChartState,
  ToothEntry,
  ToothOverlay,
  UncertainFieldNote,
} from "./types/dental";
import {
  loadClinicDefaults,
  loadSavedRecords,
  saveClinicDefaults,
  upsertPatientRecord,
  writeSavedRecords,
} from "./utils/storage";
import { Odontogram } from "./components/Odontogram";
import { MedicationRxSection } from "./components/MedicationRxSection";
import { PrescriptionScannerModal } from "./components/PrescriptionScannerModal";
import { OcrVerificationBar } from "./components/OcrVerificationBar";
import { PatientPrintView } from "./components/PatientPrintView";
import { PatientHistoryDrawer } from "./components/PatientHistoryDrawer";

interface StatusMessage {
  text: string;
  type: "success" | "error" | "info";
}

export default function App() {
  const [caseData, setCaseData] = useState<CaseHistoryData>(() =>
    createEmptyCaseData(loadClinicDefaults())
  );
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [savedRecords, setSavedRecords] = useState<SavedPatientRecord[]>(() =>
    loadSavedRecords()
  );

  // Modals & Drawers
  const [scannerOpen, setScannerOpen] = useState(false);
  const [printViewOpen, setPrintViewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clinicEditorOpen, setClinicEditorOpen] = useState(false);

  // OCR Verification Reference State
  const [scannedImageUrl, setScannedImageUrl] = useState("");
  const [rawTranscription, setRawTranscription] = useState("");
  const [uncertainFields, setUncertainFields] = useState<UncertainFieldNote[]>([]);

  // Inline Status Banner
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const notify = (text: string, type: "success" | "error" | "info" = "success") => {
    setStatusMessage({ text, type });
  };

  const updateField = <K extends keyof CaseFields>(key: K, value: CaseFields[K]) => {
    setCaseData((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: value,
      },
    }));
  };

  const toggleCheckbox = (group: keyof CheckboxGroupsState, label: string) => {
    setCaseData((prev) => {
      const current = prev.checkboxes[group];
      const next = current.includes(label)
        ? current.filter((item) => item !== label)
        : [...current, label];
      return {
        ...prev,
        checkboxes: {
          ...prev.checkboxes,
          [group]: next,
        },
      };
    });
  };

  const handleSaveClinicDefaults = () => {
    const ok = saveClinicDefaults({
      clinicName: caseData.fields.clinicName.trim(),
      doctorName: caseData.fields.doctorName.trim(),
      regNo: caseData.fields.regNo.trim(),
      clinicContact: caseData.fields.clinicContact.trim(),
    });
    if (ok) {
      notify("Saved clinic header details as default.", "success");
      setClinicEditorOpen(false);
    } else {
      notify("Could not save clinic defaults in this browser.", "error");
    }
  };

  const handleApplyOcrExtraction = (
    extracted: OcrExtractionResult,
    previewImageDataUrl: string
  ) => {
    setCaseData((prev) => {
      const nextFields: CaseFields = { ...prev.fields };
      if (extracted.fields) {
        (Object.keys(extracted.fields) as (keyof CaseFields)[]).forEach((key) => {
          const val = extracted.fields?.[key];
          if (typeof val === "string" && val.trim().length > 0) {
            // Preserve clinic letterhead unless explicitly present and non-empty
            nextFields[key] = val.trim();
          }
        });
      }

      const nextCheckboxes: CheckboxGroupsState = { ...prev.checkboxes };
      if (extracted.checkboxes) {
        (Object.keys(CHECKBOX_GROUPS) as (keyof CheckboxGroupsState)[]).forEach(
          (groupKey) => {
            const allowed = new Set(CHECKBOX_GROUPS[groupKey]);
            const incoming = extracted.checkboxes?.[groupKey];
            if (Array.isArray(incoming) && incoming.length > 0) {
              const valid = incoming.filter((item) => allowed.has(item));
              nextCheckboxes[groupKey] = Array.from(
                new Set([...prev.checkboxes[groupKey], ...valid])
              );
            }
          }
        );
      }

      // Map Tooth Findings to both visual Odontogram & Tooth Entries Table
      const nextChart: ToothChartState = { ...prev.toothChartState };
      const newEntries: ToothEntry[] = [];
      let detectedPrimary = false;

      if (Array.isArray(extracted.toothFindings)) {
        extracted.toothFindings.forEach((tf, idx) => {
          const fdi = String(tf.fdi || "").replace(/[^0-9]/g, "");
          if (!fdi) return;
          const numFdi = Number(fdi);
          if (numFdi >= 51 && numFdi <= 85) {
            detectedPrimary = true;
          }

          const existingTooth = nextChart[fdi] || {
            surfaces: { M: "clear", D: "clear", B: "clear", L: "clear", O: "clear" },
            overlay: "normal" as ToothOverlay,
          };

          const cond: SurfaceCondition =
            tf.surfaceCondition &&
            ["caries", "restoration", "fracture", "sealant", "clear"].includes(
              tf.surfaceCondition
            )
              ? tf.surfaceCondition
              : "caries";

          const updatedSurfaces = { ...existingTooth.surfaces };
          if (Array.isArray(tf.surfaces)) {
            tf.surfaces.forEach((s) => {
              const key = s.toUpperCase() as SurfaceKey;
              if (["M", "D", "B", "L", "O"].includes(key)) {
                updatedSurfaces[key] = cond;
              }
            });
          }

          const validOverlays: ToothOverlay[] = [
            "normal",
            "missing",
            "rct",
            "crown",
            "root_stump",
            "implant",
            "impacted",
          ];
          const overlay: ToothOverlay =
            tf.overlay && validOverlays.includes(tf.overlay)
              ? tf.overlay
              : existingTooth.overlay;

          nextChart[fdi] = {
            surfaces: updatedSurfaces,
            overlay,
          };

          const activeSurfSummary = (
            Object.entries(updatedSurfaces) as [SurfaceKey, SurfaceCondition][]
          )
            .filter(([, c]) => c !== "clear")
            .map(([s, c]) => `${s}:${c}`)
            .join(", ");

          newEntries.push({
            id: `ocr_te_${Date.now()}_${idx}`,
            teeth: fdi,
            exams: Array.isArray(tf.exams) ? tf.exams : [],
            surfaceSummary: [
              overlay !== "normal" ? `[${overlay.replace("_", " ")}]` : "",
              activeSurfSummary ? `(${activeSurfSummary})` : "",
            ]
              .filter(Boolean)
              .join(" "),
            investigations: Array.isArray(tf.investigations) ? tf.investigations : [],
            diagnosis: tf.diagnosis || "",
            provDiagnosis: tf.provDiagnosis || "",
            notes: tf.notes || "",
            treatment: tf.treatment || "",
            treatmentNotes: tf.treatmentNotes || "",
          });
        });
      }

      // Map Medications
      const newMedications: MedicationItem[] = Array.isArray(extracted.medications)
        ? extracted.medications
            .filter((m) => m.drugName && m.drugName.trim().length > 0)
            .map((m, idx) => ({
              id: `ocr_rx_${Date.now()}_${idx}`,
              drugName: (m.drugName || "").trim(),
              dosage: (m.dosage || "").trim(),
              frequency: (m.frequency || "").trim(),
              duration: (m.duration || "").trim(),
              instructions: (m.instructions || "").trim(),
            }))
        : [];

      return {
        ...prev,
        fields: nextFields,
        checkboxes: nextCheckboxes,
        dentitionMode: detectedPrimary ? "primary" : prev.dentitionMode,
        toothChartState: nextChart,
        toothEntries: [...prev.toothEntries, ...newEntries],
        medications:
          newMedications.length > 0
            ? [...prev.medications, ...newMedications]
            : prev.medications,
        verifiedByDoctor: false,
        verifiedAt: undefined,
      };
    });

    setScannedImageUrl(previewImageDataUrl);
    setRawTranscription(extracted.rawTranscription || "");
    setUncertainFields(extracted.uncertainFields || []);
    notify(
      "Prescription scanned and auto-filled. Verify all fields before saving or printing.",
      "info"
    );
  };

  const handleConfirmVerified = () => {
    const nowIso = new Date().toISOString();
    setCaseData((prev) => ({
      ...prev,
      verifiedByDoctor: true,
      verifiedAt: nowIso,
    }));
    notify("Case history & prescription marked as verified by clinician.", "success");
  };

  const handleSaveCase = (requirePrintAfter = false) => {
    const f = caseData.fields;
    const hasAnyContent =
      Boolean(f.patientName.trim()) ||
      Boolean(f.opdNo.trim()) ||
      Boolean(f.chiefComplaint.trim()) ||
      Boolean(f.definitiveDiagnosis.trim()) ||
      Boolean(f.treatmentPlan.trim()) ||
      Boolean(f.prescriptionAdvice.trim()) ||
      caseData.toothEntries.length > 0 ||
      caseData.medications.length > 0 ||
      Object.keys(caseData.toothChartState).length > 0;

    if (!hasAnyContent && !requirePrintAfter) {
      notify(
        "Enter patient details, tooth findings, or prescription items before saving.",
        "error"
      );
      return;
    }

    const result = upsertPatientRecord(caseData, activeRecordId, savedRecords);
    setSavedRecords(result.records);
    setActiveRecordId(result.savedRecord.id);

    const label =
      f.patientName.trim() || f.opdNo.trim() || "Patient Case";
    notify(
      result.persistedToStorage
        ? `Saved case history for ${label}.`
        : `Saved ${label} for this session (browser storage restricted).`,
      "success"
    );

    if (requirePrintAfter) {
      setPrintViewOpen(true);
    }
  };

  const handleNewCase = () => {
    const clinicDefaults = {
      clinicName: caseData.fields.clinicName,
      doctorName: caseData.fields.doctorName,
      regNo: caseData.fields.regNo,
      clinicContact: caseData.fields.clinicContact,
    };
    setCaseData(createEmptyCaseData(clinicDefaults));
    setActiveRecordId(null);
    setScannedImageUrl("");
    setRawTranscription("");
    setUncertainFields([]);
    notify("Started a blank IDA OPD case history form.", "info");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoadRecord = (rec: SavedPatientRecord) => {
    setCaseData(JSON.parse(JSON.stringify(rec.data)));
    setActiveRecordId(rec.id);
    setScannedImageUrl("");
    setRawTranscription("");
    setUncertainFields([]);
    notify(
      `Loaded case record for ${rec.data.fields.patientName || "Patient"}.`,
      "info"
    );
  };

  const handleDeleteRecord = (id: string) => {
    const next = savedRecords.filter((r) => r.id !== id);
    writeSavedRecords(next);
    setSavedRecords(next);
    if (activeRecordId === id) {
      setActiveRecordId(null);
    }
    notify("Deleted patient record.", "info");
  };

  const renderCheckboxGroup = (
    groupKey: keyof CheckboxGroupsState,
    columnsClass = "space-y-1.5"
  ) => (
    <div className={columnsClass}>
      {CHECKBOX_GROUPS[groupKey].map((label) => {
        const checked = caseData.checkboxes[groupKey].includes(label);
        return (
          <label
            key={label}
            className="flex items-start gap-2 cursor-pointer select-none text-slate-700 hover:text-slate-900"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleCheckbox(groupKey, label)}
              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer shrink-0"
            />
            <span className="text-xs leading-snug">{label}</span>
          </label>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            DentaScribe IDA
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#sec-demographics"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Demographics
            </a>
            <a
              href="#sec-medical"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Medical &amp; Exam
            </a>
            <a
              href="#sec-odontogram"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Odontogram
            </a>
            <a
              href="#sec-prescription"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Prescription
            </a>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Patient Records ({savedRecords.length})
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanText className="w-4 h-4" />
              <span>Scan Prescription</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Clinical Workspace */}
      <main id="top" className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5 flex-1 no-print">
        {/* Workspace Action & Verification Strip */}
        <section className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">
              {caseData.fields.patientName || "New OPD Case"}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {caseData.fields.opdNo || "OPD Unassigned"}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{caseData.fields.visitDate}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                caseData.verifiedByDoctor
                  ? "font-semibold text-emerald-700"
                  : "font-semibold text-amber-700"
              }
            >
              {caseData.verifiedByDoctor ? "Doctor Verified" : "Pending Verification"}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setClinicEditorOpen((prev) => !prev)}
              className="text-teal-700 hover:underline font-medium cursor-pointer"
            >
              {clinicEditorOpen ? "Hide Clinic Header" : "Clinic Header"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Records ({savedRecords.length})</span>
            </button>

            {!caseData.verifiedByDoctor ? (
              <button
                type="button"
                onClick={handleConfirmVerified}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Verified</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCaseData((prev) => ({ ...prev, verifiedByDoctor: false }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSaveCase(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Case History</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintViewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Patient Copy</span>
            </button>

            <button
              type="button"
              onClick={handleNewCase}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New Case</span>
            </button>
          </div>
        </section>

        {/* Floating Viewport Status Toast */}
        {statusMessage && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-40 max-w-md rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 border shadow-lg no-print ${
              statusMessage.type === "error"
                ? "bg-rose-50 text-rose-900 border-rose-300"
                : statusMessage.type === "info"
                ? "bg-sky-50 text-sky-900 border-sky-300"
                : "bg-emerald-50 text-emerald-900 border-emerald-300"
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss message"
              className="text-xs opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clinic Letterhead Editor (Toggleable) */}
        {clinicEditorOpen && (
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Clinic &amp; Practitioner Letterhead (Printed on Patient Copy)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleSaveClinicDefaults}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Save as Default
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label htmlFor="clinicName" className="block text-xs font-medium text-slate-600 mb-1">
                  Dental Clinic / Hospital Name
                </label>
                <input
                  id="clinicName"
                  type="text"
                  value={caseData.fields.clinicName}
                  onChange={(e) => updateField("clinicName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="doctorName" className="block text-xs font-medium text-slate-600 mb-1">
                  Consultant Doctor
                </label>
                <input
                  id="doctorName"
                  type="text"
                  value={caseData.fields.doctorName}
                  onChange={(e) => updateField("doctorName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="regNo" className="block text-xs font-medium text-slate-600 mb-1">
                  State Dental Council Reg.
                </label>
                <input
                  id="regNo"
                  type="text"
                  value={caseData.fields.regNo}
                  onChange={(e) => updateField("regNo", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="clinicContact" className="block text-xs font-medium text-slate-600 mb-1">
                  Clinic Contact / Address
                </label>
                <input
                  id="clinicContact"
                  type="text"
                  value={caseData.fields.clinicContact}
                  onChange={(e) => updateField("clinicContact", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </section>
        )}

        {/* Side-by-Side OCR Verification Reference (shown after scanning) */}
        <OcrVerificationBar
          scannedImageUrl={scannedImageUrl}
          rawTranscription={rawTranscription}
          uncertainFields={uncertainFields}
          verifiedByDoctor={caseData.verifiedByDoctor}
          verifiedAt={caseData.verifiedAt}
          onConfirmVerified={handleConfirmVerified}
          onDismissReference={() => {
            setScannedImageUrl("");
            setRawTranscription("");
            setUncertainFields([]);
          }}
        />

        {/* SECTION 01: Demographics, Chief Complaint & HOPI */}
        <section
          id="sec-demographics"
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              01. Patient Demographics, Chief Complaint (C/O) &amp; HOPI
            </h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <label htmlFor="opdNo" className="text-xs font-medium text-slate-600">
                  OPD No.
                </label>
                <input
                  id="opdNo"
                  type="text"
                  value={caseData.fields.opdNo}
                  onChange={(e) => updateField("opdNo", e.target.value)}
                  placeholder="OPD-101"
                  className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="visitDate" className="text-xs font-medium text-slate-600">
                  Date
                </label>
                <input
                  id="visitDate"
                  type="date"
                  value={caseData.fields.visitDate}
                  onChange={(e) => updateField("visitDate", e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-4">
              <label htmlFor="patientName" className="block text-xs font-medium text-slate-700 mb-1">
                Patient Full Name
              </label>
              <input
                id="patientName"
                type="text"
                value={caseData.fields.patientName}
                onChange={(e) => updateField("patientName", e.target.value)}
                placeholder="Enter patient name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="age" className="block text-xs font-medium text-slate-700 mb-1">
                Age (Yrs)
              </label>
              <input
                id="age"
                type="number"
                min="0"
                max="125"
                value={caseData.fields.age}
                onChange={(e) => updateField("age", e.target.value)}
                placeholder="32"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sex" className="block text-xs font-medium text-slate-700 mb-1">
                Sex
              </label>
              <select
                id="sex"
                value={caseData.fields.sex}
                onChange={(e) => updateField("sex", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="phone" className="block text-xs font-medium text-slate-700 mb-1">
                Contact Number
              </label>
              <input
                id="phone"
                type="tel"
                value={caseData.fields.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+91 XXXXX XXXXX"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="address" className="block text-xs font-medium text-slate-700 mb-1">
                Address / Locality
              </label>
              <input
                id="address"
                type="text"
                value={caseData.fields.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Locality / Town / City"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label htmlFor="occupation" className="block text-xs font-medium text-slate-700 mb-1">
                Occupation
              </label>
              <input
                id="occupation"
                type="text"
                value={caseData.fields.occupation}
                onChange={(e) => updateField("occupation", e.target.value)}
                placeholder="e.g., Teacher, Engineer, Homemaker"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chiefComplaint" className="block text-xs font-medium text-slate-700 mb-1">
                Chief Complaint (C/O) &amp; Duration
              </label>
              <textarea
                id="chiefComplaint"
                rows={4}
                value={caseData.fields.chiefComplaint}
                onChange={(e) => updateField("chiefComplaint", e.target.value)}
                placeholder="e.g., Pain in lower right back tooth since 5 days; sensitivity to cold water..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="hopiOnset" className="block text-xs font-medium text-slate-700 mb-1">
                    Onset &amp; Progression
                  </label>
                  <input
                    id="hopiOnset"
                    type="text"
                    value={caseData.fields.hopiOnset}
                    onChange={(e) => updateField("hopiOnset", e.target.value)}
                    placeholder="Sudden / Gradual"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor="hopiAggravating" className="block text-xs font-medium text-slate-700 mb-1">
                    Aggravating Factors
                  </label>
                  <input
                    id="hopiAggravating"
                    type="text"
                    value={caseData.fields.hopiAggravating}
                    onChange={(e) => updateField("hopiAggravating", e.target.value)}
                    placeholder="Hot, cold, chewing"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor="hopiRelieving" className="block text-xs font-medium text-slate-700 mb-1">
                    Relieving Factors
                  </label>
                  <input
                    id="hopiRelieving"
                    type="text"
                    value={caseData.fields.hopiRelieving}
                    onChange={(e) => updateField("hopiRelieving", e.target.value)}
                    placeholder="Analgesics, rest"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hopiDetails" className="block text-xs font-medium text-slate-700 mb-1">
                  History of Present Illness (HOPI) &amp; Prior Care
                </label>
                <textarea
                  id="hopiDetails"
                  rows={2}
                  value={caseData.fields.hopiDetails}
                  onChange={(e) => updateField("hopiDetails", e.target.value)}
                  placeholder="Nocturnal pain, radiation, swelling, pus discharge, prior medication..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 & 03: Dental/Habits & Medical/Family */}
        <div id="sec-medical" className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  02. Past Dental History &amp; Personal / Oral Habits
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Past Dental History
                  </h3>
                  {renderCheckboxGroup("pastDentalChecks")}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Personal &amp; Oral Habits
                  </h3>
                  {renderCheckboxGroup("habitChecks")}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="dentalNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  Past Dental / LA Notes
                </label>
                <input
                  id="dentalNotes"
                  type="text"
                  value={caseData.fields.dentalNotes}
                  onChange={(e) => updateField("dentalNotes", e.target.value)}
                  placeholder="LA tolerance, prior RCT/extraction"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="habitNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  Brushing Method &amp; Habit Frequency
                </label>
                <input
                  id="habitNotes"
                  type="text"
                  value={caseData.fields.habitNotes}
                  onChange={(e) => updateField("habitNotes", e.target.value)}
                  placeholder="Soft brush, frequency/yrs"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  03. Past Medical History &amp; Family History
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
                <div className="sm:col-span-7">
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Systemic Medical History
                  </h3>
                  {renderCheckboxGroup("medicalChecks")}
                </div>
                <div className="sm:col-span-5 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-700 mb-2">
                      Family History
                    </h3>
                    {renderCheckboxGroup("familyChecks")}
                  </div>
                  <div>
                    <label htmlFor="familyNotes" className="block text-xs font-medium text-slate-600 mb-1">
                      Family Notes
                    </label>
                    <input
                      id="familyNotes"
                      type="text"
                      value={caseData.fields.familyNotes}
                      onChange={(e) => updateField("familyNotes", e.target.value)}
                      placeholder="Specify condition"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="currentMedications" className="block text-xs font-medium text-slate-700 mb-1">
                  Current Medications
                </label>
                <input
                  id="currentMedications"
                  type="text"
                  value={caseData.fields.currentMedications}
                  onChange={(e) => updateField("currentMedications", e.target.value)}
                  placeholder="Drug name, dose & frequency"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="allergiesAndMedicalNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  Allergies (Drug/LA/Latex) &amp; Notes
                </label>
                <input
                  id="allergiesAndMedicalNotes"
                  type="text"
                  value={caseData.fields.allergiesAndMedicalNotes}
                  onChange={(e) =>
                    updateField("allergiesAndMedicalNotes", e.target.value)
                  }
                  placeholder="NKDA or specify allergies / HbA1c / INR"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </section>
        </div>

        {/* SECTION 04 & 05: General / Extra-Oral & Soft Tissue / Perio */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  04. General &amp; Extra-Oral Examination
                </h2>
              </div>
              {renderCheckboxGroup(
                "extraOralChecks",
                "grid grid-cols-1 sm:grid-cols-2 gap-2"
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="vitalsNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  General Build, Gait &amp; Vitals
                </label>
                <input
                  id="vitalsNotes"
                  type="text"
                  value={caseData.fields.vitalsNotes}
                  onChange={(e) => updateField("vitalsNotes", e.target.value)}
                  placeholder="BP 120/80 mmHg, Pulse 74/min"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="extraOralNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  TMJ, Mouth Opening &amp; Lymph Nodes
                </label>
                <input
                  id="extraOralNotes"
                  type="text"
                  value={caseData.fields.extraOralNotes}
                  onChange={(e) => updateField("extraOralNotes", e.target.value)}
                  placeholder="Opening 42 mm, LN non-palpable"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  05. Intra-Oral Soft Tissue, Periodontal &amp; Occlusion
                </h2>
              </div>
              {renderCheckboxGroup(
                "softTissueChecks",
                "grid grid-cols-1 sm:grid-cols-2 gap-2"
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="softTissueNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  Mucosa, Gingiva &amp; Lesion Details
                </label>
                <input
                  id="softTissueNotes"
                  type="text"
                  value={caseData.fields.softTissueNotes}
                  onChange={(e) => updateField("softTissueNotes", e.target.value)}
                  placeholder="Site, size, BOP, pockets, furcation"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="occlusionNotes" className="block text-xs font-medium text-slate-700 mb-1">
                  Occlusion &amp; Calculus / Stain Status
                </label>
                <input
                  id="occlusionNotes"
                  type="text"
                  value={caseData.fields.occlusionNotes}
                  onChange={(e) => updateField("occlusionNotes", e.target.value)}
                  placeholder="Angle Class I/II/III, overjet/overbite"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </section>
        </div>

        {/* SECTION 06: Interactive Odontogram */}
        <Odontogram
          dentitionMode={caseData.dentitionMode}
          toothChartState={caseData.toothChartState}
          toothEntries={caseData.toothEntries}
          onDentitionChange={(mode) =>
            setCaseData((prev) => ({ ...prev, dentitionMode: mode }))
          }
          onToothChartChange={(next) =>
            setCaseData((prev) => ({ ...prev, toothChartState: next }))
          }
          onToothEntriesChange={(next) =>
            setCaseData((prev) => ({ ...prev, toothEntries: next }))
          }
          onNotify={notify}
        />

        {/* SECTION 07: Investigations, Diagnosis, Treatment Plan & Prescription */}
        <section
          id="sec-prescription"
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              07. Investigations, Final Diagnosis, Treatment Plan &amp; Prescription (Rx)
            </h2>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-2">
              Overall Investigations Ordered / Reviewed
            </h3>
            {renderCheckboxGroup(
              "investigationChecks",
              "grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="radiologyFindings" className="block text-xs font-medium text-slate-700 mb-1">
                Radiographic Findings (IOPA / OPG / CBCT)
              </label>
              <textarea
                id="radiologyFindings"
                rows={2}
                value={caseData.fields.radiologyFindings}
                onChange={(e) => updateField("radiologyFindings", e.target.value)}
                placeholder="Caries depth, periapical radiolucency, alveolar bone level..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label htmlFor="labFindings" className="block text-xs font-medium text-slate-700 mb-1">
                Laboratory / Blood / Vitality Findings
              </label>
              <textarea
                id="labFindings"
                rows={2}
                value={caseData.fields.labFindings}
                onChange={(e) => updateField("labFindings", e.target.value)}
                placeholder="RBS/HbA1c, CBC, PT/INR, vitality test results..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="differentialDiagnosis" className="block text-xs font-medium text-slate-700 mb-1">
                Differential Diagnosis
              </label>
              <textarea
                id="differentialDiagnosis"
                rows={2}
                value={caseData.fields.differentialDiagnosis}
                onChange={(e) => updateField("differentialDiagnosis", e.target.value)}
                placeholder="Possible conditions considered..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label htmlFor="definitiveDiagnosis" className="block text-xs font-medium text-slate-700 mb-1">
                Final / Definitive Diagnosis
              </label>
              <textarea
                id="definitiveDiagnosis"
                rows={2}
                value={caseData.fields.definitiveDiagnosis}
                onChange={(e) => updateField("definitiveDiagnosis", e.target.value)}
                placeholder="Confirmed diagnosis for the patient..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="treatmentPlan" className="block text-xs font-medium text-slate-700 mb-1">
              Phased Treatment Plan
            </label>
            <textarea
              id="treatmentPlan"
              rows={2}
              value={caseData.fields.treatmentPlan}
              onChange={(e) => updateField("treatmentPlan", e.target.value)}
              placeholder="Phase I (Emergency/Prophylaxis), Phase II (Restorative/Endo/Surgical), Phase III (Prosthetic/Rehab)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Structured Rx Medications & Advice */}
          <MedicationRxSection
            medications={caseData.medications}
            prescriptionAdvice={caseData.fields.prescriptionAdvice}
            onMedicationsChange={(next) =>
              setCaseData((prev) => ({ ...prev, medications: next }))
            }
            onPrescriptionAdviceChange={(val) =>
              updateField("prescriptionAdvice", val)
            }
          />

          {/* Follow-up & Informed Consent */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pt-4 border-t border-slate-200">
            <div>
              <label htmlFor="followUpDate" className="block text-xs font-medium text-slate-700 mb-1">
                Next Follow-Up / Recall Date
              </label>
              <input
                id="followUpDate"
                type="date"
                value={caseData.fields.followUpDate}
                onChange={(e) => updateField("followUpDate", e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={caseData.consent}
                onChange={(e) =>
                  setCaseData((prev) => ({ ...prev, consent: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
              />
              <span>
                Diagnosis, treatment options, risks &amp; estimated cost explained; informed consent obtained.
              </span>
            </label>
          </div>

          {/* Final Verify, Save & Print Bar */}
          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {!caseData.verifiedByDoctor && (
                <button
                  type="button"
                  onClick={handleConfirmVerified}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm All Details Verified</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSaveCase(false)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save to Patient Case History</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSaveCase(true)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Save &amp; Print Physical Patient Copy</span>
            </button>
          </div>
        </section>
      </main>

      {/* Modals & Drawers */}
      <PrescriptionScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onApplyExtraction={handleApplyOcrExtraction}
      />

      <PatientPrintView
        isOpen={printViewOpen}
        data={caseData}
        onClose={() => setPrintViewOpen(false)}
        onMarkVerified={handleConfirmVerified}
        onNotify={notify}
      />

      <PatientHistoryDrawer
        isOpen={historyOpen}
        records={savedRecords}
        activeRecordId={activeRecordId}
        onClose={() => setHistoryOpen(false)}
        onLoadRecord={handleLoadRecord}
        onPrintRecord={(rec) => {
          handleLoadRecord(rec);
          setHistoryOpen(false);
          setPrintViewOpen(true);
        }}
        onDeleteRecord={handleDeleteRecord}
      />
    </div>
  );
}
