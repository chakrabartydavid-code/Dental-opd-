import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  DentitionMode,
  DIAGNOSIS_SUGGESTIONS,
  ORAL_EXAM_OPTIONS,
  PERMANENT_LOWER,
  PERMANENT_UPPER,
  PRIMARY_LOWER,
  PRIMARY_UPPER,
  PROV_DIAGNOSIS_SUGGESTIONS,
  SURFACE_COLORS,
  SurfaceCondition,
  SurfaceKey,
  TOOTH_INVESTIGATION_OPTIONS,
  ToothChartState,
  ToothEntry,
  ToothOverlay,
  ToothState,
  TREATMENT_OPTIONS,
} from "../types/dental";

interface OdontogramProps {
  dentitionMode: DentitionMode;
  toothChartState: ToothChartState;
  toothEntries: ToothEntry[];
  onDentitionChange: (mode: DentitionMode) => void;
  onToothChartChange: (next: ToothChartState) => void;
  onToothEntriesChange: (next: ToothEntry[]) => void;
  onNotify: (message: string, type?: "success" | "error" | "info") => void;
}

const DEFAULT_TOOTH_STATE: ToothState = {
  surfaces: { M: "clear", D: "clear", B: "clear", L: "clear", O: "clear" },
  overlay: "normal",
};

function getToothState(chart: ToothChartState, fdi: string | number): ToothState {
  const existing = chart[String(fdi)];
  if (!existing) {
    return {
      surfaces: { ...DEFAULT_TOOTH_STATE.surfaces },
      overlay: "normal",
    };
  }
  return {
    surfaces: { ...DEFAULT_TOOTH_STATE.surfaces, ...existing.surfaces },
    overlay: existing.overlay || "normal",
  };
}

function getToothType(fdi: number): "molar" | "premolar" | "canine" | "incisor" {
  const unit = fdi % 10;
  const isPrimary = fdi >= 51;
  if (isPrimary) {
    if (unit >= 4) return "molar";
    if (unit === 3) return "canine";
    return "incisor";
  }
  if (unit >= 6) return "molar";
  if (unit >= 4) return "premolar";
  if (unit === 3) return "canine";
  return "incisor";
}

