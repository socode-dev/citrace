import { z } from "zod";

const BboxSchema = z
  .tuple([z.number(), z.number(), z.number(), z.number()])
  .refine(([x0, y0, x1, y1]) => x0 < x1 && y0 < y1, {
    message: "bbox must have positive width and height",
  });

export const CandidateAmountEvidenceSchema = z.object({
  candidateId: z.string().min(1),
  amountNgn: z.number().nonnegative(),
  bbox: BboxSchema,
  distanceFromDescriptionBaselinePt: z.number().nullable(),
  evidencePdfPath: z.string().min(1),
  evidencePdfPageNumber: z.number().int().positive(),
});

export const ExtractionReviewEntrySchema = z.object({
  reviewId: z.string().min(1),
  pageNumber: z.number().int().positive(),
  reason: z.string().min(1),

  // Not present on every review entry.
  projectCode: z.string().optional(),
  description: z.string().optional(),
  candidate2026AmountsNgn: z.array(z.number().nonnegative()).optional(),
  candidate2026AmountEvidence: z.array(CandidateAmountEvidenceSchema).optional(),
  detectedLayout: z.string().optional(),
});

export type CandidateAmountEvidence = z.infer<typeof CandidateAmountEvidenceSchema>;

export type ExtractionReviewEntry = z.infer<typeof ExtractionReviewEntrySchema>;
