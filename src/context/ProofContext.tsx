"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { ProofSheetSchema, DeliverableItem, ProjectMetadata, TestimonialData } from "@/types/proof";

type ViewMode = "dashboard" | "client";

interface ProofContextType {
  sheets: ProofSheetSchema[];
  activeSheet: ProofSheetSchema | null;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  createNewSheet: () => void;
  updateMetadata: (metadata: Partial<ProjectMetadata>) => void;
  addDeliverable: (task: string) => void;
  removeDeliverable: (id: string) => void;
  toggleDeliverable: (id: string) => void;
  updateTestimonial: (testimonial: Partial<TestimonialData>) => void;
  setSignature: (svg: string) => void;
  saveActiveSheet: () => void;
  loadSheet: (id: string) => void;
  deleteSheet: (id: string) => void;
  setActiveSheetStatus: (status: ProofSheetSchema["status"]) => void;
}

const ProofContext = createContext<ProofContextType | null>(null);

const STORAGE_KEY = "proof_sheet_data_v1";
const ACTIVE_KEY = "proof_sheet_active_v1";

function generateId(): string {
  return `ps_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptySheet(): ProofSheetSchema {
  const now = new Date().toISOString();
  return {
    metadata: {
      id: generateId(),
      agencyName: "",
      clientName: "",
      projectName: "",
      projectValue: "",
      dateClosed: new Date().toISOString().split("T")[0],
    },
    deliverables: [],
    testimonial: {
      clientReview: "",
      rating: 5,
      clientDesignation: "",
    },
    signatureSvg: "",
    status: "draft",
    createdAt: now,
    updatedAt: now,
  };
}

export function ProofProvider({ children }: { children: ReactNode }) {
  const [sheets, setSheets] = useState<ProofSheetSchema[]>([]);
  const [activeSheet, setActiveSheet] = useState<ProofSheetSchema | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("dashboard");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ProofSheetSchema[];
        setSheets(parsed);
      }
      const storedActive = localStorage.getItem(ACTIVE_KEY);
      if (storedActive) {
        const parsedActive = JSON.parse(storedActive) as ProofSheetSchema;
        setActiveSheet(parsedActive);
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
  }, [sheets, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (activeSheet) {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(activeSheet));
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  }, [activeSheet, hydrated]);

  const createNewSheet = useCallback(() => {
    const newSheet = createEmptySheet();
    setActiveSheet(newSheet);
    setViewMode("dashboard");
  }, []);

  const updateMetadata = useCallback((metadata: Partial<ProjectMetadata>) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        metadata: { ...prev.metadata, ...metadata },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const addDeliverable = useCallback((task: string) => {
    if (!task.trim()) return;
    const newItem: DeliverableItem = {
      id: generateId(),
      task: task.trim(),
      isCompleted: false,
    };
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: [...prev.deliverables, newItem],
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const removeDeliverable = useCallback((id: string) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.filter((d) => d.id !== id),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const toggleDeliverable = useCallback((id: string) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id ? { ...d, isCompleted: !d.isCompleted } : d
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateTestimonial = useCallback((testimonial: Partial<TestimonialData>) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        testimonial: { ...prev.testimonial, ...testimonial },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setSignature = useCallback((svg: string) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        signatureSvg: svg,
        status: "signed",
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveActiveSheet = useCallback(() => {
    if (!activeSheet) return;
    setSheets((prev) => {
      const idx = prev.findIndex((s) => s.metadata.id === activeSheet.metadata.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = activeSheet;
        return updated;
      }
      return [activeSheet, ...prev];
    });
  }, [activeSheet]);

  const loadSheet = useCallback((id: string) => {
    const found = sheets.find((s) => s.metadata.id === id);
    if (found) {
      setActiveSheet({ ...found });
      setViewMode("dashboard");
    }
  }, [sheets]);

  const deleteSheet = useCallback((id: string) => {
    setSheets((prev) => prev.filter((s) => s.metadata.id !== id));
    setActiveSheet((prev) => {
      if (prev?.metadata.id === id) return null;
      return prev;
    });
  }, []);

  const setActiveSheetStatus = useCallback((status: ProofSheetSchema["status"]) => {
    setActiveSheet((prev) => {
      if (!prev) return prev;
      return { ...prev, status, updatedAt: new Date().toISOString() };
    });
  }, []);

  return (
    <ProofContext.Provider
      value={{
        sheets,
        activeSheet,
        viewMode,
        setViewMode,
        createNewSheet,
        updateMetadata,
        addDeliverable,
        removeDeliverable,
        toggleDeliverable,
        updateTestimonial,
        setSignature,
        saveActiveSheet,
        loadSheet,
        deleteSheet,
        setActiveSheetStatus,
      }}
    >
      {children}
    </ProofContext.Provider>
  );
}

export function useProof(): ProofContextType {
  const ctx = useContext(ProofContext);
  if (!ctx) throw new Error("useProof must be used within ProofProvider");
  return ctx;
}