const AnatomicalToothSVG: React.FC<{
  fdi: number;
  isUpper: boolean;
  overlay: ToothOverlay;
}> = ({ fdi, isUpper, overlay }) => {
  const type = getToothType(fdi);
  const isMissing = overlay === "missing";
  const isRootStump = overlay === "root_stump";
  const isImplant = overlay === "implant";
  const isCrown = overlay === "crown";
  const isRct = overlay === "rct";
  const isImpacted = overlay === "impacted";

  const rootFill = "#f59e0b";
  const crownFill = isCrown ? "#fde68a" : "#fefce8";
  const strokeCol = "#334155";

  return (
    <svg
      viewBox="0 0 40 58"
      className={`w-8 h-12 mx-auto block select-none ${isMissing ? "opacity-50" : ""}`}
    >
      {isImplant ? (
        isUpper ? (
          <>
            <rect
              x="14"
              y="6"
              width="12"
              height="24"
              rx="2"
              fill="#94a3b8"
              stroke={strokeCol}
              strokeWidth="1.4"
            />
            <line x1="14" y1="11" x2="26" y2="11" stroke={strokeCol} strokeWidth="1.2" />
            <line x1="14" y1="16" x2="26" y2="16" stroke={strokeCol} strokeWidth="1.2" />
            <line x1="14" y1="21" x2="26" y2="21" stroke={strokeCol} strokeWidth="1.2" />
            <rect
              x="9"
              y="30"
              width="22"
              height="22"
              rx="6"
              fill="#e0f2fe"
              stroke={strokeCol}
              strokeWidth="1.5"
            />
          </>
        ) : (
          <>
            <rect
              x="9"
              y="6"
              width="22"
              height="22"
              rx="6"
              fill="#e0f2fe"
              stroke={strokeCol}
              strokeWidth="1.5"
            />
            <rect
              x="14"
              y="28"
              width="12"
              height="24"
              rx="2"
              fill="#94a3b8"
              stroke={strokeCol}
              strokeWidth="1.4"
            />
            <line x1="14" y1="33" x2="26" y2="33" stroke={strokeCol} strokeWidth="1.2" />
            <line x1="14" y1="38" x2="26" y2="38" stroke={strokeCol} strokeWidth="1.2" />
            <line x1="14" y1="43" x2="26" y2="43" stroke={strokeCol} strokeWidth="1.2" />
          </>
        )
      ) : type === "molar" ? (
        isUpper ? (
          <>
            <path
              d="M10 30 L8 8 Q11 5 14 10 L17 26 L20 7 Q22 5 24 10 L26 26 L29 9 Q32 6 33 11 L30 30 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {!isRootStump && (
              <path
                d="M8 30 Q6 43 10 51 Q15 54 20 51 Q25 54 30 51 Q34 43 32 30 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            {isRct && (
              <>
                <line x1="12" y1="11" x2="15" y2="34" stroke="#9333ea" strokeWidth="2" />
                <line x1="22" y1="10" x2="21" y2="34" stroke="#9333ea" strokeWidth="2" />
                <line x1="30" y1="11" x2="26" y2="34" stroke="#9333ea" strokeWidth="2" />
              </>
            )}
          </>
        ) : (
          <>
            {!isRootStump && (
              <path
                d="M8 28 Q6 15 10 7 Q15 4 20 7 Q25 4 30 7 Q34 15 32 28 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            <path
              d="M9 28 L11 50 Q14 53 16 48 L20 33 L24 48 Q26 53 29 50 L31 28 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {isRct && (
              <>
                <line x1="14" y1="24" x2="13" y2="48" stroke="#9333ea" strokeWidth="2" />
                <line x1="26" y1="24" x2="27" y2="48" stroke="#9333ea" strokeWidth="2" />
              </>
            )}
          </>
        )
      ) : type === "premolar" ? (
        isUpper ? (
          <>
            <path
              d="M12 30 L14 8 Q17 5 19 10 L20 22 L21 10 Q23 5 26 8 L28 30 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {!isRootStump && (
              <path
                d="M11 30 Q9 43 13 51 Q20 54 27 51 Q31 43 29 30 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            {isRct && (
              <>
                <line x1="17" y1="10" x2="18" y2="35" stroke="#9333ea" strokeWidth="2" />
                <line x1="23" y1="10" x2="22" y2="35" stroke="#9333ea" strokeWidth="2" />
              </>
            )}
          </>
        ) : (
          <>
            {!isRootStump && (
              <path
                d="M11 28 Q9 15 13 7 Q20 4 27 7 Q31 15 29 28 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            <path
              d="M13 28 L17 51 Q20 54 23 51 L27 28 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {isRct && (
              <line x1="20" y1="22" x2="20" y2="50" stroke="#9333ea" strokeWidth="2.2" />
            )}
          </>
        )
      ) : type === "canine" ? (
        isUpper ? (
          <>
            <path
              d="M13 31 L18 5 Q20 3 22 5 L27 31 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {!isRootStump && (
              <path
                d="M12 31 Q11 43 20 53 Q29 43 28 31 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            {isRct && (
              <line x1="20" y1="7" x2="20" y2="38" stroke="#9333ea" strokeWidth="2.2" />
            )}
          </>
        ) : (
          <>
            {!isRootStump && (
              <path
                d="M12 27 Q11 15 20 5 Q29 15 28 27 Z"
                fill={crownFill}
                stroke={strokeCol}
                strokeWidth="1.5"
              />
            )}
            <path
              d="M13 27 L18 53 Q20 55 22 53 L27 27 Z"
              fill={rootFill}
              stroke={strokeCol}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {isRct && (
              <line x1="20" y1="20" x2="20" y2="51" stroke="#9333ea" strokeWidth="2.2" />
            )}
          </>
        )
      ) : isUpper ? (
        <>
          <path
            d="M13 30 L17 7 Q20 5 23 7 L27 30 Z"
            fill={rootFill}
            stroke={strokeCol}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {!isRootStump && (
            <path
              d="M12 30 L11 50 Q20 53 29 50 L28 30 Z"
              fill={crownFill}
              stroke={strokeCol}
              strokeWidth="1.5"
            />
          )}
          {isRct && (
            <line x1="20" y1="9" x2="20" y2="38" stroke="#9333ea" strokeWidth="2.2" />
          )}
        </>
      ) : (
        <>
          {!isRootStump && (
            <path
              d="M12 28 L12 8 Q20 5 28 8 L28 28 Z"
              fill={crownFill}
              stroke={strokeCol}
              strokeWidth="1.5"
            />
          )}
          <path
            d="M14 28 L18 51 Q20 53 22 51 L26 28 Z"
            fill={rootFill}
            stroke={strokeCol}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {isRct && (
            <line x1="20" y1="20" x2="20" y2="49" stroke="#9333ea" strokeWidth="2.2" />
          )}
        </>
      )}

      {isMissing && (
        <>
          <line
            x1="5"
            y1="5"
            x2="35"
            y2="53"
            stroke="#e11d48"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="35"
            y1="5"
            x2="5"
            y2="53"
            stroke="#e11d48"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}

      {isImpacted && (
        <>
          <rect x="4" y="21" width="32" height="14" rx="4" fill="#4f46e5" />
          <text
            x="20"
            y="31"
            textAnchor="middle"
            fontSize="8"
            fontWeight="bold"
            fill="#ffffff"
          >
            IMP
          </text>
        </>
      )}
    </svg>
  );
};

