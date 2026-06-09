export interface DeliverableItem {
  id: string;
  task: string;
  isCompleted: boolean;
}

export interface ProjectMetadata {
  id: string;
  agencyName: string;
  clientName: string;
  projectName: string;
  projectValue: string;
  dateClosed: string;
}

export interface TestimonialData {
  clientReview: string;
  rating: number;
  clientDesignation: string;
}

export interface ProofSheetSchema {
  metadata: ProjectMetadata;
  deliverables: DeliverableItem[];
  testimonial: TestimonialData;
  signatureSvg: string;
  status: "draft" | "sent" | "signed" | "exported";
  createdAt: string;
  updatedAt: string;
}
