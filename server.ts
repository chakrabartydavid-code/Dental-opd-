import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const OCR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    rawTranscription: {
      type: Type.STRING,
      description:
        "Complete verbatim transcription of all handwritten and printed text visible in the prescription or case sheet.",
    },
    fields: {
      type: Type.OBJECT,
      properties: {
        clinicName: { type: Type.STRING },
        doctorName: { type: Type.STRING },
        regNo: { type: Type.STRING },
        clinicContact: { type: Type.STRING },
        opdNo: { type: Type.STRING },
        visitDate: {
          type: Type.STRING,
          description: "ISO YYYY-MM-DD format if a date is visible, otherwise empty string.",
        },
        patientName: { type: Type.STRING },
        age: { type: Type.STRING, description: "Numeric age in years as string." },
        sex: {
          type: Type.STRING,
          description: "Must be 'Male', 'Female', 'Other', or empty string.",
        },
        phone: { type: Type.STRING },
        address: { type: Type.STRING },
        occupation: { type: Type.STRING },
        chiefComplaint: { type: Type.STRING },
        hopiOnset: { type: Type.STRING },
        hopiAggravating: { type: Type.STRING },
        hopiRelieving: { type: Type.STRING },
        hopiDetails: { type: Type.STRING },
        dentalNotes: { type: Type.STRING },
        habitNotes: { type: Type.STRING },
        familyNotes: { type: Type.STRING },
        currentMedications: { type: Type.STRING },
        allergiesAndMedicalNotes: { type: Type.STRING },
        vitalsNotes: { type: Type.STRING },
        extraOralNotes: { type: Type.STRING },
        softTissueNotes: { type: Type.STRING },
        occlusionNotes: { type: Type.STRING },
        radiologyFindings: { type: Type.STRING },
        labFindings: { type: Type.STRING },
        differentialDiagnosis: { type: Type.STRING },
        definitiveDiagnosis: { type: Type.STRING },
        treatmentPlan: { type: Type.STRING },
        prescriptionAdvice: {
          type: Type.STRING,
          description: "General post-op instructions, mouthwash, warm saline rinses, dietary or home-care advice.",
        },
        followUpDate: {
          type: Type.STRING,
          description: "ISO YYYY-MM-DD if exact date is given, otherwise empty string.",
        },
      },
    },
    checkboxes: {
      type: Type.OBJECT,
      properties: {
        pastDentalChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        habitChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        medicalChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        familyChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        extraOralChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        softTissueChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        investigationChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
    },
    toothFindings: {
      type: Type.ARRAY,
      description: "Tooth-level findings converted to FDI two-digit notation (e.g., 16, 36, 48).",
      items: {
        type: Type.OBJECT,
        properties: {
          fdi: { type: Type.STRING, description: "FDI tooth number such as 16, 36, 48, 55." },
          surfaces: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Affected tooth surfaces from: M, D, B, L, O.",
          },
          surfaceCondition: {
            type: Type.STRING,
            description: "One of: caries, restoration, fracture, sealant, clear.",
          },
          overlay: {
            type: Type.STRING,
            description:
              "Whole-tooth condition: normal, missing, rct, crown, root_stump, implant, impacted.",
          },
          exams: { type: Type.ARRAY, items: { type: Type.STRING } },
          investigations: { type: Type.ARRAY, items: { type: Type.STRING } },
          diagnosis: { type: Type.STRING },
          provDiagnosis: { type: Type.STRING },
          notes: { type: Type.STRING },
          treatment: { type: Type.STRING },
          treatmentNotes: { type: Type.STRING },
        },
      },
    },
    medications: {
      type: Type.ARRAY,
      description: "Structured prescription (Rx) line items extracted from the handwritten Rx.",
      items: {
        type: Type.OBJECT,
        properties: {
          drugName: { type: Type.STRING },
          dosage: { type: Type.STRING },
          frequency: { type: Type.STRING },
          duration: { type: Type.STRING },
          instructions: { type: Type.STRING },
        },
      },
    },
    uncertainFields: {
      type: Type.ARRAY,
      description:
        "Any illegible handwriting, ambiguous Palmer/Universal tooth notation, or guessed values the doctor should double-check.",
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING },
          note: { type: Type.STRING },
        },
      },
    },
  },
};

