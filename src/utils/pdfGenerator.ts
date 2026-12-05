import { jsPDF } from "jspdf";
import {
  CaseHistoryData,
  PERMANENT_LOWER,
  PERMANENT_UPPER,
  PRIMARY_LOWER,
  PRIMARY_UPPER,
  SurfaceCondition,
} from "../types/dental";

const HEX_COLORS: Record<SurfaceCondition, [number, number, number]> = {
  clear: [255, 255, 255],
  caries: [225, 29, 72],
  restoration: [2, 132, 199],
  fracture: [217, 119, 6],
  sealant: [5, 150, 105],
};

function sanitizeFilenamePart(raw: string): string {
  return (raw || "Patient").replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "Patient";
}

export function generatePatientCasePdf(data: CaseHistoryData): string {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageW = 210;
  const pageH = 297;
  const margin = 12;
  const contentW = pageW - margin * 2;
  let y = 13;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 14) {
      doc.addPage();
      y = 14;
    }
  };

  const f = data.fields;
  const cb = data.checkboxes;

  // --- 1. Clinic Letterhead ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 118, 110);
  doc.text(f.clinicName || "Dental Clinic & OPD", margin, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(f.doctorName || "", pageW - margin, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(f.clinicContact || "", margin, y);
  doc.text(`Reg. No.: ${f.regNo || "—"}`, pageW - margin, y, { align: "right" });

  y += 4.2;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 118, 110);
  doc.text(
    `OPD No: ${f.opdNo || "—"}  |  Date: ${f.visitDate || "—"}`,
    pageW - margin,
    y,
    { align: "right" }
  );

  y += 2.5;
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageW - margin, y);
  y += 4;

  // --- 2. Patient Demographics Box ---
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, y, contentW, 14, 1.5, 1.5, "FD");

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const col2X = margin + 72;
  const col3X = margin + 124;

  doc.setFont("helvetica", "bold");
  doc.text("Patient:", margin + 3, y + 5.2);
  doc.setFont("helvetica", "normal");
  doc.text(f.patientName || "—", margin + 17, y + 5.2);

  doc.setFont("helvetica", "bold");
  doc.text("Age / Sex:", col2X, y + 5.2);
  doc.setFont("helvetica", "normal");
  doc.text(`${f.age || "—"} Yrs / ${f.sex || "—"}`, col2X + 17, y + 5.2);

  doc.setFont("helvetica", "bold");
  doc.text("Contact:", col3X, y + 5.2);
  doc.setFont("helvetica", "normal");
  doc.text(f.phone || "—", col3X + 15, y + 5.2);

  doc.setFont("helvetica", "bold");
  doc.text("Address:", margin + 3, y + 10.5);
  doc.setFont("helvetica", "normal");
  doc.text((f.address || "—").slice(0, 62), margin + 18, y + 10.5);

  doc.setFont("helvetica", "bold");
  doc.text("Occupation:", col3X, y + 10.5);
  doc.setFont("helvetica", "normal");
  doc.text((f.occupation || "—").slice(0, 28), col3X + 20, y + 10.5);

  y += 18;

  const drawTextBox = (title: string, lines: string[]) => {
    const cleanLines: string[] = [];
    lines.forEach((ln) => {
      const wrapped = doc.splitTextToSize(ln, contentW - 6);
      cleanLines.push(...wrapped);
    });
    const boxH = Math.max(11, 6.5 + cleanLines.length * 3.8);
    ensureSpace(boxH + 3);

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentW, boxH, 1.2, 1.2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 118, 110);
    doc.text(title, margin + 3, y + 4.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(cleanLines, margin + 3, y + 8.5);

    y += boxH + 3;
  };

  // --- 3. Chief Complaint & HOPI ---
  const hopiLine = [
    f.hopiOnset,
    f.hopiAggravating ? `Aggravated by: ${f.hopiAggravating}` : "",
    f.hopiRelieving ? `Relieved by: ${f.hopiRelieving}` : "",
    f.hopiDetails,
  ]
    .filter(Boolean)
    .join(" · ");

  drawTextBox("CHIEF COMPLAINT & HISTORY OF PRESENT ILLNESS", [
    `C/O: ${f.chiefComplaint || "—"}`,
    `HOPI: ${hopiLine || "—"}`,
  ]);

  // --- 4. Medical, Habits & Clinical Exam ---
  const medList = cb.medicalChecks.join(", ") || "None reported";
  const allergyText = f.allergiesAndMedicalNotes || "NKDA";
  const dentalHabitText =
    [...cb.pastDentalChecks, ...cb.habitChecks].join(", ") || "None reported";
  const extraOralText =
    [...cb.extraOralChecks, f.vitalsNotes, f.extraOralNotes].filter(Boolean).join("; ") ||
    "Within normal limits";
  const softTissueText =
    [...cb.softTissueChecks, f.softTissueNotes, f.occlusionNotes]
      .filter(Boolean)
      .join("; ") || "Normal";

  drawTextBox("MEDICAL HISTORY, ALLERGIES & CLINICAL EXAMINATION", [
    `Systemic: ${medList} | Medications: ${f.currentMedications || "None"} | Allergies: ${allergyText}`,
    `Dental & Habits: ${dentalHabitText}`,
    `Extra-Oral: ${extraOralText}`,
    `Intra-Oral Soft/Perio: ${softTissueText}`,
  ]);

  // --- 5. Visual FDI Odontogram Snapshot ---
  ensureSpace(34);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, contentW, 31, 1.2, 1.2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 118, 110);
  doc.text("DENTAL CHART (FDI ODONTOGRAM)", margin + 3, y + 4.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Red: Caries · Blue: Restoration · Amber: Fracture · Green: Sealant",
    pageW - margin - 3,
    y + 4.2,
    { align: "right" }
  );

  const upper = data.dentitionMode === "permanent" ? PERMANENT_UPPER : PRIMARY_UPPER;
  const lower = data.dentitionMode === "permanent" ? PERMANENT_LOWER : PRIMARY_LOWER;
  const cellW = (contentW - 6) / upper.length;

  const drawArchRow = (list: number[], rowY: number) => {
    list.forEach((fdi, idx) => {
      const x = margin + 3 + idx * cellW;
      const st = data.toothChartState[String(fdi)];
      const hasMark =
        st &&
        (st.overlay !== "normal" ||
          Object.values(st.surfaces || {}).some((s) => s !== "clear"));

      doc.setDrawColor(hasMark ? 217 : 203, hasMark ? 119 : 213, hasMark ? 6 : 225);
      doc.setFillColor(hasMark ? 255 : 248, hasMark ? 251 : 250, hasMark ? 235 : 252);
      doc.roundedRect(x + 0.4, rowY, cellW - 0.8, 10.5, 0.8, 0.8, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(30, 41, 59);
      doc.text(String(fdi), x + cellW / 2, rowY + 3, { align: "center" });

      // Mini 5-surface indicator grid
      const cx = x + cellW / 2;
      const cy = rowY + 6.4;
      const drawDot = (dx: number, dy: number, cond: SurfaceCondition = "clear") => {
        const [r, g, b] = HEX_COLORS[cond] || HEX_COLORS.clear;
        doc.setFillColor(r, g, b);
        doc.setDrawColor(100, 116, 139);
        doc.setLineWidth(0.15);
        doc.rect(cx + dx - 0.8, cy + dy - 0.8, 1.6, 1.6, "FD");
      };
      drawDot(0, -1.6, st?.surfaces?.B);
      drawDot(0, 1.6, st?.surfaces?.L);
      drawDot(-1.6, 0, st?.surfaces?.M);
      drawDot(1.6, 0, st?.surfaces?.D);
      drawDot(0, 0, st?.surfaces?.O);

      if (st?.overlay && st.overlay !== "normal") {
        const map: Record<string, string> = {
          missing: "MISS",
          rct: "RCT",
          crown: "CRN",
          root_stump: "RS",
          implant: "IMP",
          impacted: "IMPC",
        };
        doc.setFontSize(5.2);
        doc.setTextColor(180, 83, 9);
        doc.text(map[st.overlay] || "", cx, rowY + 9.8, { align: "center" });
      }
    });
  };

  drawArchRow(upper, y + 6);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.2);
  doc.line(margin + 3, y + 17.5, pageW - margin - 3, y + 17.5);
  drawArchRow(lower, y + 18.8);

  y += 34;

  // --- 6. Tooth Entries Table ---
  if (data.toothEntries.length > 0) {
    ensureSpace(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 118, 110);
    doc.text("TOOTH-WISE FINDINGS, DIAGNOSIS & TREATMENT", margin, y + 3);
    y += 4.5;

    // Table header
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentW, 6, "FD");
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text("Tooth", margin + 2, y + 4.1);
    doc.text("Findings & Surfaces", margin + 18, y + 4.1);
    doc.text("Diagnosis", margin + 84, y + 4.1);
    doc.text("Planned Treatment", margin + 132, y + 4.1);
    y += 6;

    data.toothEntries.forEach((t) => {
      const fCol = doc.splitTextToSize(
        [t.exams.join(", "), t.surfaceSummary].filter(Boolean).join(" · ") || "—",
        63
      );
      const dCol = doc.splitTextToSize(
        [t.diagnosis, t.provDiagnosis ? `(Prov: ${t.provDiagnosis})` : ""]
          .filter(Boolean)
          .join(" ") || "—",
        45
      );
      const tCol = doc.splitTextToSize(
        [t.treatment, t.treatmentNotes].filter(Boolean).join(" — ") || "—",
        contentW - 134
      );
      const rowLines = Math.max(fCol.length, dCol.length, tCol.length, 1);
      const rowH = rowLines * 3.8 + 3;
      ensureSpace(rowH);

      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(255, 255, 255);
      doc.rect(margin, y, contentW, rowH, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(`#${t.teeth}`, margin + 2, y + 4);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(fCol, margin + 18, y + 4);
      doc.text(dCol, margin + 84, y + 4);
      doc.text(tCol, margin + 132, y + 4);

      y += rowH;
    });
    y += 3.5;
  }

  // --- 7. Investigations, Definitive Diagnosis & Treatment Plan ---
  const invText =
    [...cb.investigationChecks, f.radiologyFindings, f.labFindings]
      .filter(Boolean)
      .join("; ") || "None";

  drawTextBox("INVESTIGATIONS, DIAGNOSIS & TREATMENT PLAN", [
    `Investigations: ${invText}`,
    `Differential Dx: ${f.differentialDiagnosis || "—"} | Definitive Diagnosis: ${f.definitiveDiagnosis || "—"}`,
    `Phased Treatment Plan: ${f.treatmentPlan || "—"}`,
  ]);

  // --- 8. Prescription (Rx) & Instructions ---
  ensureSpace(24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  doc.text("Rx / PRESCRIPTION & HOME CARE INSTRUCTIONS", margin, y + 3);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Next Follow-Up: ${f.followUpDate || "As advised"}`,
    pageW - margin,
    y + 3,
    { align: "right" }
  );
  y += 5;

  if (data.medications.length > 0) {
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.rect(margin, y, contentW, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(17, 94, 89);
    doc.text("Medication", margin + 2, y + 4.1);
    doc.text("Strength", margin + 68, y + 4.1);
    doc.text("Frequency", margin + 92, y + 4.1);
    doc.text("Duration", margin + 122, y + 4.1);
    doc.text("Instructions", margin + 146, y + 4.1);
    y += 6;

    data.medications.forEach((m) => {
      const mCol = doc.splitTextToSize(m.drugName || "—", 63);
      const iCol = doc.splitTextToSize(m.instructions || "—", contentW - 148);
      const rowLines = Math.max(mCol.length, iCol.length, 1);
      const rowH = rowLines * 3.8 + 3;
      ensureSpace(rowH);

      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(255, 255, 255);
      doc.rect(margin, y, contentW, rowH, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(mCol, margin + 2, y + 4);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(m.dosage || "—", margin + 68, y + 4);
      doc.text(m.frequency || "—", margin + 92, y + 4);
      doc.text(m.duration || "—", margin + 122, y + 4);
      doc.text(iCol, margin + 146, y + 4);
      y += rowH;
    });
    y += 2.5;
  }

  const adviceText =
    f.prescriptionAdvice ||
    "Maintain oral hygiene; follow post-operative instructions as explained.";
  const adviceLines = doc.splitTextToSize(adviceText, contentW - 6);
  const adviceH = Math.max(9, adviceLines.length * 3.8 + 4);
  ensureSpace(adviceH + 18);
  doc.setDrawColor(153, 246, 228);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentW, adviceH, 1.2, 1.2, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  doc.text(adviceLines, margin + 3, y + 4.5);
  y += adviceH + 5;

  // --- 9. Consent & Signatures ---
  ensureSpace(16);
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageW - margin, y);
  y += 4.5;

  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Informed Consent: ${
      data.consent
        ? "Obtained — Diagnosis, treatment options, risks & estimated cost explained."
        : "Recorded chairside."
    }`,
    margin,
    y
  );
  doc.text(
    data.verifiedByDoctor ? "Clinically Verified" : "Draft Copy",
    pageW - margin,
    y,
    { align: "right" }
  );

  y += 9;
  doc.text("Patient / Guardian Signature: _______________________", margin, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(f.doctorName || "Consultant Dentist", pageW - margin, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Signature & Clinic Stamp", pageW - margin, y + 3.8, { align: "right" });

  const fileName = `Dental_OPD_Report_${sanitizeFilenamePart(f.patientName)}_${
    f.visitDate || "OPD"
  }.pdf`;
  doc.save(fileName);
  return fileName;
}
