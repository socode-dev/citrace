import { z } from "zod";

export const EvidenceAnchorSchema = z.object({
  documentId: z.string().min(1),
  pageNumber: z.number().int().positive(),
  bbox: z
    .tuple([z.number(), z.number(), z.number(), z.number()])
    .refine(([x0, y0, x1, y1]) => x0 < x1 && y0 < y1, {
      message: "bbox must have positive width and height",
    }),
  cropPath: z.string().min(1),
});

export const BudgetLineItemSchema = z.object({
  id: z.string().min(1),
  ministry: z.string().min(1),
  subHead: z.string().min(1),
  description: z.string().min(1),
  amountNgn: z.number().nonnegative(),
  verificationStatus: z.enum(["machine_extracted", "human_verified"]),
  anchor: EvidenceAnchorSchema,
});

export const AnomalySignalSchema = z.object({
  id: z.string().min(1),
  ruleType: z.enum(["duplicate_allocation", "vague_lump_sum", "cross_agency_outlier"]),
  severity: z.enum(["low", "medium", "high"]),
  title: z.string().min(1),
  plainSummary: z.string().min(1),
  isFallbackSummary: z.boolean(),
  metrics: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
  primaryLine: BudgetLineItemSchema,
  relatedLineIds: z.array(z.string()),
  verifiedByHuman: z.boolean(),
});

export const BudgetCatalogEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  jurisdiction: z.string().min(1),
  fiscalYear: z.number().int().min(2000),
  status: z.enum(["indexed", "queued"]),
  sourceUrl: z.url(),
  lineCount: z.number().int().nonnegative(),
  anomalyCount: z.number().int().nonnegative(),
});

export const BudgetDatasetManifestSchema = z.object({
  manifestVersion: z.literal(1),
  datasetId: z.string().min(1),
  datasetVersion: z.string().min(1),
  title: z.string().min(1),
  jurisdiction: z.string().min(1),
  fiscalYear: z.number().int().min(2000),
  status: z.enum(["indexed", "queued"]),
  source: z.object({
    title: z.string().min(1),
    publisher: z.string().min(1),
    sourceUrl: z.url(),
    sourcePublishedAt: z.string().nullable(),
    retrievedAt: z.string().nullable(),
    retrievalDateNote: z.string(),
    filename: z.string().min(1),
    sha256: z.string().min(1),
    sizeBytes: z.number().int().nonnegative(),
    pageCount: z.number().int().positive(),
  }),
  generatedAt: z.string().min(1),
  indexerVersion: z.string().min(1),
  lineCount: z.number().int().nonnegative(),
  reviewEntryCount: z.number().int().nonnegative(),
  candidateAmountCount: z.number().int().nonnegative(),
  anomalyCount: z.number().int().nonnegative().nullable(),
  limitations: z.array(z.string()),
});

export const CandidateAmountEvidenceSchema = z.object({
  candidateId: z.string().min(1),
  amountNgn: z.number().nonnegative(),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  distanceFromDescriptionBaselinePt: z.number().nullable(),
  evidencePdfPath: z.string().min(1),
  evidencePdfPageNumber: z.number().int().positive(),
});

export const ExtractionReviewEntrySchema = z.object({
  reviewId: z.string().min(1),
  pageNumber: z.number().int().positive(),
  projectCode: z.string(),
  projectCodeY0Pt: z.number().nullable(),
  description: z.string(),
  economicClassification: z.string().nullable(),
  functionClassification: z.string().nullable(),
  candidate2026AmountsNgn: z.array(z.number().nonnegative()),
  reason: z.string().min(1),
  descriptionBaselineY0Pt: z.number().nullable(),
  candidate2026AmountEvidence: z.array(CandidateAmountEvidenceSchema),
});

export type EvidenceAnchor = z.infer<typeof EvidenceAnchorSchema>;
export type BudgetLineItem = z.infer<typeof BudgetLineItemSchema>;
export type AnomalySignal = z.infer<typeof AnomalySignalSchema>;
export type BudgetCatalogEntry = z.infer<typeof BudgetCatalogEntrySchema>;
export type BudgetDatasetManifest = z.infer<typeof BudgetDatasetManifestSchema>;
export type CandidateAmountEvidence = z.infer<typeof CandidateAmountEvidenceSchema>;
export type ExtractionReviewEntry = z.infer<typeof ExtractionReviewEntrySchema>;
