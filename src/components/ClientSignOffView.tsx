"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useProof } from "@/context/ProofContext";
import ExportPreview from "./ExportPreview";

const SPRING = { type: "spring" as const, stiffness: 400, damping: 25 };

interface Point {
  x: number;
  y: number;
  pressure: number;
  time: number;
}

function StrikeThroughLine({ animate }: { animate: boolean }) {
  return (
    <AnimatePresence>
      {animate && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 10 }}
        >
          <motion.line
            x1="0"
            y1="50%"
            x2="100%"
            y2="50%"
            stroke="#FF4500"
            strokeWidth="1.5"
            strokeLinecap="square"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            style={{
              filter: "none",
              strokeDasharray: "1",
              strokeDashoffset: "0",
            }}
          />
          {/* secondary scribble */}
          <motion.path
            d={`M 2,48% Q 30%,52% 60%,47% T 98%,51%`}
            fill="none"
            stroke="#FF4500"
            strokeWidth="0.75"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.5 }}
            animate={{ pathLength: 1, opacity: 0.5 }}
            transition={{ duration: 0.45, ease: "easeOut", delay: 0.05 }}
          />
        </svg>
      )}
    </AnimatePresence>
  );
}

export default function ClientSignOffView() {
  const {
    activeSheet,
    toggleDeliverable,
    updateTestimonial,
    setSignature,
    saveActiveSheet,
    setViewMode,
  } = useProof();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [showExport, setShowExport] = useState(false);
  const [allComplete, setAllComplete] = useState(false);
  const lastPointRef = useRef<Point | null>(null);

  useEffect(() => {
    if (!activeSheet) return;
    const all =
      activeSheet.deliverables.length > 0 &&
      activeSheet.deliverables.every((d) => d.isCompleted);
    setAllComplete(all);
  }, [activeSheet]);

  // Canvas setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#F9F9F6";
    ctx.fillRect(0, 0, rect.width, rect.height);
  }, [showExport]);

  function getPos(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure || 0.5,
      time: Date.now(),
    };
  }

  function drawStroke(from: Point, to: Point, ctx: CanvasRenderingContext2D) {
    const velocity = Math.sqrt(
      Math.pow(to.x - from.x, 2) + Math.pow(to.y - from.y, 2)
    );
    const timeDelta = Math.max(to.time - from.time, 1);
    const speed = velocity / timeDelta;
    const width = Math.max(0.8, Math.min(3.5, 2.5 * to.pressure - speed * 0.8));

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = "#0A0A0A";
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = getPos(e);
    setIsDrawing(true);
    lastPointRef.current = p;
    setPoints([p]);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const p = getPos(e);
    if (lastPointRef.current) {
      drawStroke(lastPointRef.current, p, ctx);
    }
    lastPointRef.current = p;
    setPoints((prev) => [...prev, p]);
  }

  function handlePointerUp() {
    setIsDrawing(false);
    lastPointRef.current = null;
    setHasSignature(true);
  }

  const captureSignature = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const svgData = canvas.toDataURL("image/png");
    setSignature(svgData);
    saveActiveSheet();
    setShowExport(true);
  }, [setSignature, saveActiveSheet]);

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width * dpr, rect.height * dpr);
    ctx.fillStyle = "#F9F9F6";
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHasSignature(false);
    setPoints([]);
  }

  if (!activeSheet) {
    return (
      <div className="min-h-screen bg-[#F9F9F6] flex items-center justify-center">
        <div className="text-center">
          <p className="font-mono text-sm text-[#888]">NO ACTIVE SHEET</p>
          <button
            onClick={() => setViewMode("dashboard")}
            className="mt-4 font-mono text-xs border border-[#0A0A0A] px-6 py-2 hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors"
          >
            ← BACK TO DASHBOARD
          </button>
        </div>
      </div>
    );
  }

  if (showExport) {
    return <ExportPreview onBack={() => setShowExport(false)} />;
  }

  const { metadata, deliverables, testimonial } = activeSheet;
  const completedCount = deliverables.filter((d) => d.isCompleted).length;
  const totalCount = deliverables.length;

  return (
    <div className="min-h-screen bg-[#F9F9F6] text-[#0A0A0A]">
      {/* TOP NAVIGATION */}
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
          <span className="font-mono text-xs text-[#888]">
            CLIENT SIGN-OFF PORTAL — {metadata.clientName?.toUpperCase() || "CLIENT"} ×{" "}
            {metadata.agencyName?.toUpperCase() || "AGENCY"}
          </span>
        </div>
        <button
          onClick={() => setViewMode("dashboard")}
          className="px-6 border-l-2 border-[#0A0A0A] font-mono text-xs hover:bg-[#0A0A0A] hover:text-[#F9F9F6] transition-colors"
        >
          ← ADMIN VIEW
        </button>
      </div>

      {/* HERO SECTION */}
      <div className="border-b-2 border-[#0A0A0A] grid grid-cols-3">
        <div className="col-span-2 border-r-2 border-[#0A0A0A] p-8">
          <div className="font-mono text-xs text-[#888] tracking-widest mb-3">
            PROJECT CLOSURE CERTIFICATE
          </div>
          <h1
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-5xl tracking-tighter leading-none mb-4"
          >
            {metadata.projectName || "PROJECT NAME"}
          </h1>
          <div className="flex items-center gap-6 font-mono text-xs text-[#888]">
            <span>CLIENT: <strong className="text-[#0A0A0A]">{metadata.clientName}</strong></span>
            <span>AGENCY: <strong className="text-[#0A0A0A]">{metadata.agencyName}</strong></span>
            <span>DATE: <strong className="text-[#0A0A0A]">{metadata.dateClosed}</strong></span>
          </div>
        </div>
        <div className="p-8 flex flex-col justify-center items-center border-0">
          <div className="font-mono text-[10px] text-[#888] tracking-widest mb-2">
            TOTAL PROJECT VALUE
          </div>
          <div
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-5xl tracking-tighter text-[#FF4500] leading-none"
          >
            {metadata.projectValue ? `$${Number(metadata.projectValue).toLocaleString()}` : "$—"}
          </div>
          <div className="mt-4 font-mono text-xs text-[#888]">
            {completedCount}/{totalCount} DELIVERED
          </div>
          {/* Progress ring substitute — block bar */}
          <div className="mt-3 w-full h-1 bg-[#E0E0DC]">
            <motion.div
              className="h-full bg-[#FF4500]"
              initial={{ width: 0 }}
              animate={{
                width: totalCount ? `${(completedCount / totalCount) * 100}%` : "0%",
              }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-b-2 border-[#0A0A0A]" style={{ minHeight: "60vh" }}>
        {/* LEFT: DELIVERABLES CHECKLIST */}
        <div className="border-r-2 border-[#0A0A0A]">
          <div className="px-6 py-3 border-b border-[#0A0A0A] bg-[#0A0A0A]">
            <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
              DELIVERABLES — PLEASE VERIFY & CHECK ALL ITEMS
            </span>
          </div>
          <div>
            {deliverables.length === 0 && (
              <div className="p-8 font-mono text-xs text-[#888] text-center">
                NO DELIVERABLES CONFIGURED.
              </div>
            )}
            {deliverables.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: idx * 0.05 }}
                className="relative border-b border-[#1A1A1A] flex items-center cursor-pointer group overflow-hidden"
                onClick={() => toggleDeliverable(item.id)}
              >
                <StrikeThroughLine animate={item.isCompleted} />
                <motion.div
                  className="flex items-stretch w-full"
                  animate={{ opacity: item.isCompleted ? 0.65 : 1 }}
                  transition={SPRING}
                >
                  <div
                    className={`border-r border-[#1A1A1A] px-5 py-4 flex items-center justify-center transition-colors ${
                      item.isCompleted ? "bg-[#FF4500]" : "group-hover:bg-[#F0F0EC]"
                    }`}
                  >
                    <motion.div
                      animate={{
                        scale: item.isCompleted ? [1, 1.3, 1] : 1,
                        rotate: item.isCompleted ? [0, 10, 0] : 0,
                      }}
                      transition={SPRING}
                      className={`w-5 h-5 border-2 flex items-center justify-center ${
                        item.isCompleted
                          ? "border-white"
                          : "border-[#888] group-hover:border-[#FF4500]"
                      }`}
                    >
                      {item.isCompleted && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={SPRING}
                          className="text-white text-xs leading-none font-bold"
                        >
                          ✓
                        </motion.span>
                      )}
                    </motion.div>
                  </div>
                  <div className="flex-1 px-5 py-4">
                    <span className="font-mono text-xs">{item.task}</span>
                  </div>
                  <div className="px-4 flex items-center">
                    <span
                      className="font-mono text-[10px] tracking-widest"
                      style={{ color: item.isCompleted ? "#FF4500" : "#CCCCCC" }}
                    >
                      {item.isCompleted ? "VERIFIED" : "PENDING"}
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            ))}
          </div>

          {allComplete && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING}
              className="m-4 p-4 border-2 border-[#FF4500] bg-[#FF4500]"
            >
              <div
                style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
                className="text-xl tracking-tighter text-white leading-none"
              >
                ALL DELIVERABLES VERIFIED.
              </div>
              <div className="font-mono text-xs text-white/80 mt-1">
                SCROLL DOWN TO SIGN OFF AND EXPORT YOUR CERTIFICATE.
              </div>
            </motion.div>
          )}
        </div>

        {/* RIGHT: TESTIMONIAL */}
        <div className="flex flex-col">
          <div className="px-6 py-3 border-b border-[#0A0A0A] bg-[#0A0A0A]">
            <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
              YOUR EXPERIENCE — WRITE YOUR REVIEW
            </span>
          </div>
          <div className="p-6 flex-1 flex flex-col gap-4">
            <div>
              <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-2">
                STAR RATING
              </label>
              <div className="flex gap-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                    transition={SPRING}
                    onClick={() => updateTestimonial({ rating: star })}
                    className="text-3xl transition-colors"
                    style={{
                      color:
                        star <= testimonial.rating ? "#FF4500" : "#CCCCCC",
                    }}
                  >
                    ★
                  </motion.button>
                ))}
                <span className="font-mono text-2xl font-bold text-[#FF4500] ml-2">
                  {testimonial.rating}/5
                </span>
              </div>
            </div>
            <div className="flex-1 flex flex-col">
              <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-2">
                YOUR REVIEW / TESTIMONIAL
              </label>
              <textarea
                value={testimonial.clientReview}
                onChange={(e) => updateTestimonial({ clientReview: e.target.value })}
                placeholder="Describe your experience working with this agency. What were the results? Would you recommend them?"
                className="flex-1 w-full bg-[#F2F2EE] border border-[#1A1A1A] p-4 font-mono text-sm outline-none focus:border-[#FF4500] transition-colors resize-none placeholder:text-[#CCCCCC]"
                rows={6}
              />
            </div>
            <div>
              <label className="font-mono text-[10px] text-[#888] tracking-widest block mb-2">
                YOUR TITLE / DESIGNATION
              </label>
              <input
                type="text"
                value={testimonial.clientDesignation}
                onChange={(e) =>
                  updateTestimonial({ clientDesignation: e.target.value })
                }
                placeholder="CEO, Founder, Marketing Director..."
                className="w-full bg-transparent border-b-2 border-[#1A1A1A] py-2 font-mono text-sm outline-none focus:border-[#FF4500] transition-colors placeholder:text-[#CCCCCC]"
              />
            </div>
            {testimonial.clientReview && (
              <div className="border-l-4 border-[#FF4500] pl-4 py-2">
                <div className="font-mono text-xs text-[#888] tracking-widest mb-1">
                  PREVIEW
                </div>
                <p className="font-mono text-sm italic leading-relaxed">
                  "{testimonial.clientReview}"
                </p>
                <p className="font-mono text-xs text-[#888] mt-2">
                  — {metadata.clientName}, {testimonial.clientDesignation}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SIGNATURE SECTION */}
      <div className="border-b-2 border-[#0A0A0A]">
        <div className="px-6 py-3 bg-[#0A0A0A] border-b border-[#333]">
          <span className="font-mono text-xs text-[#F9F9F6] tracking-widest">
            CLIENT SIGNATURE — DRAW YOUR SIGNATURE BELOW TO FINALIZE APPROVAL
          </span>
        </div>
        <div className="grid grid-cols-3">
          <div className="col-span-2 border-r-2 border-[#0A0A0A]">
            <div className="relative" style={{ height: "180px" }}>
              <canvas
                ref={canvasRef}
                className="w-full h-full cursor-crosshair touch-none"
                style={{ height: "180px", display: "block" }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
              />
              {!hasSignature && !isDrawing && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="font-mono text-xs text-[#CCCCCC] tracking-widest">
                    SIGN HERE WITH MOUSE OR FINGER
                  </span>
                </div>
              )}
            </div>
            <div className="border-t border-[#1A1A1A] px-4 py-2 flex items-center justify-between">
              <div className="font-mono text-[10px] text-[#888]">
                {metadata.clientName || "CLIENT"} — {new Date().toLocaleDateString()}
              </div>
              <button
                onClick={clearCanvas}
                className="font-mono text-[10px] text-[#888] hover:text-red-600 transition-colors tracking-widest"
              >
                CLEAR SIGNATURE
              </button>
            </div>
          </div>
          <div className="p-6 flex flex-col justify-center items-center gap-4">
            <div className="font-mono text-xs text-[#888] text-center leading-relaxed">
              BY SIGNING, {metadata.clientName?.toUpperCase() || "THE CLIENT"} CONFIRMS ALL
              DELIVERABLES HAVE BEEN REVIEWED AND APPROVED.
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING}
              onClick={captureSignature}
              disabled={!hasSignature || !allComplete}
              className={`w-full font-mono text-xs py-4 tracking-widest transition-colors ${
                hasSignature && allComplete
                  ? "bg-[#FF4500] text-white hover:bg-[#CC3700] cursor-pointer"
                  : "bg-[#E0E0DC] text-[#888] cursor-not-allowed"
              }`}
            >
              {!allComplete
                ? "COMPLETE ALL TASKS FIRST"
                : !hasSignature
                ? "SIGNATURE REQUIRED"
                : "SIGN OFF & EXPORT →"}
            </motion.button>
            {(!allComplete || !hasSignature) && (
              <div className="font-mono text-[10px] text-[#888] text-center">
                {!allComplete && `${totalCount - completedCount} TASK(S) REMAINING`}
                {allComplete && !hasSignature && "DRAW YOUR SIGNATURE ABOVE"}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="font-mono text-[10px] text-[#888]">
          PROOF//SHEET — PROFESSIONAL PROJECT CLOSURE SYSTEM
        </div>
        <div className="font-mono text-[10px] text-[#888]">
          SHEET ID: {metadata.id}
        </div>
      </div>
    </div>
  );
}