export const CompactArchSnapshotSVG: React.FC<{
  dentitionMode: DentitionMode;
  toothChartState: ToothChartState;
}> = ({ dentitionMode, toothChartState }) => {
  const upper = dentitionMode === "permanent" ? PERMANENT_UPPER : PRIMARY_UPPER;
  const lower = dentitionMode === "permanent" ? PERMANENT_LOWER : PRIMARY_LOWER;
  const count = upper.length;
  const cellW = 28;
  const totalW = count * cellW + 20;

  const renderArchRow = (list: number[], yOffset: number) =>
    list.map((fdi, idx) => {
      const x = 10 + idx * cellW;
      const st = getToothState(toothChartState, fdi);
      const hasAnySurface = Object.values(st.surfaces).some((v) => v !== "clear");
      const hasOverlay = st.overlay !== "normal";
      const isHighlighted = hasAnySurface || hasOverlay;

      let statusLabel = "";
      let statusColor = "#1e293b";
      if (st.overlay === "missing") {
        statusLabel = "MISS";
        statusColor = "#e11d48";
      } else if (st.overlay === "rct") {
        statusLabel = "RCT";
        statusColor = "#7e22ce";
      } else if (st.overlay === "crown") {
        statusLabel = "CRN";
        statusColor = "#b45309";
      } else if (st.overlay === "root_stump") {
        statusLabel = "RS";
        statusColor = "#be123c";
      } else if (st.overlay === "implant") {
        statusLabel = "IMP";
        statusColor = "#0f766e";
      } else if (st.overlay === "impacted") {
        statusLabel = "IMPC";
        statusColor = "#4338ca";
      }

      return (
        <g key={fdi}>
          <rect
            x={x + 1}
            y={yOffset}
            width="24"
            height="39"
            rx="4"
            fill={isHighlighted ? "#fffbeb" : "#f8fafc"}
            stroke={isHighlighted ? "#d97706" : "#cbd5e1"}
            strokeWidth="0.9"
          />
          <text
            x={x + 13}
            y={yOffset + 10}
            textAnchor="middle"
            fontSize="8"
            fontWeight="bold"
            fill="#1e293b"
          >
            {fdi}
          </text>
          <g transform={`translate(${x + 4}, ${yOffset + 12}) scale(0.45)`}>
            <path
              d="M 6,6 A 19,19 0 0,1 34,6 L 27,13 A 9,9 0 0,0 13,13 Z"
              fill={SURFACE_COLORS[st.surfaces.B]}
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M 34,6 A 19,19 0 0,1 34,34 L 27,27 A 9,9 0 0,0 27,13 Z"
              fill={SURFACE_COLORS[st.surfaces.D]}
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M 34,34 A 19,19 0 0,1 6,34 L 13,27 A 9,9 0 0,0 27,27 Z"
              fill={SURFACE_COLORS[st.surfaces.L]}
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M 6,34 A 19,19 0 0,1 6,6 L 13,13 A 9,9 0 0,0 13,27 Z"
              fill={SURFACE_COLORS[st.surfaces.M]}
              stroke="#475569"
              strokeWidth="1.5"
            />
            <circle
              cx="20"
              cy="20"
              r="8.5"
              fill={SURFACE_COLORS[st.surfaces.O]}
              stroke="#475569"
              strokeWidth="1.5"
            />
          </g>
          {statusLabel && (
            <text
              x={x + 13}
              y={yOffset + 35}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="bold"
              fill={statusColor}
            >
              {statusLabel}
            </text>
          )}
        </g>
      );
    });

  return (
    <svg viewBox={`0 0 ${totalW} 96`} className="w-full max-w-[680px] h-auto mx-auto block">
      {renderArchRow(upper, 4)}
      <line
        x1="10"
        y1="48"
        x2={totalW - 10}
        y2="48"
        stroke="#94a3b8"
        strokeDasharray="3,2"
        strokeWidth="0.8"
      />
      {renderArchRow(lower, 53)}
    </svg>
  );
};

