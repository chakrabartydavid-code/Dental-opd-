import React, { useMemo, useState } from "react";
import { Printer, Search, Trash2, X } from "lucide-react";
import { SavedPatientRecord } from "../types/dental";

interface PatientHistoryDrawerProps {
  isOpen: boolean;
  records: SavedPatientRecord[];
  activeRecordId: string | null;
  onClose: () => void;
  onLoadRecord: (record: SavedPatientRecord) => void;
  onPrintRecord: (record: SavedPatientRecord) => void;
  onDeleteRecord: (id: string) => void;
}

export const PatientHistoryDrawer: React.FC<PatientHistoryDrawerProps> = ({
  isOpen,
  records,
  activeRecordId,
  onClose,
  onLoadRecord,
  onPrintRecord,
  onDeleteRecord,
}) => {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "pending">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter === "verified" && !rec.data.verifiedByDoctor) return false;
      if (statusFilter === "pending" && rec.data.verifiedByDoctor) return false;
      if (!q) return true;
      const f = rec.data.fields;
      const haystack = [
        f.patientName,
        f.opdNo,
        f.phone,
        f.definitiveDiagnosis,
        f.chiefComplaint,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [records, query, statusFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex justify-end no-print">
      <div className="bg-white w-full max-w-xl h-full border-l border-slate-200 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Patient Case History Records
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {records.length} saved {records.length === 1 ? "record" : "records"} stored locally
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close patient records"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by patient name, OPD no., phone, or diagnosis..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: "all", label: "All Records" },
                { id: "verified", label: "Verified" },
                { id: "pending", label: "Pending Review" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Records List */}
        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">
                {records.length === 0
                  ? "No patient case histories saved yet"
                  : "No matching patient records"}
              </p>
              <p className="text-xs text-slate-500">
                {records.length === 0
                  ? "Scan a handwritten prescription or complete the IDA form, verify all details, and save to build your clinic archive."
                  : "Try clearing your search query or switching the verification filter."}
              </p>
            </div>
          ) : (
            filtered.map((rec) => {
              const f = rec.data.fields;
              const isCurrent = rec.id === activeRecordId;
              const toothCount = rec.data.toothEntries.length;
              const rxCount = rec.data.medications.length;

              return (
                <div
                  key={rec.id}
                  className={`border rounded-xl p-4 transition-colors ${
                    isCurrent
                      ? "border-teal-600 bg-teal-50/30"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadRecord(rec);
                        onClose();
                      }}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {f.patientName || "Unnamed Patient"}
                        </span>
                        {f.opdNo && (
                          <span className="text-xs font-mono-tabular text-slate-600">
                            · {f.opdNo}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {f.visitDate || rec.savedAtShort} · {toothCount}{" "}
                        {toothCount === 1 ? "tooth" : "teeth"} · {rxCount} Rx ·{" "}
                        <span
                          className={
                            rec.data.verifiedByDoctor
                              ? "text-emerald-700 font-medium"
                              : "text-amber-700 font-medium"
                          }
                        >
                          {rec.data.verifiedByDoctor ? "Verified" : "Pending review"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 mt-1.5 line-clamp-2">
                        {f.definitiveDiagnosis ||
                          f.chiefComplaint ||
                          "No diagnosis recorded"}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPrintRecord(rec)}
                        title="Open A4 print copy"
                        className="p-2 rounded-lg text-slate-600 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        title="Delete record"
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