const OCR_SYSTEM_INSTRUCTION = `You are a clinical dental OCR specialist assisting an Indian Dental Association (IDA) OPD practice.
Analyze the provided photo of a handwritten dental prescription, OPD slip, or case history sheet.
Extract all visible information into the requested JSON structure accurately without inventing clinical details that are not present.

Critical clinical mapping rules:
1. Convert any Palmer notation (e.g., 6|, |6, ┌6, 6┐, 6┘, └6) or Universal tooth numbers (#19, #30, #14) into standard FDI two-digit notation (e.g., 46, 36, 16, 26). Mention any uncertain tooth conversion in uncertainFields.
2. For checkboxes, ONLY emit exact strings from these allowed IDA lists when clearly supported by the document:
   - pastDentalChecks: ["Previous dental visit / checkup", "Oral prophylaxis (scaling)", "Restoration / Filling", "Root canal treatment (RCT)", "Crown / Bridge / Denture", "Extraction / Minor surgery", "Previous LA given (no reaction)"]
   - habitChecks: ["Brushes once daily", "Brushes twice daily", "Interdental aid / Mouthwash", "Tobacco smoking", "Smokeless tobacco / Gutka / Paan", "Alcohol consumption", "Bruxism / Clenching"]
   - medicalChecks: ["No significant medical illness", "Diabetes Mellitus", "Hypertension", "Heart / CVS / Rheumatic fever", "Asthma / Respiratory / TB", "Bleeding disorder / Anticoagulants", "Liver / Kidney / Thyroid / Epilepsy", "Hepatitis / HIV / Infectious illness", "Drug / LA / Latex allergy", "Pregnancy / Lactation"]
   - familyChecks: ["Non-contributory", "Diabetes / HTN / Heart disease", "Bleeding disorder / Malignancy", "Dental / jaw traits"]
   - extraOralChecks: ["Build & gait normal", "Facial symmetry & profile normal", "Facial asymmetry / Swelling", "Lips competent & normal", "TMJ normal (no click/pain)", "TMJ clicking / tenderness", "Lymph nodes non-palpable", "Lymph nodes palpable"]
   - softTissueChecks: ["Mucosa, tongue, palate & floor normal", "Gingiva normal (colour & contour)", "Gingivitis / Bleeding on probing", "Periodontal pockets / Recession", "Ulcer / White-red patch / Growth", "Intra-oral swelling / Sinus tract"]
   - investigationChecks: ["IOPA Radiograph", "Bitewing Radiograph", "OPG (Panoramic)", "CBCT / Occlusal", "Pulp Vitality (Cold/EPT)", "Blood Sugar (FBS/RBS/HbA1c)", "CBC / PT-INR / BT-CT", "Biopsy / Histopathology"]
3. Expand standard Rx shorthand accurately in medications (e.g., OD = Once daily, BD/BID = Twice daily, TID/TDS = Three times daily, QID = Four times daily, HS = At bedtime, SOS = As needed for pain, PC = After meals, AC = Before meals, Tab. = Tablet, Cap. = Capsule, Syr. = Syrup, Gel/Oint. = Topical). Keep original drug strength if written (e.g., "Tab. Amoxicillin + Clavulanic Acid 625 mg").
4. Leave fields as empty string "" or empty array [] if not present in the image. Never fabricate patient demographics or diagnoses.
5. Whenever handwriting is faint, smudged, abbreviated ambiguously, or cropped, add an entry to uncertainFields so the verifying dentist sees what to inspect closely.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ocr/extract", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== "string" || imageBase64.trim().length < 32) {
        res.status(400).json({ error: "Please provide a valid prescription image." });
        return;
      }

      const normalizedMime =
        typeof mimeType === "string" ? mimeType.toLowerCase().trim() : "image/jpeg";
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({
          error: "Unsupported image format. Upload JPEG, PNG, WEBP, or HEIC.",
        });
        return;
      }

      // Strip data URL prefix if present
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime === "image/jpg" ? "image/jpeg" : normalizedMime,
                data: cleanBase64,
              },
            },
            {
              text: "Scan this handwritten dental prescription / OPD case sheet and extract all structured IDA case history, tooth findings, and medication details.",
            },
          ],
        },
        config: {
          systemInstruction: OCR_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: OCR_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json({ ok: true, extracted: parsed });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to extract prescription data.";
      console.error("[OCR Extract Error]", message);
      const isMissingKey = message.includes("GEMINI_API_KEY");
      res.status(isMissingKey ? 503 : 500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DentaScribe IDA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
