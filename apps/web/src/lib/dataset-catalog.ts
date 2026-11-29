import {
  BudgetDatasetManifestSchema,
  BudgetLineItemSchema,
  type BudgetDatasetManifest,
  type BudgetLineItem,
} from "@citrace/contracts";
import { ExtractionReviewEntrySchema, type ExtractionReviewEntry } from "./extraction-review";
import candidateEvidencePdfUrl from "@citrace/datasets/oyo-2026/review/candidate-evidence.pdf?url";
import reviewData from "@citrace/datasets/oyo-2026/review.json";

export interface CatalogItem {
  id: string;
  title: string;
  jurisdiction: string;
  fiscalYear: number;
  status: "indexed" | "queued";
  sourceUrl: string | null;
  lineCount: number | null;
  reviewEntryCount: number | null;
  candidateAmountCount: number | null;
  anomalyCount: number | null;
  note: string;
  manifest?: BudgetDatasetManifest;
}

const QUEUED_ITEMS: CatalogItem[] = [
  {
    id: "federal-health-2026",
    title: "Federal Health Budget",
    jurisdiction: "Federal Government of Nigeria",
    fiscalYear: 2026,
    status: "queued",
    sourceUrl: null,
    lineCount: null,
    reviewEntryCount: null,
    candidateAmountCount: null,
    anomalyCount: null,
    note: "Illustrative queue entry. This dataset has not been indexed.",
  },
  {
    id: "lagos-2026",
    title: "Lagos State Budget",
    jurisdiction: "Lagos State, Nigeria",
    fiscalYear: 2026,
    status: "queued",
    sourceUrl: null,
    lineCount: null,
    reviewEntryCount: null,
    candidateAmountCount: null,
    anomalyCount: null,
    note: "Illustrative queue entry. This dataset has not been indexed.",
  },
];

function catalogItemFromManifest(manifest: BudgetDatasetManifest): CatalogItem {
  return {
    id: manifest.datasetId,
    title: manifest.title,
    jurisdiction: manifest.jurisdiction,
    fiscalYear: manifest.fiscalYear,
    status: manifest.status,
    sourceUrl: manifest.source.sourceUrl,
    lineCount: manifest.lineCount,
    reviewEntryCount: manifest.reviewEntryCount,
    candidateAmountCount: manifest.candidateAmountCount,
    anomalyCount: manifest.anomalyCount,
    note: "Extracted lines have not been human-verified.",
    manifest,
  };
}

export async function loadCatalog(): Promise<CatalogItem[]> {
  const manifestModule = await import("@citrace/datasets/oyo-2026/manifest.json");
  const result = BudgetDatasetManifestSchema.safeParse(manifestModule.default);

  if (!result.success) {
    const detail = result.error.issues[0]?.message ?? "Invalid manifest data.";
    throw new Error(`Could not load the Oyo 2026 manifest: ${detail}`);
  }

  return [catalogItemFromManifest(result.data), ...QUEUED_ITEMS];
}

export async function loadOyoBudgetLines(): Promise<BudgetLineItem[]> {
  const linesModule = await import("@citrace/datasets/oyo-2026/lines.json");
  const result = BudgetLineItemSchema.array().safeParse(linesModule.default);

  if (!result.success) {
    const detail = result.error.issues[0]?.message ?? "Invalid line data.";
    throw new Error(`Could not load Oyo 2026 lines: ${detail}`);
  }

  return result.data;
}

export async function loadOyoExtractionReviews(): Promise<ExtractionReviewEntry[]> {
  const result = ExtractionReviewEntrySchema.array().safeParse(reviewData);

  if (!result.success) {
    const detail = result.error.issues[0]?.message ?? "Invalid review data.";
    throw new Error(`Could not load Oyo 2026 review entries: ${detail}`);
  }

  return result.data;
}

export { candidateEvidencePdfUrl };
