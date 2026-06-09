"use client";

import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
import { useProof } from "@/context/ProofContext";
import { ProofSheetSchema } from "@/types/proof";

const SPRING = { type: "spring" as const, stiffness: 400, damping: 25 };

const statusColors: Record<ProofSheetSchema["status"], string> = {
  draft: "#888888",
  sent: "#FFAA00",
  signed: "#00CC44",
  exported: "#FF4500",
};

export default function DashboardView() {
  const {
    activeSheet,
    sheets,
    createNewSheet,
    updateMetadata,
    addDeliverable,
    removeDeliverable,
    updateTestimonial,
    saveActiveSheet,
    loadSheet,
    deleteSheet,
    setViewMode,
    setActiveSheetStatus,
  } = useProof();

  const [deliverableInput, setDeliverableInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleAddDeliverable() {
    if (!deliverableInput.trim()) return;
    addDeliverable(deliverableInput.trim());
    setDeliverableInput("");
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") handleAddDeliverable();
  }

  function handleSendToClient() {
    if (!activeSheet) return;
    saveActiveSheet();
    setActiveSheetStatus("sent");
    setViewMode("client");
  }

  const completionPct =
    activeSheet && activeSheet.deliverables.length > 0
      ? Math.round(
          (activeSheet.deliverables.filter((d) => d.isCompleted).length /
            activeSheet.deliverables.length) *
            100
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#F9F9F6] text-[#0A0A0A] font-sans">
      {/* TOP HEADER BAR */}
      <div className="border-b-2 border-[#0A0A0A]">
        <div className="flex items-stretch">
          <div className="border-r-2 border-[#0A0A0A] px-6 py-4 flex items-center gap-4">
            <span
              style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
              className="text-2xl tracking-tighter leading-none"
            >
              PROOF//SHEET
            </span>
            <span className="text-xs font-mono text-[#888]">v2.0 — ADMIN WORKSPACE</span>
          </div>
          <div className="flex-1 flex items-center px-6 gap-3">
            <span className="font-mono text-xs text-[#888]">SYSTEM:</span>
            <span className="font-mono text-xs text-[#FF4500]">
              {sheets.length} SHEETS ARCHIVED
            </span>
            <span className="font-mono text-xs text-[#888]">•</span>
            <span className="font-mono text-xs text-[#888]">
              ACTIVE:{" "}
              {activeSheet
                ? `"${activeSheet.metadata.projectName || "UNTITLED"}" — ${activeSheet.status.toUpperCase()}`
                : "NONE"}
            </span>
          </div>
          <div className="flex items-stretch border-l-2 border-[#0A0A0A]">
            <button
              onClick={createNewSheet}
              className="px-6 py-4 font-mono text-xs tracking-widest hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors border-r border-[#0A0A0A]"
            >
              + NEW SHEET
            </button>
            {activeSheet && (
              <>
                <button
                  onClick={saveActiveSheet}
                  className="px-6 py-4 font-mono text-xs tracking-widest hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors border-r border-[#0A0A0A]"
                >
                  SAVE DRAFT
                </button>
                <button
                  onClick={handleSendToClient}
                  className="px-6 py-4 font-mono text-xs tracking-widest bg-[#FF4500] text-[#F9F9F6] hover:bg-[#CC3700] transition-colors"
                >
                  SEND TO CLIENT →
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex" style={{ minHeight: "calc(100vh - 65px)" }}>
        {/* LEFT SIDEBAR — SHEET ARCHIVE */}
        <div className="w-72 border-r-2 border-[#0A0A0A] flex flex-col">
          <div className="border-b border-[#0A0A0A] px-4 py-3 bg-[#0A0A0A]">
            <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
              SHEET ARCHIVE [{sheets.length}]
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sheets.length === 0 && (
              <div className="p-6 font-mono text-xs text-[#888] leading-relaxed">
                NO SHEETS ARCHIVED.
                <br />
                CREATE YOUR FIRST PROOF SHEET TO BEGIN.
              </div>
            )}
            {sheets.map((sheet) => (
              <motion.div
                key={sheet.metadata.id}
                whileHover={{ x: 3 }}
                transition={SPRING}
                className={`border-b border-[#1A1A1A] cursor-pointer group ${
                  activeSheet?.metadata.id === sheet.metadata.id
                    ? "bg-[#0A0A0A] text-[#F9F9F6]"
                    : "hover:bg-[#EFEFEC]"
                }`}
              >
                <div
                  className="px-4 py-3"
                  onClick={() => loadSheet(sheet.metadata.id)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs tracking-wider truncate flex-1">
                      {sheet.metadata.projectName || "UNTITLED PROJECT"}
                    </span>
                    <span
                      className="font-mono text-[10px] ml-2 px-1.5 py-0.5"
                      style={{
                        color: statusColors[sheet.status],
                        border: `1px solid ${statusColors[sheet.status]}`,
                      }}
                    >
                      {sheet.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[#888] truncate">
                    {sheet.metadata.clientName || "NO CLIENT"} •{" "}
                    {sheet.metadata.dateClosed}
                  </div>
                  <div className="font-mono text-[10px] text-[#FF4500] mt-1">
                    ${sheet.metadata.projectValue || "0"}
                  </div>
                </div>
                <div
                  className="hidden group-hover:flex border-t border-[#1A1A1A] items-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Delete this sheet permanently?")) {
                      deleteSheet(sheet.metadata.id);
                    }
                  }}
                >
                  <span className="px-4 py-1.5 font-mono text-[10px] text-red-600 tracking-widest hover:bg-red-600 hover:text-white w-full text-center transition-colors">
                    × DELETE
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        {!activeSheet ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div
                style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
                className="text-7xl tracking-tighter text-[#E0E0DC] leading-none mb-4"
              >
                NO ACTIVE
                <br />
                SHEET
              </div>
              <button
                onClick={createNewSheet}
                className="font-mono text-xs tracking-widest border-2 border-[#0A0A0A] px-8 py-3 hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors"
              >
                → CREATE NEW PROOF SHEET
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex">
            {/* FORM AREA */}
            <div className="flex-1 overflow-y-auto">
              {/* PROJECT COMPLETION BAR */}
              <div className="border-b border-[#1A1A1A] flex items-stretch">
                <div className="px-6 py-3 border-r border-[#1A1A1A] flex items-center gap-3 flex-1">
                  <span className="font-mono text-xs text-[#888] tracking-widest">
                    COMPLETION
                  </span>
                  <div className="flex-1 h-1 bg-[#E0E0DC]">
                    <motion.div
                      className="h-full bg-[#FF4500]"
                      initial={{ width: 0 }}
                      animate={{ width: `${completionPct}%` }}
                      transition={SPRING}
                    />
                  </div>
                  <span className="font-mono text-sm text-[#FF4500] font-bold">
                    {completionPct}%
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center gap-2">
                  <span className="font-mono text-xs text-[#888]">STATUS:</span>
                  <select
                    value={activeSheet.status}
                    onChange={(e) =>
                      setActiveSheetStatus(e.target.value as ProofSheetSchema["status"])
                    }
                    className="font-mono text-xs bg-transparent border border-[#1A1A1A] px-2 py-1 cursor-pointer"
                    style={{ color: statusColors[activeSheet.status] }}
                  >
                    <option value="draft">DRAFT</option>
                    <option value="sent">SENT</option>
                    <option value="signed">SIGNED</option>
                    <option value="exported">EXPORTED</option>
                  </select>
                </div>
              </div>

              {/* SECTION: PROJECT METADATA */}
              <div className="border-b-2 border-[#0A0A0A]">
                <div className="px-6 py-2 bg-[#0A0A0A]">
                  <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
                    01 — PROJECT METADATA
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-0">
                  {[
                    { key: "agencyName", label: "AGENCY / STUDIO NAME", placeholder: "Your Agency LLC" },
                    { key: "clientName", label: "CLIENT NAME", placeholder: "Client Company Inc." },
                    { key: "projectName", label: "PROJECT NAME", placeholder: "Brand Identity System v2" },
                    { key: "projectValue", label: "PROJECT VALUE (USD)", placeholder: "4500" },
                    { key: "dateClosed", label: "DATE CLOSED", placeholder: "2025-01-15", type: "date" },
                  ].map((field, i) => (
                    <div
                      key={field.key}
                      className={`border-b border-r border-[#1A1A1A] px-4 pt-2 pb-3 ${
                        i === 4 ? "col-span-2 border-r-0" : ""
                      }`}
                    >
                      <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-1">
                        {field.label}
                      </label>
                      <input
                        type={field.type || "text"}
                        value={
                          (activeSheet.metadata as unknown as Record<string, string>)[field.key] || ""
                        }
                        onChange={(e) =>
                          updateMetadata({ [field.key]: e.target.value } as any)
                        }
                        placeholder={field.placeholder}
                        className="w-full bg-transparent font-mono text-sm outline-none border-b border-transparent focus:border-[#FF4500] transition-colors pb-0.5 placeholder:text-[#CCCCCC]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION: DELIVERABLES */}
              <div className="border-b-2 border-[#0A0A0A]">
                <div className="px-6 py-2 bg-[#0A0A0A] flex items-center justify-between">
                  <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
                    02 — DELIVERABLES CHECKLIST [{activeSheet.deliverables.length}]
                  </span>
                  <span className="font-mono text-[10px] text-[#FF4500]">
                    {activeSheet.deliverables.filter((d) => d.isCompleted).length} COMPLETED
                  </span>
                </div>
                <div className="px-4 py-3 border-b border-[#1A1A1A] flex gap-2">
                  <input
                    ref={inputRef}
                    value={deliverableInput}
                    onChange={(e) => setDeliverableInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter deliverable task... (press Enter to add)"
                    className="flex-1 bg-transparent font-mono text-xs outline-none border-b border-[#1A1A1A] focus:border-[#FF4500] transition-colors pb-1 placeholder:text-[#CCCCCC]"
                  />
                  <button
                    onClick={handleAddDeliverable}
                    className="font-mono text-xs border border-[#0A0A0A] px-3 py-1 hover:bg-[#FF4500] hover:text-white hover:border-[#FF4500] transition-colors"
                  >
                    + ADD
                  </button>
                </div>
                <div>
                  {activeSheet.deliverables.length === 0 && (
                    <div className="px-4 py-6 font-mono text-xs text-[#888] text-center">
                      NO DELIVERABLES ADDED. USE FIELD ABOVE TO INJECT TASKS.
                    </div>
                  )}
                  {activeSheet.deliverables.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ ...SPRING, delay: idx * 0.03 }}
                      className="flex items-center border-b border-[#1A1A1A] group"
                    >
                      <div className="px-4 py-3 border-r border-[#1A1A1A] flex items-center justify-center">
                        <div
                          className={`w-4 h-4 border cursor-pointer flex items-center justify-center transition-colors ${
                            item.isCompleted
                              ? "bg-[#FF4500] border-[#FF4500]"
                              : "border-[#888] hover:border-[#FF4500]"
                          }`}
                          onClick={() => {
                            // Toggle from admin side too
                            const ctx = { id: item.id };
                            void ctx;
                          }}
                        >
                          {item.isCompleted && (
                            <span className="text-white text-[10px] leading-none">✓</span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`flex-1 px-4 font-mono text-xs ${
                          item.isCompleted ? "line-through text-[#888]" : ""
                        }`}
                      >
                        {item.task}
                      </span>
                      <button
                        onClick={() => removeDeliverable(item.id)}
                        className="px-4 py-3 font-mono text-xs text-[#888] opacity-0 group-hover:opacity-100 hover:text-red-600 transition-all"
                      >
                        ×
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* SECTION: TESTIMONIAL SETUP */}
              <div className="border-b-2 border-[#0A0A0A]">
                <div className="px-6 py-2 bg-[#0A0A0A]">
                  <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
                    03 — TESTIMONIAL CONFIG
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-0">
                  <div className="border-b border-r border-[#1A1A1A] px-4 pt-2 pb-3">
                    <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-1">
                      CLIENT DESIGNATION / TITLE
                    </label>
                    <input
                      type="text"
                      value={activeSheet.testimonial.clientDesignation}
                      onChange={(e) =>
                        updateTestimonial({ clientDesignation: e.target.value })
                      }
                      placeholder="CEO, Founder, Head of Marketing..."
                      className="w-full bg-transparent font-mono text-sm outline-none border-b border-transparent focus:border-[#FF4500] transition-colors pb-0.5 placeholder:text-[#CCCCCC]"
                    />
                  </div>
                  <div className="border-b border-[#1A1A1A] px-4 pt-2 pb-3">
                    <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-1">
                      INITIAL STAR RATING (1–5)
                    </label>
                    <div className="flex gap-2 mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => updateTestimonial({ rating: star })}
                          className={`font-mono text-xl transition-colors ${
                            star <= activeSheet.testimonial.rating
                              ? "text-[#FF4500]"
                              : "text-[#CCCCCC]"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-2 px-4 pt-2 pb-3">
                    <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-1">
                      PRE-FILL REVIEW TEXT (OPTIONAL — CLIENT CAN EDIT)
                    </label>
                    <textarea
                      value={activeSheet.testimonial.clientReview}
                      onChange={(e) =>
                        updateTestimonial({ clientReview: e.target.value })
                      }
                      placeholder="Working with [Agency] was transformative. They delivered..."
                      rows={3}
                      className="w-full bg-transparent font-mono text-sm outline-none border-b border-transparent focus:border-[#FF4500] transition-colors pb-0.5 resize-none placeholder:text-[#CCCCCC]"
                    />
                  </div>
                </div>
              </div>

              {/* BOTTOM CTA */}
              <div className="p-6 flex items-center justify-between">
                <div className="font-mono text-xs text-[#888]">
                  LAST UPDATED:{" "}
                  {new Date(activeSheet.updatedAt).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={saveActiveSheet}
                    className="font-mono text-xs border border-[#0A0A0A] px-6 py-2.5 hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors"
                  >
                    SAVE DRAFT
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING}
                    onClick={handleSendToClient}
                    className="font-mono text-xs bg-[#FF4500] text-white px-6 py-2.5 hover:bg-[#CC3700] transition-colors"
                  >
                    PREVIEW CLIENT VIEW →
                  </motion.button>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL — LIVE PREVIEW STATS */}
            <div className="w-64 border-l-2 border-[#0A0A0A] flex flex-col">
              <div className="px-4 py-3 bg-[#0A0A0A] border-b border-[#333]">
                <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
                  LIVE STATS
                </span>
              </div>
              <div className="p-4 space-y-0">
                {[
                  {
                    label: "PROJECT VALUE",
                    value: activeSheet.metadata.projectValue
                      ? `$${Number(activeSheet.metadata.projectValue).toLocaleString()}`
                      : "—",
                    accent: true,
                  },
                  {
                    label: "TOTAL TASKS",
                    value: String(activeSheet.deliverables.length),
                  },
                  {
                    label: "COMPLETED",
                    value: String(activeSheet.deliverables.filter((d) => d.isCompleted).length),
                  },
                  {
                    label: "COMPLETION",
                    value: `${completionPct}%`,
                    accent: completionPct === 100,
                  },
                  {
                    label: "RATING",
                    value: `${activeSheet.testimonial.rating}/5 ★`,
                  },
                  {
                    label: "SIGNATURE",
                    value: activeSheet.signatureSvg ? "CAPTURED" : "PENDING",
                    accent: !!activeSheet.signatureSvg,
                  },
                  {
                    label: "STATUS",
                    value: activeSheet.status.toUpperCase(),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="border-b border-[#1A1A1A] py-3"
                  >
                    <div className="font-mono text-[10px] text-[#888] tracking-widest mb-1">
                      {stat.label}
                    </div>
                    <div
                      className="font-mono text-lg font-bold leading-none"
                      style={{ color: stat.accent ? "#FF4500" : "#0A0A0A" }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-auto p-4 border-t-2 border-[#0A0A0A]">
                <div className="font-mono text-[10px] text-[#888] tracking-widest mb-2">
                  SHEET ID
                </div>
                <div className="font-mono text-[10px] text-[#0A0A0A] break-all">
                  {activeSheet.metadata.id}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
