import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MedicationItem } from "../types/dental";

interface MedicationRxSectionProps {
  medications: MedicationItem[];
  prescriptionAdvice: string;
  onMedicationsChange: (next: MedicationItem[]) => void;
  onPrescriptionAdviceChange: (val: string) => void;
}

export const MedicationRxSection: React.FC<MedicationRxSectionProps> = ({
  medications,
  prescriptionAdvice,
  onMedicationsChange,
  onPrescriptionAdviceChange,
}) => {
  const [drugName, setDrugName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [duration, setDuration] = useState("");
  const [instructions, setInstructions] = useState("");

  const handleAddMedication = () => {
    if (!drugName.trim()) return;
    const nextItem: MedicationItem = {
      id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      drugName: drugName.trim(),
      dosage: dosage.trim(),
      frequency: frequency.trim(),
      duration: duration.trim(),
      instructions: instructions.trim(),
    };
    onMedicationsChange([...medications, nextItem]);
    setDrugName("");
    setDosage("");
    setFrequency("");
    setDuration("");
    setInstructions("");
  };

  const handleUpdateField = (
    id: string,
    key: keyof Omit<MedicationItem, "id">,
    value: string
  ) => {
    onMedicationsChange(
      medications.map((m) => (m.id === id ? { ...m, [key]: value } : m))
    );
  };

  return (
    <div className="space-y-4">
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
          <span className="text-xs font-semibold text-slate-800">
            Structured Prescription (Rx) Line Items
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {medications.length} {medications.length === 1 ? "medication" : "medications"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2 px-3">Drug / Formulation</th>
                <th className="py-2 px-3 w-28">Strength</th>
                <th className="py-2 px-3 w-28">Frequency</th>
                <th className="py-2 px-3 w-28">Duration</th>
                <th className="py-2 px-3">Instructions</th>
                <th className="py-2 px-3 w-16 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {medications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 px-4 text-center text-xs text-slate-400">
                    No medications added yet. Scan a handwritten Rx or add line items below.
                  </td>
                </tr>
              ) : (
                medications.map((med) => (
                  <tr key={med.id} className="hover:bg-slate-50/60">
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={med.drugName}
                        onChange={(e) =>
                          handleUpdateField(med.id, "drugName", e.target.value)
                        }
                        className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-2 py-1 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={med.dosage}
                        onChange={(e) =>
                          handleUpdateField(med.id, "dosage", e.target.value)
                        }
                        className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-2 py-1 text-xs font-mono-tabular text-slate-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={med.frequency}
                        onChange={(e) =>
                          handleUpdateField(med.id, "frequency", e.target.value)
                        }
                        className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-2 py-1 text-xs font-mono-tabular text-slate-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={med.duration}
                        onChange={(e) =>
                          handleUpdateField(med.id, "duration", e.target.value)
                        }
                        className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-2 py-1 text-xs font-mono-tabular text-slate-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={med.instructions}
                        onChange={(e) =>
                          handleUpdateField(med.id, "instructions", e.target.value)
                        }
                        className="w-full rounded border border-transparent hover:border-slate-300 focus:border-teal-600 px-2 py-1 text-xs text-slate-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onMedicationsChange(
                            medications.filter((item) => item.id !== med.id)
                          )
                        }
                        aria-label={`Remove ${med.drugName}`}
                        className="p-1.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}

              {/* Quick Add Row */}
              <tr className="bg-slate-50/70">
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={drugName}
                    onChange={(e) => setDrugName(e.target.value)}
                    placeholder="e.g., Tab. Amoxicillin + Clavulanate"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="625 mg"
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    placeholder="1-0-1 (BD)"
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="5 days"
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="After food"
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </td>
                <td className="py-2 px-2 text-right">
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    disabled={!drugName.trim()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <label
          htmlFor="prescriptionAdvice"
          className="block text-xs font-medium text-slate-700 mb-1"
        >
          Additional Rx Notes, Mouthwash &amp; Post-Op Home Care Advice
        </label>
        <textarea
          id="prescriptionAdvice"
          rows={3}
          value={prescriptionAdvice}
          onChange={(e) => onPrescriptionAdviceChange(e.target.value)}
          placeholder="e.g., Warm saline rinses 3x daily, Chlorhexidine 0.2% mouthwash 10ml BD x 7 days, avoid hard biting on treated side..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
      </div>
    </div>
  );
};
