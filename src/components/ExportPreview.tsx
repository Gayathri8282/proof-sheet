"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useProof } from "@/context/ProofContext";

const SPRING = { type: "spring" as const, stiffness: 400, damping: 25 };

interface ExportPreviewProps {
  onBack: () => void;
}

export default function ExportPreview({ onBack }: ExportPreviewProps) {
  const { activeSheet, setViewMode } = useProof();
  const pdfRef = useRef<HTMLDivElement>(null);
  const socialRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"pdf" | "social" | null>(null);
  const [exported, setExported] = useState<{ pdf: boolean; social: boolean }>({
    pdf: false,
    social: false,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSheet) return;
  }, [activeSheet]);

  const exportPDF = useCallback(async () => {
    if (!pdfRef.current || !activeSheet) return;
    setExporting("pdf");
    setError(null);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const canvas = await html2canvas(pdfRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#F9F9F6",
        logging: false,
        width: pdfRef.current.scrollWidth,
        height: pdfRef.current.scrollHeight,
      });

      const imgData = canvas.toDataURL("image/png", 1.0);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pageWidth / imgWidth, pageHeight / imgHeight) * (25.4 / 0.264583);
      const scaledW = (imgWidth / (window.devicePixelRatio || 1)) * (pageWidth / (imgWidth / (window.devicePixelRatio || 1)));
      const finalW = pageWidth;
      const finalH = (imgHeight / imgWidth) * pageWidth;

      if (finalH <= pageHeight) {
        pdf.addImage(imgData, "PNG", 0, 0, finalW, finalH);
      } else {
        const pages = Math.ceil(finalH / pageHeight);
        for (let i = 0; i < pages; i++) {
          if (i > 0) pdf.addPage();
          pdf.addImage(imgData, "PNG", 0, -pageHeight * i, finalW, finalH);
        }
      }

      const projectName = activeSheet.metadata.projectName
        .replace(/\s+/g, "_")
        .toLowerCase() || "project";
      pdf.save(`proof_sheet_${projectName}_certificate.pdf`);
      setExported((e) => ({ ...e, pdf: true }));
    } catch (err) {
      console.error(err);
      setError("PDF export failed. Ensure html2canvas and jspdf are installed.");
    } finally {
      setExporting(null);
    }
  }, [activeSheet]);

  const exportSocialCard = useCallback(async () => {
    if (!socialRef.current || !activeSheet) return;
    setExporting("social");
    setError(null);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(socialRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: "#0A0A0A",
        logging: false,
        width: 600,
        height: 600,
      });

      const link = document.createElement("a");
      link.download = `proof_sheet_${activeSheet.metadata.projectName.replace(/\s+/g, "_").toLowerCase() || "project"}_social.png`;
      link.href = canvas.toDataURL("image/png", 1.0);
      link.click();
      setExported((e) => ({ ...e, social: true }));
    } catch (err) {
      console.error(err);
      setError("Image export failed. Ensure html2canvas is installed.");
    } finally {
      setExporting(null);
    }
  }, [activeSheet]);

  if (!activeSheet) {
    return (
      <div className="min-h-screen bg-[#F9F9F6] flex items-center justify-center">
        <p className="font-mono text-sm text-[#888]">NO ACTIVE SHEET TO EXPORT.</p>
      </div>
    );
  }

  const { metadata, deliverables, testimonial, signatureSvg } = activeSheet;
  const completedCount = deliverables.filter((d) => d.isCompleted).length;
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#F9F9F6] text-[#0A0A0A]">
      {/* NAV */}
      <div className="border-b-2 border-[#0A0A0A] flex items-stretch">
        <div className="border-r-2 border-[#0A0A0A] px-6 py-4">
          <span
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-xl tracking-tighter"
          >
            PROOF//SHEET
          </span>
        </div>
        <div className="flex-1 flex items-center px-6">
          <span className="font-mono text-xs text-[#888] tracking-widest">
            EXPORT CENTER — PROJECT CLOSURE ASSETS
          </span>
        </div>
        <div className="flex items-stretch border-l-2 border-[#0A0A0A]">
          <button
            onClick={onBack}
            className="px-6 font-mono text-xs hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors border-r border-[#0A0A0A]"
          >
            ← BACK TO SIGN-OFF
          </button>
          <button
            onClick={() => setViewMode("dashboard")}
            className="px-6 font-mono text-xs hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors"
          >
            DASHBOARD
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border-b-2 border-red-600 px-6 py-3 font-mono text-xs text-red-700">
          ERROR: {error}
        </div>
      )}

      {/* SUCCESS BANNER */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING}
        className="border-b-2 border-[#0A0A0A] px-8 py-6 flex items-center justify-between bg-[#FF4500]"
      >
        <div>
          <div
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-4xl tracking-tighter text-white leading-none"
          >
            PROJECT SIGNED & CLOSED.
          </div>
          <div className="font-mono text-xs text-white/80 mt-1">
            GENERATE YOUR PROFESSIONAL DELIVERABLE ASSETS BELOW.
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-xs text-white/80 mb-1">CONTRACT VALUE</div>
          <div
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-5xl tracking-tighter text-white leading-none"
          >
            {metadata.projectValue ? `$${Number(metadata.projectValue).toLocaleString()}` : "$—"}
          </div>
        </div>
      </motion.div>

      {/* EXPORT CONTROLS */}
      <div className="border-b-2 border-[#0A0A0A] flex">
        <div className="flex-1 border-r-2 border-[#0A0A0A] p-6 flex items-center justify-between">
          <div>
            <div
              style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
              className="text-xl tracking-tighter"
            >
              01 — PDF CERTIFICATE
            </div>
            <div className="font-mono text-xs text-[#888] mt-1">
              A4 FORMAT · PRINT-READY · PROFESSIONAL B2B CLOSURE DOC
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING}
            onClick={exportPDF}
            disabled={exporting === "pdf"}
            className={`font-mono text-xs px-8 py-3 tracking-widest transition-colors ${
              exported.pdf
                ? "bg-[#00CC44] text-white"
                : "bg-[#0A0A0A] text-[#F9F9F6] hover:bg-[#333]"
            } ${exporting === "pdf" ? "opacity-50 cursor-wait" : ""}`}
          >
            {exporting === "pdf"
              ? "GENERATING..."
              : exported.pdf
              ? "✓ PDF DOWNLOADED"
              : "EXPORT PDF →"}
          </motion.button>
        </div>
        <div className="flex-1 p-6 flex items-center justify-between">
          <div>
            <div
              style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
              className="text-xl tracking-tighter"
            >
              02 — SOCIAL CARD
            </div>
            <div className="font-mono text-xs text-[#888] mt-1">
              1:1 SQUARE · 1800×1800px · LINKEDIN / TWITTER READY
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING}
            onClick={exportSocialCard}
            disabled={exporting === "social"}
            className={`font-mono text-xs px-8 py-3 tracking-widest transition-colors ${
              exported.social
                ? "bg-[#00CC44] text-white"
                : "bg-[#FF4500] text-white hover:bg-[#CC3700]"
            } ${exporting === "social" ? "opacity-50 cursor-wait" : ""}`}
          >
            {exporting === "social"
              ? "GENERATING..."
              : exported.social
              ? "✓ IMAGE DOWNLOADED"
              : "EXPORT SOCIAL CARD →"}
          </motion.button>
        </div>
      </div>

      {/* PREVIEW AREA */}
      <div className="flex gap-0 border-b-2 border-[#0A0A0A]">
        {/* PDF PREVIEW */}
        <div className="flex-1 border-r-2 border-[#0A0A0A]">
          <div className="px-6 py-2 border-b border-[#1A1A1A] bg-[#F2F2EE]">
            <span className="font-mono text-[10px] text-[#888] tracking-widest">
              PDF PREVIEW — LIVE RENDER
            </span>
          </div>
          <div className="p-6 bg-[#E8E8E5] overflow-auto" style={{ maxHeight: "680px" }}>
            {/* PDF DOCUMENT */}
            <div
              ref={pdfRef}
              className="bg-[#F9F9F6] mx-auto"
              style={{
                width: "595px",
                minHeight: "842px",
                fontFamily: "Arial, sans-serif",
                border: "1px solid #1A1A1A",
                position: "relative",
              }}
            >
              {/* PDF TOP STRIPE */}
              <div
                style={{
                  height: "8px",
                  background: "#FF4500",
                  width: "100%",
                }}
              />
              {/* PDF HEADER */}
              <div
                style={{
                  padding: "32px 40px 24px",
                  borderBottom: "2px solid #0A0A0A",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "Impact, Arial Black, sans-serif",
                      fontSize: "32px",
                      letterSpacing: "-1px",
                      lineHeight: "1",
                      color: "#0A0A0A",
                    }}
                  >
                    PROJECT CLOSURE
                  </div>
                  <div
                    style={{
                      fontFamily: "Impact, Arial Black, sans-serif",
                      fontSize: "32px",
                      letterSpacing: "-1px",
                      lineHeight: "1",
                      color: "#FF4500",
                    }}
                  >
                    CERTIFICATE
                  </div>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "9px",
                      color: "#888",
                      marginTop: "8px",
                      letterSpacing: "2px",
                    }}
                  >
                    PROOF//SHEET — PROFESSIONAL DELIVERY VERIFICATION
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "9px",
                      color: "#888",
                      letterSpacing: "2px",
                    }}
                  >
                    DATE ISSUED
                  </div>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "12px",
                      color: "#0A0A0A",
                      fontWeight: "bold",
                    }}
                  >
                    {dateStr}
                  </div>
                </div>
              </div>
              {/* PROJECT INFO GRID */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  borderBottom: "1px solid #1A1A1A",
                }}
              >
                {[
                  { label: "CLIENT", value: metadata.clientName },
                  { label: "AGENCY / STUDIO", value: metadata.agencyName },
                  { label: "PROJECT", value: metadata.projectName },
                  { label: "PROJECT VALUE", value: metadata.projectValue ? `$${Number(metadata.projectValue).toLocaleString()}` : "—" },
                  { label: "DATE CLOSED", value: metadata.dateClosed },
                  {
                    label: "DELIVERABLES COMPLETED",
                    value: `${completedCount} / ${deliverables.length}`,
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "12px 40px",
                      borderBottom: "1px solid #1A1A1A",
                      borderRight: i % 2 === 0 ? "1px solid #1A1A1A" : "none",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: "8px",
                        color: "#888",
                        letterSpacing: "2px",
                        marginBottom: "2px",
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: "13px",
                        color: item.label === "PROJECT VALUE" ? "#FF4500" : "#0A0A0A",
                        fontWeight: "bold",
                      }}
                    >
                      {item.value || "—"}
                    </div>
                  </div>
                ))}
              </div>
              {/* DELIVERABLES */}
              <div style={{ padding: "24px 40px", borderBottom: "1px solid #1A1A1A" }}>
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: "9px",
                    color: "#888",
                    letterSpacing: "3px",
                    marginBottom: "12px",
                  }}
                >
                  VERIFIED DELIVERABLES
                </div>
                {deliverables.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "6px 0",
                      borderBottom: "1px solid #F0F0EC",
                    }}
                  >
                    <div
                      style={{
                        width: "14px",
                        height: "14px",
                        border: `2px solid ${item.isCompleted ? "#FF4500" : "#888"}`,
                        background: item.isCompleted ? "#FF4500" : "transparent",
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {item.isCompleted && (
                        <span
                          style={{
                            color: "white",
                            fontSize: "9px",
                            fontWeight: "bold",
                            lineHeight: 1,
                          }}
                        >
                          ✓
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: "11px",
                        color: item.isCompleted ? "#0A0A0A" : "#888",
                        textDecoration: item.isCompleted ? "none" : "none",
                      }}
                    >
                      {item.task}
                    </span>
                    <span
                      style={{
                        marginLeft: "auto",
                        fontFamily: "monospace",
                        fontSize: "9px",
                        color: item.isCompleted ? "#FF4500" : "#888",
                        letterSpacing: "1px",
                      }}
                    >
                      {item.isCompleted ? "VERIFIED" : "PENDING"}
                    </span>
                  </div>
                ))}
              </div>
              {/* TESTIMONIAL */}
              {testimonial.clientReview && (
                <div
                  style={{
                    padding: "24px 40px",
                    borderBottom: "1px solid #1A1A1A",
                    borderLeft: "4px solid #FF4500",
                    margin: "0 40px",
                    marginBottom: "0",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "9px",
                      color: "#888",
                      letterSpacing: "3px",
                      marginBottom: "8px",
                    }}
                  >
                    CLIENT TESTIMONIAL — {Array.from({ length: testimonial.rating }, () => "★").join("")}
                  </div>
                  <p
                    style={{
                      fontFamily: "Georgia, serif",
                      fontSize: "12px",
                      lineHeight: "1.6",
                      color: "#0A0A0A",
                      fontStyle: "italic",
                    }}
                  >
                    "{testimonial.clientReview}"
                  </p>
                  <p
                    style={{
                      fontFamily: "monospace",
                      fontSize: "10px",
                      color: "#888",
                      marginTop: "8px",
                    }}
                  >
                    — {metadata.clientName}, {testimonial.clientDesignation}
                  </p>
                </div>
              )}
              {/* SIGNATURE AREA */}
              <div
                style={{
                  padding: "24px 40px",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "40px",
                  borderTop: "1px solid #1A1A1A",
                  marginTop: "16px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "9px",
                      color: "#888",
                      letterSpacing: "2px",
                      marginBottom: "8px",
                    }}
                  >
                    CLIENT SIGNATURE
                  </div>
                  {signatureSvg && (
                    <img
                      src={signatureSvg}
                      alt="Client signature"
                      style={{ maxHeight: "60px", maxWidth: "180px" }}
                    />
                  )}
                  <div
                    style={{
                      borderTop: "1px solid #0A0A0A",
                      paddingTop: "4px",
                      fontFamily: "monospace",
                      fontSize: "10px",
                      color: "#0A0A0A",
                      marginTop: signatureSvg ? "4px" : "32px",
                    }}
                  >
                    {metadata.clientName}
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "9px",
                      color: "#888",
                      letterSpacing: "2px",
                      marginBottom: "8px",
                    }}
                  >
                    ISSUED BY
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #0A0A0A",
                      paddingTop: "4px",
                      fontFamily: "monospace",
                      fontSize: "10px",
                      color: "#0A0A0A",
                      marginTop: "32px",
                    }}
                  >
                    {metadata.agencyName}
                  </div>
                </div>
              </div>
              {/* SHEET ID FOOTER */}
              <div
                style={{
                  padding: "12px 40px",
                  borderTop: "1px solid #1A1A1A",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "#F2F2EE",
                }}
              >
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: "8px",
                    color: "#888",
                    letterSpacing: "1px",
                  }}
                >
                  SHEET ID: {metadata.id}
                </div>
                <div
                  style={{
                    fontFamily: "Impact, Arial Black, sans-serif",
                    fontSize: "14px",
                    letterSpacing: "-0.5px",
                    color: "#0A0A0A",
                  }}
                >
                  PROOF//SHEET
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SOCIAL CARD PREVIEW */}
        <div className="w-96">
          <div className="px-6 py-2 border-b border-[#1A1A1A] bg-[#F2F2EE]">
            <span className="font-mono text-[10px] text-[#888] tracking-widest">
              SOCIAL CARD PREVIEW — 1:1 SQUARE
            </span>
          </div>
          <div className="p-4 bg-[#E8E8E5] flex items-center justify-center" style={{ minHeight: "600px" }}>
            {/* SOCIAL CARD */}
            <div
              ref={socialRef}
              style={{
                width: "360px",
                height: "360px",
                background: "#0A0A0A",
                position: "relative",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {/* TOP ORANGE STRIPE */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "5px",
                  background: "#FF4500",
                }}
              />
              {/* GRID LINE */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: "50%",
                  width: "0.5px",
                  background: "#1A1A1A",
                }}
              />
              {/* CONTENT */}
              <div
                style={{
                  padding: "24px",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxSizing: "border-box",
                }}
              >
                {/* TOP: LABEL */}
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: "8px",
                    color: "#888",
                    letterSpacing: "3px",
                  }}
                >
                  PROJECT CLOSED ·{" "}
                  {new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase()}
                </div>
                {/* MIDDLE: PROJECT NAME */}
                <div>
                  <div
                    style={{
                      fontFamily: "Impact, Arial Black, sans-serif",
                      fontSize: "34px",
                      letterSpacing: "-1px",
                      lineHeight: "1",
                      color: "#F9F9F6",
                      wordBreak: "break-word",
                    }}
                  >
                    {metadata.projectName?.toUpperCase() || "PROJECT NAME"}
                  </div>
                  <div
                    style={{
                      marginTop: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "Impact, Arial Black, sans-serif",
                        fontSize: "28px",
                        letterSpacing: "-1px",
                        color: "#FF4500",
                        lineHeight: "1",
                      }}
                    >
                      {metadata.projectValue
                        ? `$${Number(metadata.projectValue).toLocaleString()}`
                        : "$—"}
                    </div>
                    <div
                      style={{
                        height: "40px",
                        width: "1px",
                        background: "#1A1A1A",
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontFamily: "monospace",
                          fontSize: "8px",
                          color: "#888",
                          letterSpacing: "2px",
                        }}
                      >
                        DELIVERED
                      </div>
                      <div
                        style={{
                          fontFamily: "Impact, Arial Black, sans-serif",
                          fontSize: "22px",
                          letterSpacing: "-1px",
                          color: "#F9F9F6",
                          lineHeight: "1",
                        }}
                      >
                        {completedCount}/{deliverables.length}
                      </div>
                    </div>
                  </div>
                </div>
                {/* RATING ROW */}
                {testimonial.rating > 0 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 0",
                      borderTop: "0.5px solid #1A1A1A",
                      borderBottom: "0.5px solid #1A1A1A",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: "18px",
                        color: "#FF4500",
                        letterSpacing: "2px",
                      }}
                    >
                      {Array.from({ length: testimonial.rating }, () => "★").join("")}
                    </div>
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: "9px",
                        color: "#888",
                        letterSpacing: "1px",
                      }}
                    >
                      {testimonial.rating}/5 CLIENT RATING
                    </div>
                  </div>
                )}
                {/* TESTIMONIAL SNIPPET */}
                {testimonial.clientReview && (
                  <div>
                    <p
                      style={{
                        fontFamily: "Georgia, serif",
                        fontSize: "10px",
                        color: "#888",
                        fontStyle: "italic",
                        lineHeight: "1.5",
                        margin: 0,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      "{testimonial.clientReview}"
                    </p>
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: "8px",
                        color: "#555",
                        marginTop: "4px",
                      }}
                    >
                      — {metadata.clientName}, {testimonial.clientDesignation}
                    </div>
                  </div>
                )}
                {/* FOOTER */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "8px",
                      color: "#555",
                      letterSpacing: "1px",
                    }}
                  >
                    {metadata.agencyName?.toUpperCase()}
                    <br />× {metadata.clientName?.toUpperCase()}
                  </div>
                  <div
                    style={{
                      fontFamily: "Impact, Arial Black, sans-serif",
                      fontSize: "14px",
                      letterSpacing: "-0.5px",
                      color: "#F9F9F6",
                    }}
                  >
                    PROOF//SHEET
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM INSTRUCTIONS */}
      <div className="p-6 grid grid-cols-3 gap-6 border-b-2 border-[#0A0A0A]">
        {[
          {
            step: "01",
            label: "EXPORT PDF",
            desc: "Download the A4 certificate PDF for email delivery, client records, and contract closure documentation.",
          },
          {
            step: "02",
            label: "EXPORT SOCIAL CARD",
            desc: "Download the 1:1 PNG. Post to LinkedIn or Twitter: '🔒 Closed: [Project] — [Value] — Another one delivered.'",
          },
          {
            step: "03",
            label: "ARCHIVE THE SHEET",
            desc: "This sheet is auto-saved. Access all past projects from the Dashboard Archive panel at any time.",
          },
        ].map((item) => (
          <div key={item.step} className="flex gap-4">
            <div
              style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
              className="text-4xl tracking-tighter text-[#E0E0DC] leading-none flex-shrink-0"
            >
              {item.step}
            </div>
            <div>
              <div className="font-mono text-xs font-bold tracking-widest mb-1">
                {item.label}
              </div>
              <div className="font-mono text-xs text-[#888] leading-relaxed">{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