export const Odontogram: React.FC<OdontogramProps> = ({
  dentitionMode,
  toothChartState,
  toothEntries,
  onDentitionChange,
  onToothChartChange,
  onToothEntriesChange,
  onNotify,
}) => {
  const [activeSurfaceTool, setActiveSurfaceTool] =
    useState<SurfaceCondition>("caries");
  const [selectedTeeth, setSelectedTeeth] = useState<string[]>([]);
  const [selectedTeethText, setSelectedTeethText] = useState<string>("");

  const [examTags, setExamTags] = useState<string[]>([]);
  const [toothInvTags, setToothInvTags] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState<string>("");
  const [provDiagnosis, setProvDiagnosis] = useState<string>("");
  const [clinicalNotes, setClinicalNotes] = useState<string>("");
  const [treatmentPlanned, setTreatmentPlanned] = useState<string>("");
  const [treatmentNotes, setTreatmentNotes] = useState<string>("");

  const upperList = dentitionMode === "permanent" ? PERMANENT_UPPER : PRIMARY_UPPER;
  const lowerList = dentitionMode === "permanent" ? PERMANENT_LOWER : PRIMARY_LOWER;

  const toggleTooth = (fdiStr: string) => {
    const next = selectedTeeth.includes(fdiStr)
      ? selectedTeeth.filter((t) => t !== fdiStr)
      : [...selectedTeeth, fdiStr];
    setSelectedTeeth(next);
    setSelectedTeethText(next.join(", "));
  };

  const handleManualTeethInput = (value: string) => {
    setSelectedTeethText(value);
    const items = value
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setSelectedTeeth(Array.from(new Set(items)));
  };

  const handleSurfaceClick = (fdi: number, surface: SurfaceKey) => {
    const fdiStr = String(fdi);
    const current = getToothState(toothChartState, fdiStr);
    const nextCond: SurfaceCondition =
      current.surfaces[surface] === activeSurfaceTool ? "clear" : activeSurfaceTool;

    onToothChartChange({
      ...toothChartState,
      [fdiStr]: {
        ...current,
        surfaces: {
          ...current.surfaces,
          [surface]: nextCond,
        },
      },
    });

    if (!selectedTeeth.includes(fdiStr)) {
      const nextSel = [...selectedTeeth, fdiStr];
      setSelectedTeeth(nextSel);
      setSelectedTeethText(nextSel.join(", "));
    }
  };

  const applyOverlay = (overlay: ToothOverlay) => {
    const teethList = selectedTeethText.trim()
      ? selectedTeethText
          .split(/[\s,]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      : selectedTeeth;

    if (teethList.length === 0) {
      onNotify("Select one or more teeth on the odontogram before applying a status.", "error");
      return;
    }

    const updated = { ...toothChartState };
    teethList.forEach((fdi) => {
      const current = getToothState(updated, fdi);
      updated[fdi] = { ...current, overlay };
    });
    onToothChartChange(updated);
    onNotify(
      `Applied ${overlay.replace("_", " ")} status to tooth ${teethList.join(", ")}.`,
      "info"
    );
  };

  const describeTeethSurfaces = (teethArr: string[], chart: ToothChartState): string => {
    const parts: string[] = [];
    teethArr.forEach((fdi) => {
      const st = chart[fdi];
      if (!st) return;
      const activeSurfs = (Object.entries(st.surfaces || {}) as [SurfaceKey, SurfaceCondition][])
        .filter(([, cond]) => cond && cond !== "clear")
        .map(([surf, cond]) => `${surf}:${cond}`);
      const statusPart =
        st.overlay && st.overlay !== "normal" ? `[${st.overlay.replace("_", " ")}]` : "";
      if (activeSurfs.length > 0 || statusPart) {
        parts.push(
          `#${fdi} ${statusPart} ${activeSurfs.length ? `(${activeSurfs.join(", ")})` : ""}`.trim()
        );
      }
    });
    return parts.join("; ");
  };

  const handleAddToothEntry = () => {
    const raw = selectedTeethText.trim();
    if (!raw) {
      onNotify("Select or enter at least one FDI tooth number (e.g., 36 or 17, 18).", "error");
      return;
    }

    const teethArr = raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedChart = { ...toothChartState };
    teethArr.forEach((fdi) => {
      const st = getToothState(updatedChart, fdi);
      if (examTags.includes("Tooth Missing")) st.overlay = "missing";
      if (examTags.includes("Root Stump")) st.overlay = "root_stump";
      if (examTags.includes("Impacted / Partially Erupted")) st.overlay = "impacted";
      if (treatmentPlanned.includes("Root Canal")) st.overlay = "rct";
      if (treatmentPlanned.includes("Crown")) st.overlay = "crown";
      if (treatmentPlanned.includes("Implant")) st.overlay = "implant";
      updatedChart[fdi] = st;
    });

    const entry: ToothEntry = {
      id: `te_${Date.now()}`,
      teeth: teethArr.join(", "),
      exams: [...examTags],
      surfaceSummary: describeTeethSurfaces(teethArr, updatedChart),
      investigations: [...toothInvTags],
      diagnosis: diagnosis.trim(),
      provDiagnosis: provDiagnosis.trim(),
      notes: clinicalNotes.trim(),
      treatment: treatmentPlanned.trim(),
      treatmentNotes: treatmentNotes.trim(),
    };

    onToothChartChange(updatedChart);
    onToothEntriesChange([...toothEntries, entry]);

    // Clear tooth entry builder for next tooth
    setSelectedTeeth([]);
    setSelectedTeethText("");
    setExamTags([]);
    setToothInvTags([]);
    setDiagnosis("");
    setProvDiagnosis("");
    setClinicalNotes("");
    setTreatmentPlanned("");
    setTreatmentNotes("");
    onNotify(`Recorded examination entry for tooth ${entry.teeth}.`, "success");
  };

  const renderArchRow = (list: number[], isUpper: boolean) => (
    <div className="flex flex-row flex-nowrap items-stretch justify-between gap-1.5 w-full">
      {list.map((fdi) => {
        const fdiStr = String(fdi);
        const st = getToothState(toothChartState, fdiStr);
        const isSelected = selectedTeeth.includes(fdiStr);
        const hasClinicalMark =
          st.overlay !== "normal" ||
          Object.values(st.surfaces).some((s) => s !== "clear");

        return (
          <div
            key={fdi}
            className={`flex-1 min-w-[52px] flex flex-col items-center p-1 rounded-lg border transition-colors ${
              isSelected
                ? "bg-amber-50 border-amber-500"
                : hasClinicalMark
                ? "bg-slate-50 border-slate-300"
                : "bg-white border-transparent hover:border-slate-200 hover:bg-slate-50"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleTooth(fdiStr)}
              className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[11px] font-semibold font-mono-tabular mb-1 cursor-pointer whitespace-nowrap ${
                isSelected
                  ? "bg-amber-700 text-white"
                  : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
            >
              {fdi}
            </button>

            {/* 5-Surface Occlusal/Incisal Ring */}
            <div className="my-0.5">
              <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto block">
                <path
                  onClick={() => handleSurfaceClick(fdi, "B")}
                  className="surface-seg"
                  d="M 6,6 A 19,19 0 0,1 34,6 L 27,13 A 9,9 0 0,0 13,13 Z"
                  fill={SURFACE_COLORS[st.surfaces.B]}
                  stroke="#64748b"
                  strokeWidth="1.2"
                >
                  <title>Tooth {fdi} Buccal / Labial</title>
                </path>
                <path
                  onClick={() => handleSurfaceClick(fdi, "D")}
                  className="surface-seg"
                  d="M 34,6 A 19,19 0 0,1 34,34 L 27,27 A 9,9 0 0,0 27,13 Z"
                  fill={SURFACE_COLORS[st.surfaces.D]}
                  stroke="#64748b"
                  strokeWidth="1.2"
                >
                  <title>Tooth {fdi} Distal</title>
                </path>
                <path
                  onClick={() => handleSurfaceClick(fdi, "L")}
                  className="surface-seg"
                  d="M 34,34 A 19,19 0 0,1 6,34 L 13,27 A 9,9 0 0,0 27,27 Z"
                  fill={SURFACE_COLORS[st.surfaces.L]}
                  stroke="#64748b"
                  strokeWidth="1.2"
                >
                  <title>Tooth {fdi} Lingual / Palatal</title>
                </path>
                <path
                  onClick={() => handleSurfaceClick(fdi, "M")}
                  className="surface-seg"
                  d="M 6,34 A 19,19 0 0,1 6,6 L 13,13 A 9,9 0 0,0 13,27 Z"
                  fill={SURFACE_COLORS[st.surfaces.M]}
                  stroke="#64748b"
                  strokeWidth="1.2"
                >
                  <title>Tooth {fdi} Mesial</title>
                </path>
                <circle
                  onClick={() => handleSurfaceClick(fdi, "O")}
                  className="surface-seg"
                  cx="20"
                  cy="20"
                  r="8.5"
                  fill={SURFACE_COLORS[st.surfaces.O]}
                  stroke="#64748b"
                  strokeWidth="1.2"
                >
                  <title>Tooth {fdi} Occlusal / Incisal</title>
                </circle>
              </svg>
            </div>

            <button
              type="button"
              title={`Select Tooth ${fdi}`}
              onClick={() => toggleTooth(fdiStr)}
              className="cursor-pointer focus:outline-none"
            >
              <AnatomicalToothSVG fdi={fdi} isUpper={isUpper} overlay={st.overlay} />
            </button>
          </div>
        );
      })}
    </div>
  );

  const surfaceTools: { id: SurfaceCondition; label: string; swatch: string }[] = [
    { id: "caries", label: "Caries", swatch: "#e11d48" },
    { id: "restoration", label: "Restoration", swatch: "#0284c7" },
    { id: "fracture", label: "Fracture / Wear", swatch: "#d97706" },
    { id: "sealant", label: "Sealant", swatch: "#059669" },
    { id: "clear", label: "Eraser", swatch: "#ffffff" },
  ];

  const overlayTools: { id: ToothOverlay; label: string }[] = [
    { id: "missing", label: "Missing (X)" },
    { id: "rct", label: "RCT" },
    { id: "crown", label: "Crown" },
    { id: "root_stump", label: "Root Stump" },
    { id: "implant", label: "Implant" },
    { id: "impacted", label: "Impacted" },
    { id: "normal", label: "Reset Status" },
  ];

  return (
    <section
      id="sec-odontogram"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            06. Interactive FDI Odontogram &amp; Tooth Examination
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select teeth to record findings, or click any 5-surface ring (M, D, B, L, O) to paint caries, restorations, or wear.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => onDentitionChange("permanent")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                dentitionMode === "permanent"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Permanent (32)
            </button>
            <button
              type="button"
              onClick={() => onDentitionChange("primary")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                dentitionMode === "primary"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Primary (20)
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedTeeth([]);
              setSelectedTeethText("");
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear Selection
          </button>
        </div>
      </div>

      {/* Brush & Overlay Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-700 mr-1">Surface Brush:</span>
          {surfaceTools.map((tool) => {
            const active = activeSurfaceTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveSurfaceTool(tool.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-slate-400"
                  style={{ backgroundColor: tool.swatch }}
                />
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-700 mr-1">Whole Tooth:</span>
          {overlayTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => applyOverlay(tool.id)}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tool.label}
            </button>
          ))}
        </div>
      </div>

      {/* Arch Visual Chart */}
      <div className="overflow-x-auto thin-scroll border border-slate-200 rounded-lg bg-slate-50/40 p-4">
        <div className="min-w-[920px] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 px-1">
            <span>Upper Right (Q1)</span>
            <span>Maxillary Arch ({dentitionMode === "permanent" ? "18–28" : "55–65"})</span>
            <span>Upper Left (Q2)</span>
          </div>

          {renderArchRow(upperList, true)}

          <div className="relative flex items-center justify-center py-1">
            <div className="w-full border-t border-dashed border-slate-300" />
            <span className="absolute bg-white px-3 text-[11px] font-medium text-slate-500">
              Right · Occlusal Midline · Left
            </span>
          </div>

          {renderArchRow(lowerList, false)}

          <div className="flex items-center justify-between text-xs font-medium text-slate-500 px-1">
            <span>Lower Right (Q4)</span>
            <span>Mandibular Arch ({dentitionMode === "permanent" ? "48–38" : "85–75"})</span>
            <span>Lower Left (Q3)</span>
          </div>
        </div>
      </div>

      {/* Tooth Clinical Entry Builder */}
      <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Tooth Examination &amp; Clinical Entry
          </h3>
          <span className="text-xs text-slate-500">
            Select tooth numbers above, add findings/diagnosis/treatment, and save row
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="selectedTeethInput" className="block text-xs font-medium text-slate-700 mb-1">
              Tooth (FDI)
            </label>
            <input
              id="selectedTeethInput"
              type="text"
              value={selectedTeethText}
              onChange={(e) => handleManualTeethInput(e.target.value)}
              placeholder="Click teeth above (e.g., 17, 18 or 36)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label htmlFor="examTagSelect" className="block text-xs font-medium text-slate-700 mb-1">
              Oral Examinations
            </label>
            <select
              id="examTagSelect"
              value=""
              onChange={(e) => {
                const val = e.target.value;
                if (val && !examTags.includes(val)) {
                  setExamTags([...examTags, val]);
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">+ Add examination finding...</option>
              {ORAL_EXAM_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {examTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {examTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setExamTags(examTags.filter((t) => t !== tag))}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-xs font-medium text-amber-900 cursor-pointer"
                  >
                    <span>{tag}</span>
                    <span aria-hidden="true">&times;</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="toothInvSelect" className="block text-xs font-medium text-slate-700 mb-1">
              Tooth-Specific Investigations
            </label>
            <select
              id="toothInvSelect"
              value=""
              onChange={(e) => {
                const val = e.target.value;
                if (val && !toothInvTags.includes(val)) {
                  setToothInvTags([...toothInvTags, val]);
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">+ Add investigation...</option>
              {TOOTH_INVESTIGATION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {toothInvTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {toothInvTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setToothInvTags(toothInvTags.filter((t) => t !== tag))
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 border border-sky-300 text-xs font-medium text-sky-900 cursor-pointer"
                  >
                    <span>{tag}</span>
                    <span aria-hidden="true">&times;</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="toothDiagnosisInput" className="block text-xs font-medium text-slate-700 mb-1">
              Diagnosis
            </label>
            <input
              id="toothDiagnosisInput"
              type="text"
              list="diagnosisSuggestions"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Irreversible Pulpitis"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <datalist id="diagnosisSuggestions">
              {DIAGNOSIS_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="toothProvDiagnosisInput" className="block text-xs font-medium text-slate-700 mb-1">
              Provisional Diagnosis
            </label>
            <input
              id="toothProvDiagnosisInput"
              type="text"
              list="provDiagnosisSuggestions"
              value={provDiagnosis}
              onChange={(e) => setProvDiagnosis(e.target.value)}
              placeholder="e.g., Acute Pulpitis"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <datalist id="provDiagnosisSuggestions">
              {PROV_DIAGNOSIS_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="toothEntryNotes" className="block text-xs font-medium text-slate-700 mb-1">
              Clinical Notes
            </label>
            <input
              id="toothEntryNotes"
              type="text"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Tooth-specific clinical findings..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label htmlFor="toothTreatmentSelect" className="block text-xs font-medium text-slate-700 mb-1">
              Treatment Planned
            </label>
            <select
              id="toothTreatmentSelect"
              value={treatmentPlanned}
              onChange={(e) => setTreatmentPlanned(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Select treatment...</option>
              {TREATMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label htmlFor="toothTreatmentNotes" className="block text-xs font-medium text-slate-700 mb-1">
              Treatment Notes
            </label>
            <input
              id="toothTreatmentNotes"
              type="text"
              value={treatmentNotes}
              onChange={(e) => setTreatmentNotes(e.target.value)}
              placeholder="e.g., Single-sitting RCT / Zirconia crown..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={handleAddToothEntry}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save Tooth Entry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recorded Tooth Examination Summary Table */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
          <span className="text-xs font-semibold text-slate-800">
            Recorded Tooth Examination Summary
          </span>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {toothEntries.length} {toothEntries.length === 1 ? "entry" : "entries"}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Tooth</th>
                <th className="py-2.5 px-3">Oral Exam &amp; Surfaces</th>
                <th className="py-2.5 px-3">Investigations</th>
                <th className="py-2.5 px-3">Diagnosis / Prov. Dx</th>
                <th className="py-2.5 px-3">Treatment &amp; Notes</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {toothEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-xs text-slate-400">
                    No individual tooth entries added yet. Select tooth numbers above or scan a prescription to populate.
                  </td>
                </tr>
              ) : (
                toothEntries.map((entry) => {
                  const examText =
                    [entry.exams.join(", "), entry.surfaceSummary]
                      .filter(Boolean)
                      .join(" · ") || "—";
                  const dxText =
                    [
                      entry.diagnosis,
                      entry.provDiagnosis ? `(Prov: ${entry.provDiagnosis})` : "",
                    ]
                      .filter(Boolean)
                      .join(" ") || "—";
                  const txText =
                    [entry.treatment, entry.treatmentNotes].filter(Boolean).join(" — ") ||
                    "—";

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 font-semibold font-mono-tabular text-slate-900 whitespace-nowrap">
                        #{entry.teeth}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{examText}</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {entry.investigations.join(", ") || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 font-medium">{dxText}</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div>{txText}</div>
                        {entry.notes && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            Note: {entry.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onToothEntriesChange(
                              toothEntries.filter((item) => item.id !== entry.id)
                            )
                          }
                          aria-label={`Remove tooth ${entry.teeth}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
