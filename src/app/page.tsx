"use client";

import React, { useEffect, useState } from "react";
import { ProofProvider, useProof } from "@/context/ProofContext";
import DashboardView from "@/components/DashboardView";
import ClientSignOffView from "@/components/ClientSignOffView";

function AppContent() {
  const { viewMode } = useProof();

  return (
    <>
      {viewMode === "dashboard" && <DashboardView />}
      {viewMode === "client" && <ClientSignOffView />}
    </>
  );
}

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#F9F9F6] flex items-center justify-center">
        <div className="text-center">
          <div
            style={{ fontFamily: "Impact, Arial Black, sans-serif" }}
            className="text-4xl tracking-tighter text-[#0A0A0A] leading-none mb-3"
          >
            PROOF//SHEET
          </div>
          <div className="font-mono text-xs text-[#888] tracking-widest">
            LOADING WORKSPACE...
          </div>
          <div className="mt-4 w-48 h-0.5 bg-[#E0E0DC] mx-auto overflow-hidden">
            <div
              className="h-full bg-[#FF4500] animate-pulse"
              style={{ width: "60%" }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProofProvider>
      <AppContent />
    </ProofProvider>
  );
}
