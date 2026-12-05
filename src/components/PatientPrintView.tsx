import React, { useState } from "react";
import { CheckCircle2, Download, Printer, X } from "lucide-react";
import { CaseHistoryData } from "../types/dental";
import { CompactArchSnapshotSVG } from "./Odontogram";
import { generatePatientCasePdf } from "../utils/pdfGenerator";

interface PatientPrintViewProps {
  isOpen: boolean;
  data: CaseHistoryData;
  onClose: () => void;
  onMarkVerified: () => void;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

export const PatientPrintView: React.FC<PatientPrintViewProps> = ({
  isOpen,
  data,
  onClose,
  onMarkVerified,
  onNotify,
}) => {
  const [downloadNote, setDownloadNote] = useState<string>("");

  if (!isOpen) return null;

  const f = data.fields;
  const cb = data.checkboxes;

  const medList = cb.medicalChecks.join(", ") || "None reported";
  const allergyText = f.allergiesAndMedicalNotes || "NKDA";
  const dentalHabitText =
    [...cb.pastDentalChecks, ...cb.habitChecks].join(", ") || "None reported";
  const extraOralText =
    [...cb.extraOralChecks, f.vitalsNotes, f.extraOralNotes]
      .filter(Boolean)
      .join("; ") || "Within normal limits";
  const softTissueText =
    [...cb.softTissueChecks, f.softTissueNotes, f.occlusionNotes]
      .filter(Boolean)
      .join("; ") || "Normal";
  const invText =
    [...cb.investigationChecks, f.radiologyFindings, f.labFindings]
      .filter(Boolean)
      .join("; ") || "None";

  const handleDownloadPdf = () => {
    try {
      const filename = generatePatientCasePdf(data);
      const msg = `Downloaded ${filename}. Open it to print a physical copy anytime.`;
      setDownloadNote(msg);
      onNotify?.(msg, "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not generate PDF file.";
      setDownloadNote(msg);
      onNotify?.(msg, "error");
    }
  };

  const handlePrint = () => {
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    try {
      window.print();
    } catch {
      // Blocked by sandbox
    }

    if (inIframe) {
      setDownloadNote(
        "If your browser blocks direct printing inside the preview pane, click Download A4 PDF and print the downloaded file."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-[2px] overflow-y-auto p-3 sm:p-6 print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible">
      <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-none print:rounded-none print:max-w-none">
        {/* Modal Toolbar (Hidden on Print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h3 className="text-sm sm:text-base font-semibold">
              Patient Physical Copy — A4 Print &amp; PDF Preview
            </h3>
            <p className="text-xs text-slate-300">
              {data.verifiedByDoctor
                ? "Verified by clinician · Download A4 PDF or print for patient records"
                : "Pending verification · Review details or mark verified before printing"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!data.verifiedByDoctor && (
              <button
                type="button"
                onClick={onMarkVerified}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Verified</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download A4 PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-slate-700 hover:bg-slate-600 text-white cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {downloadNote && (
          <div className="bg-teal-50 border-b border-teal-200 px-5 py-2.5 text-xs text-teal-900 flex items-center justify-between no-print">
            <span>{downloadNote}</span>
            <button
              type="button"
              onClick={() => setDownloadNote("")}
              className="ml-4 font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Sheet Backdrop */}
        <div className="bg-slate-200 p-4 sm:p-6 overflow-x-auto print:bg-white print:p-0">
          <div className="print-only-root w-[210mm] min-h-[285mm] mx-auto bg-white text-slate-900 p-[11mm] shadow-lg border border-slate-300 text-[11px] leading-snug print:w-full print:min-h-0 print:p-0 print:shadow-none print:border-none">
            {/* Clinic Letterhead */}
            <div className="flex items-start justify-between border-b-2 border-teal-800 pb-2.5 mb-3">
              <div>
                <div className="text-lg font-bold text-teal-900 tracking-tight">
                  {f.clinicName || "Dental Clinic & OPD"}
                </div>
                <div className="text-[11px] text-slate-600">{f.clinicContact}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-slate-900">{f.doctorName}</div>
                <div className="text-[10px] text-slate-600 font-mono-tabular">
                  Reg. No.: {f.regNo || "—"}
                </div>
                <div className="text-[10px] font-semibold text-teal-800 mt-0.5 font-mono-tabular">
                  OPD No: {f.opdNo || "—"} · Date: {f.visitDate || "—"}
                </div>
              </div>
            </div>

            {/* Patient Demographics Banner */}
            <div className="bg-slate-50 border border-slate-300 rounded-md p-2.5 mb-3 grid grid-cols-3 gap-2">
              <div>
                <span className="font-semibold text-slate-600">Patient Name:</span>{" "}
                <span className="font-bold text-slate-900">{f.patientName || "—"}</span>
              </div>
              <div className="tabular-nums">
                <span className="font-semibold text-slate-600">Age / Sex:</span>{" "}
                {f.age || "—"} Yrs / {f.sex || "—"}
              </div>
              <div className="font-mono-tabular">
                <span className="font-semibold text-slate-600">Contact:</span>{" "}
                {f.phone || "—"}
              </div>
              <div className="col-span-2">
                <span className="font-semibold text-slate-600">Address:</span>{" "}
                {f.address || "—"}
              </div>
              <div>
                <span className="font-semibold text-slate-600">Occupation:</span>{" "}
                {f.occupation || "—"}
              </div>
            </div>

            {/* Chief Complaint & History Summary */}
            <div className="space-y-2 mb-3">
              <div className="border border-slate-300 rounded-md p-2">
                <div className="font-bold text-teal-900 text-[10px] tracking-wide mb-0.5">
                  CHIEF COMPLAINT &amp; HISTORY OF PRESENT ILLNESS
                </div>
                <div>
                  <span className="font-semibold">C/O:</span> {f.chiefComplaint || "—"}
                </div>
                <div className="text-slate-700 mt-0.5">
                  <span className="font-semibold">HOPI:</span>{" "}
                  {[
                    f.hopiOnset,
                    f.hopiAggravating ? `Aggravated by: ${f.hopiAggravating}` : "",
                    f.hopiRelieving ? `Relieved by: ${f.hopiRelieving}` : "",
                    f.hopiDetails,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="border border-slate-300 rounded-md p-2">
                  <div className="font-bold text-teal-900 text-[10px] tracking-wide mb-0.5">
                    MEDICAL HISTORY &amp; ALLERGIES
                  </div>
                  <div>
                    <span className="font-semibold">Systemic:</span> {medList}
                  </div>
                  <div>
                    <span className="font-semibold">Medications:</span>{" "}
                    {f.currentMedications || "None"}
                  </div>
                  <div>
                    <span className="font-semibold">Allergies:</span> {allergyText}
                  </div>
                </div>
                <div className="border border-slate-300 rounded-md p-2">
                  <div className="font-bold text-teal-900 text-[10px] tracking-wide mb-0.5">
                    DENTAL, HABITS &amp; CLINICAL EXAM
                  </div>
                  <div>
                    <span className="font-semibold">Dental/Habits:</span> {dentalHabitText}
                  </div>
                  <div>
                    <span className="font-semibold">Extra-Oral:</span> {extraOralText}
                  </div>
                  <div>
                    <span className="font-semibold">Intra-Oral Soft/Perio:</span>{" "}
                    {softTissueText}
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Odontogram Snapshot */}
            <div className="border border-slate-300 rounded-md p-2 mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-teal-900 text-[10px] tracking-wide">
                  DENTAL CHART (FDI ODONTOGRAM)
                </span>
                <span className="text-[9px] text-slate-600">
                  Red: Caries · Blue: Restoration · Amber: Fracture · Green: Sealant
                </span>
              </div>
              <CompactArchSnapshotSVG
                dentitionMode={data.dentitionMode}
                toothChartState={data.toothChartState}
              />
            </div>

            {/* Tooth Examination Summary Table */}
            <div className="border border-slate-300 rounded-md overflow-hidden mb-3">
              <div className="bg-slate-100 px-2.5 py-1 font-bold text-slate-800 text-[10px] tracking-wide border-b border-slate-300">
                TOOTH-WISE FINDINGS, DIAGNOSIS &amp; PLANNED TREATMENT
              </div>
              <table className="w-full text-left border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    <th className="py-1 px-2 w-14">Tooth</th>
                    <th className="py-1 px-2">Findings &amp; Surfaces</th>
                    <th className="py-1 px-2">Diagnosis</th>
                    <th className="py-1 px-2">Planned Treatment</th>
                  </tr>
                </thead>
                <tbody>
                  {data.toothEntries.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-2 px-2 text-center text-slate-500">
                        No individual tooth chart entries recorded.
                      </td>
                    </tr>
                  ) : (
                    data.toothEntries.map((t) => (
                      <tr key={t.id} className="border-b border-slate-200">
                        <td className="py-1.5 px-2 font-bold font-mono-tabular text-slate-900">
                          #{t.teeth}
                        </td>
                        <td className="py-1.5 px-2">
                          {[t.exams.join(", "), t.surfaceSummary]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                        <td className="py-1.5 px-2 font-medium">
                          {[
                            t.diagnosis,
                            t.provDiagnosis ? `(Prov: ${t.provDiagnosis})` : "",
                          ]
                            .filter(Boolean)
                            .join(" ") || "—"}
                        </td>
                        <td className="py-1.5 px-2">
                          {[t.treatment, t.treatmentNotes].filter(Boolean).join(" — ") ||
                            "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Investigations & Definitive Diagnosis */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="border border-slate-300 rounded-md p-2">
                <div className="font-bold text-teal-900 text-[10px] tracking-wide mb-0.5">
                  INVESTIGATIONS &amp; FINAL DIAGNOSIS
                </div>
                <div>
                  <span className="font-semibold">Investigations:</span> {invText}
                </div>
                <div className="mt-0.5">
                  <span className="font-semibold">Differential Dx:</span>{" "}
                  {f.differentialDiagnosis || "—"}
                </div>
                <div className="mt-0.5">
                  <span className="font-semibold">Definitive Diagnosis:</span>{" "}
                  <span className="font-bold text-slate-900">
                    {f.definitiveDiagnosis || "—"}
                  </span>
                </div>
              </div>
              <div className="border border-slate-300 rounded-md p-2">
                <div className="font-bold text-teal-900 text-[10px] tracking-wide mb-0.5">
                  PHASED TREATMENT PLAN
                </div>
                <div className="whitespace-pre-line">{f.treatmentPlan || "—"}</div>
              </div>
            </div>

            {/* Structured Prescription (Rx) & Instructions */}
            <div className="border border-teal-800/50 bg-teal-50/20 rounded-md p-2.5 mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-teal-900 text-[10px] tracking-wide">
                  Rx / PRESCRIPTION &amp; HOME CARE INSTRUCTIONS
                </span>
                <span className="font-semibold text-slate-800 text-[10px] font-mono-tabular">
                  Next Follow-Up: {f.followUpDate || "As advised"}
                </span>
              </div>

              {data.medications.length > 0 && (
                <table className="w-full text-left border-collapse text-[10px] mb-2 bg-white border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 font-semibold text-slate-700">
                      <th className="py-1 px-2">Medication</th>
                      <th className="py-1 px-2 w-20">Strength</th>
                      <th className="py-1 px-2 w-24">Frequency</th>
                      <th className="py-1 px-2 w-20">Duration</th>
                      <th className="py-1 px-2">Instructions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.medications.map((m) => (
                      <tr key={m.id} className="border-b border-slate-200">
                        <td className="py-1 px-2 font-semibold text-slate-900">
                          {m.drugName}
                        </td>
                        <td className="py-1 px-2 font-mono-tabular">{m.dosage || "—"}</td>
                        <td className="py-1 px-2 font-mono-tabular">
                          {m.frequency || "—"}
                        </td>
                        <td className="py-1 px-2 font-mono-tabular">
                          {m.duration || "—"}
                        </td>
                        <td className="py-1 px-2">{m.instructions || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="whitespace-pre-line text-slate-900">
                {f.prescriptionAdvice ||
                  "Maintain oral hygiene; follow post-operative instructions as explained."}
              </div>
            </div>

            {/* Consent & Signatures Footer */}
            <div className="pt-2 border-t border-slate-300 flex items-end justify-between text-[10px] text-slate-600">
              <div className="max-w-md">
                <div>
                  <span className="font-semibold">Informed Consent:</span>{" "}
                  {data.consent
                    ? "Obtained — Diagnosis, treatment options, risks & estimated cost explained to patient."
                    : "Recorded chairside."}
                </div>
                <div className="mt-5">
                  Patient / Guardian Signature: ___________________________
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-500">
                  {data.verifiedByDoctor ? "Clinically Verified" : "Draft Copy"}
                </div>
                <div className="font-bold text-slate-900 mt-4">{f.doctorName}</div>
                <div>Signature &amp; Clinic Stamp</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
