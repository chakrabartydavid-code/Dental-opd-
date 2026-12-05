import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  X,
} from "lucide-react";
import { UncertainFieldNote } from "../types/dental";

interface OcrVerificationBarProps {
  scannedImageUrl: string;
  rawTranscription: string;
  uncertainFields: UncertainFieldNote[];
  verifiedByDoctor: boolean;
  verifiedAt?: string;
  onConfirmVerified: () => void;
  onDismissReference: () => void;
}

export const OcrVerificationBar: React.FC<OcrVerificationBarProps> = ({
  scannedImageUrl,
  rawTranscription,
  uncertainFields,
  verifiedByDoctor,
  verifiedAt,
  onConfirmVerified,
  onDismissReference,
}) => {
  const [expanded, setExpanded] = useState(true);

  if (!scannedImageUrl && !rawTranscription) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
      <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {verifiedByDoctor ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <div className="text-sm font-semibold text-slate-900">
            {verifiedByDoctor
              ? "Doctor Verification Confirmed"
              : "OCR Auto-Fill Pending Doctor Verification"}
          </div>
          <span className="text-xs text-slate-500">
            {verifiedByDoctor && verifiedAt
              ? `Verified at ${new Date(verifiedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : `${uncertainFields.length} flagged note(s) · Compare handwritten slip below`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!verifiedByDoctor && (
            <button
              type="button"
              onClick={onConfirmVerified}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Everything Verified</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{expanded ? "Hide Slip" : "Show Slip"}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onDismissReference}
            aria-label="Close OCR reference panel"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {scannedImageUrl && (
            <div className="lg:col-span-5">
              <div className="text-xs font-medium text-slate-600 mb-1.5">
                Original Scanned Prescription Photo
              </div>
              <div className="border border-slate-200 rounded-lg bg-slate-50 p-2">
                <img
                  src={scannedImageUrl}
                  alt="Scanned handwritten prescription reference"
                  className="w-full max-h-64 object-contain mx-auto"
                />
              </div>
            </div>
          )}

          <div className={scannedImageUrl ? "lg:col-span-7 space-y-3" : "lg:col-span-12 space-y-3"}>
            {rawTranscription && (
              <div>
                <div className="text-xs font-medium text-slate-600 mb-1.5">
                  Captured Handwriting Transcription
                </div>
                <div className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto thin-scroll whitespace-pre-line font-mono-tabular">
                  {rawTranscription}
                </div>
              </div>
            )}

            {uncertainFields.length > 0 && (
              <div className="border border-amber-200 bg-amber-50/70 rounded-lg p-3">
                <div className="text-xs font-semibold text-amber-900 mb-1">
                  Items Flagged for Manual Check
                </div>
                <ul className="space-y-1 text-xs text-amber-800">
                  {uncertainFields.map((item, idx) => (
                    <li key={idx}>
                      <span className="font-semibold">{item.field}:</span> {item.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
