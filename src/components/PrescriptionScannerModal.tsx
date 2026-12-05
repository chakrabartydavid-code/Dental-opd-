import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  FileImage,
  Loader2,
  RotateCcw,
  ScanText,
  Upload,
  X,
  AlertTriangle,
} from "lucide-react";
import { OcrExtractionResult } from "../types/dental";

interface PrescriptionScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyExtraction: (
    result: OcrExtractionResult,
    previewImageDataUrl: string
  ) => void;
}

type CaptureMode = "upload" | "camera";

async function compressImageDataUrl(
  sourceDataUrl: string,
  maxDimension = 1800
): Promise<{ base64DataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Unable to initialize image canvas."));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL("image/jpeg", 0.9);
      resolve({ base64DataUrl: compressed, mimeType: "image/jpeg" });
    };
    img.onerror = () => reject(new Error("Could not decode selected image file."));
    img.src = sourceDataUrl;
  });
}

export const PrescriptionScannerModal: React.FC<PrescriptionScannerModalProps> = ({
  isOpen,
  onClose,
  onApplyExtraction,
}) => {
  const [mode, setMode] = useState<CaptureMode>("upload");
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [extractedPreview, setExtractedPreview] = useState<OcrExtractionResult | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  useEffect(() => {
    if (mode !== "camera") {
      stopCamera();
    }
  }, [mode]);

  const startCamera = async () => {
    setCameraError("");
    setErrorMsg("");
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Camera access is not supported in this browser. Please upload a photo instead.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Camera permission was denied or no camera was found.";
      setCameraError(msg);
      setCameraActive(false);
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPreviewUrl(dataUrl);
    setMimeType("image/jpeg");
    setExtractedPreview(null);
    setErrorMsg("");
    stopCamera();
  };

  const handleFileSelected = async (file: File) => {
    setErrorMsg("");
    setExtractedPreview(null);
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select an image file (JPEG, PNG, WEBP, or HEIC).");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const rawUrl = String(reader.result || "");
        const { base64DataUrl, mimeType: normalizedMime } =
          await compressImageDataUrl(rawUrl);
        setPreviewUrl(base64DataUrl);
        setMimeType(normalizedMime);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Could not process the selected image."
        );
      }
    };
    reader.onerror = () => {
      setErrorMsg("Failed to read the selected file.");
    };
    reader.readAsDataURL(file);
  };

  const handleRunOcr = async () => {
    if (!previewUrl) {
      setErrorMsg("Capture or upload a handwritten prescription image first.");
      return;
    }
    setIsScanning(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/ocr/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "OCR scan failed. Please try again.");
      }
      setExtractedPreview(payload.extracted as OcrExtractionResult);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Network error while scanning prescription."
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleResetImage = () => {
    setPreviewUrl("");
    setExtractedPreview(null);
    setErrorMsg("");
    if (mode === "camera") {
      startCamera();
    }
  };

  if (!isOpen) return null;

  const fieldCount = extractedPreview?.fields
    ? Object.values(extractedPreview.fields).filter((v) => String(v || "").trim().length > 0)
        .length
    : 0;
  const toothCount = extractedPreview?.toothFindings?.length ?? 0;
  const medCount = extractedPreview?.medications?.length ?? 0;
  const uncertainList = extractedPreview?.uncertainFields ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <ScanText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Handwritten Prescription &amp; Case Sheet Scanner
              </h2>
              <p className="text-xs text-slate-500">
                Capture or upload a handwritten slip to auto-fill IDA case history, odontogram, and Rx
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close scanner"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto thin-scroll flex-1 space-y-5">
          {/* Mode Switcher */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setMode("upload")}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === "upload"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("camera");
                  if (!previewUrl) {
                    startCamera();
                  }
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === "camera"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Camera Scan</span>
              </button>
            </div>

            {previewUrl && (
              <button
                type="button"
                onClick={handleResetImage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake / Replace Photo</span>
              </button>
            )}
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Main Grid: Photo Preview/Capture + Extraction Review */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Capture / Preview Area */}
            <div className="lg:col-span-7">
              {!previewUrl ? (
                mode === "upload" ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-teal-500 bg-slate-50/70 rounded-xl p-10 text-center cursor-pointer transition-colors"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelected(file);
                      }}
                    />
                    <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 text-teal-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
                      <FileImage className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      Drop handwritten prescription photo here, or click to browse
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Supports phone camera photos (JPEG, PNG, WEBP, HEIC) of OPD slips &amp; Rx pads
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl bg-slate-950 overflow-hidden">
                    {cameraError ? (
                      <div className="p-8 text-center text-white space-y-3">
                        <p className="text-sm text-rose-300">{cameraError}</p>
                        <button
                          type="button"
                          onClick={() => setMode("upload")}
                          className="px-4 py-2 rounded-lg text-xs font-medium bg-white text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          Switch to File Upload
                        </button>
                      </div>
                    ) : (
                      <div className="relative">
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="w-full max-h-[360px] object-cover bg-slate-900"
                        />
                        <div className="p-3 bg-slate-900 flex items-center justify-between">
                          <span className="text-xs text-slate-300">
                            {cameraActive
                              ? "Hold steady with prescription filling the frame"
                              : "Starting camera..."}
                          </span>
                          <button
                            type="button"
                            disabled={!cameraActive}
                            onClick={captureFromCamera}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Capture Photo</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="border border-slate-200 rounded-xl bg-slate-100 overflow-hidden">
                  <img
                    src={previewUrl}
                    alt="Captured handwritten dental prescription"
                    className="w-full max-h-[420px] object-contain mx-auto bg-slate-900/5"
                  />
                </div>
              )}
            </div>

            {/* Right: OCR Status & Extracted Summary */}
            <div className="lg:col-span-5 space-y-4">
              {!extractedPreview ? (
                <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    What OCR captures automatically
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li>Patient demographics, OPD number &amp; visit date</li>
                    <li>Chief complaint (C/O), HOPI, medical &amp; allergy flags</li>
                    <li>
                      FDI tooth numbers (auto-converting Palmer/Universal notation) &amp; surface findings
                    </li>
                    <li>Diagnosis, treatment plan &amp; structured Rx medications</li>
                  </ul>
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={!previewUrl || isScanning}
                      onClick={handleRunOcr}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 text-white transition-colors cursor-pointer"
                    >
                      {isScanning ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Reading Handwriting...</span>
                        </>
                      ) : (
                        <>
                          <ScanText className="w-4 h-4" />
                          <span>Scan &amp; Extract to Form</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-sm font-semibold text-slate-900">
                      Extraction Ready for Verification
                    </span>
                    <span className="text-xs font-medium text-teal-700 tabular-nums">
                      {fieldCount} fields · {toothCount} teeth · {medCount} Rx
                    </span>
                  </div>

                  {extractedPreview.rawTranscription && (
                    <div>
                      <div className="text-xs font-medium text-slate-600 mb-1">
                        Verbatim OCR Reading
                      </div>
                      <div className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2.5 max-h-28 overflow-y-auto thin-scroll whitespace-pre-line font-mono-tabular">
                        {extractedPreview.rawTranscription}
                      </div>
                    </div>
                  )}

                  {uncertainList.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5">
                      <div className="text-xs font-semibold text-amber-900">
                        Needs Doctor Verification ({uncertainList.length})
                      </div>
                      <ul className="space-y-1 text-xs text-amber-800">
                        {uncertainList.map((item, idx) => (
                          <li key={idx}>
                            <span className="font-semibold">{item.field}:</span> {item.note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onApplyExtraction(extractedPreview, previewUrl);
                      onClose();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Auto-Fill Case History &amp; Verify</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
