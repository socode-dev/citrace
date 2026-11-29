import type { AnomalySignal, BudgetLineItem } from "@citrace/contracts";
import {
  detectCrossAgencyOutliers,
  detectDuplicateAllocations,
  detectVagueLumpSums,
} from "@citrace/signals";

export const ruleLabels: Record<AnomalySignal["ruleType"], string> = {
  duplicate_allocation: "Same amount and similar description",
  vague_lump_sum: "Large amount with a broad description",
  cross_agency_outlier: "Amount is higher than similar items",
};

export const ruleExplanations: Record<AnomalySignal["ruleType"], string> = {
  duplicate_allocation:
    "These budget lines have the same amount and similar wording. They may fund separate work, so check both descriptions and their source pages.",
  vague_lump_sum:
    "This line uses a broad description and does not list a quantity. The source may contain more detail, so check the cited page before drawing a conclusion.",
  cross_agency_outlier:
    "The listed cost per item is much higher than similar items in other agencies. Different models or specifications may explain the difference.",
};

export const getSignals = (lines: BudgetLineItem[]): AnomalySignal[] => [
  ...detectDuplicateAllocations(lines),
  ...detectVagueLumpSums(lines),
  ...detectCrossAgencyOutliers(lines),
];

export const formatNgn = (amount: number): string =>
  `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

export const formatMetricLabel = (key: string): string =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/Ngn/g, "NGN")
    .replace(/^./, (letter) => letter.toUpperCase());

export const formatMetricValue = (value: number | string | boolean): string => {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString("en-NG");
  return value.replaceAll("_", " ");
};
