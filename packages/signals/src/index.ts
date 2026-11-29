import type { AnomalySignal, BudgetLineItem } from "@citrace/contracts";

const DUPLICATE_SIMILARITY_THRESHOLD = 0.82;
const VAGUE_LUMP_SUM_THRESHOLD_NGN = 50_000_000;
const OUTLIER_MULTIPLIER = 2.5;
const MIN_OUTLIER_COMPARABLE_LINES = 3;

function normalize(text: string): string {
  return text
    .toLocaleLowerCase("en")
    .replace(/[₦,.;:/()[\]_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function normalizeWord(word: string): string {
  if (word.endsWith("ies") && word.length > 4) {
    return `${word.slice(0, -3)}y`;
  }

  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    return word.slice(0, -1);
  }

  return word;
}

function words(text: string): Set<string> {
  return new Set(normalize(text).split(" ").filter(Boolean).map(normalizeWord));
}

function jaccardSimilarity(left: string, right: string): number {
  const a = words(left);
  const b = words(right);
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 1;

  let intersection = 0;
  for (const word of a) {
    if (b.has(word)) intersection += 1;
  }

  return intersection / union.size;
}

function signalId(rule: string, ...ids: string[]): string {
  return `${rule}:${ids.map(encodeURIComponent).join(":")}`;
}

function makeSignal(
  input: Omit<AnomalySignal, "verifiedByHuman" | "isFallbackSummary">,
): AnomalySignal {
  return {
    ...input,
    verifiedByHuman: false,
    isFallbackSummary: true,
  };
}

export function detectDuplicateAllocations(lines: BudgetLineItem[]): AnomalySignal[] {
  const signals: AnomalySignal[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const left = lines[i];
    if (!left) continue;

    for (let j = i + 1; j < lines.length; j += 1) {
      const right = lines[j];
      if (!right || left.amountNgn <= 0 || left.amountNgn !== right.amountNgn) continue;

      const acrossUnits =
        normalize(left.ministry) !== normalize(right.ministry) ||
        normalize(left.subHead) !== normalize(right.subHead);

      if (
        !acrossUnits ||
        jaccardSimilarity(left.description, right.description) < DUPLICATE_SIMILARITY_THRESHOLD
      ) {
        continue;
      }

      signals.push(
        makeSignal({
          id: signalId("duplicate_allocation", left.id, right.id),
          ruleType: "duplicate_allocation",
          severity: "medium",
          title: "Matching allocation appears in multiple budget lines",
          plainSummary:
            `These lines have the same amount of ₦${left.amountNgn.toLocaleString("en-NG")} ` +
            "and similar descriptions. Check whether they fund separate work.",
          metrics: {
            amountNgn: left.amountNgn,
            descriptionSimilarity: Number(
              jaccardSimilarity(left.description, right.description).toFixed(3),
            ),
          },
          primaryLine: left,
          relatedLineIds: [right.id],
        }),
      );
    }
  }

  return signals;
}

const GENERIC_TERMS = [
  "miscellaneous",
  "general renovation",
  "consultancy",
  "logistics",
  "contingency",
] as const;

const ITEMIZED_QUANTITY_PATTERN =
  /\b\d+(?:,\d{3})*(?:\.\d+)?\s*(?:units?|nos?\.?|pieces?|pcs|sets?|km|kilomet(?:er|re)s?|sqm|sq\.?\s*m|meters?|metres?|litres?|items?|vehicles?|laptops?)\b/i;

export function detectVagueLumpSums(lines: BudgetLineItem[]): AnomalySignal[] {
  return lines.flatMap((line) => {
    const description = normalize(line.description);
    const matchingTerm = GENERIC_TERMS.find((term) => description.includes(term));

    if (
      line.amountNgn < VAGUE_LUMP_SUM_THRESHOLD_NGN ||
      !matchingTerm ||
      ITEMIZED_QUANTITY_PATTERN.test(line.description)
    ) {
      return [];
    }

    return [
      makeSignal({
        id: signalId("vague_lump_sum", line.id),
        ruleType: "vague_lump_sum",
        severity: line.amountNgn >= 250_000_000 ? "high" : "medium",
        title: "Large allocation uses a generic description",
        plainSummary:
          `This line allocates ₦${line.amountNgn.toLocaleString("en-NG")} ` +
          `to "${matchingTerm}" without a quantity or itemized unit in its description.`,
        metrics: {
          amountNgn: line.amountNgn,
          thresholdNgn: VAGUE_LUMP_SUM_THRESHOLD_NGN,
          matchedTerm: matchingTerm,
        },
        primaryLine: line,
        relatedLineIds: [],
      }),
    ];
  });
}

type ProcurementCategory = "vehicle" | "laptop" | "solar_borehole";

const PROCUREMENT_PATTERNS: Array<{
  category: ProcurementCategory;
  pattern: RegExp;
}> = [
  {
    category: "solar_borehole",
    pattern: /\bsolar\b.*\bborehole\b|\bborehole\b.*\bsolar\b/i,
  },
  { category: "laptop", pattern: /\blaptops?\b|\bnotebooks?\b/i },
  {
    category: "vehicle",
    pattern: /\bvehicles?\b|\bcars?\b|\bsuvs?\b|\bbuses?\b|\bmotorcycles?\b/i,
  },
];

function procurementCategory(line: BudgetLineItem): ProcurementCategory | undefined {
  const text = `${line.description} ${line.subHead}`;
  return PROCUREMENT_PATTERNS.find(({ pattern }) => pattern.test(text))?.category;
}

function quantityFor(line: BudgetLineItem): number | undefined {
  const text = `${line.description} ${line.subHead}`;

  // Accept explicit forms such as "qty: 12", "12 laptops", or "12 units".
  const explicit =
    text.match(/\b(?:qty|quantity)\s*[:=]?\s*(\d[\d,]*)\b/i) ??
    text.match(
      /\b(\d[\d,]*)\s+(?:units?\s+of\s+)?(?:vehicles?|cars?|suvs?|buses?|motorcycles?|laptops?|notebooks?|solar\s+boreholes?)\b/i,
    ) ??
    text.match(/\b(\d[\d,]*)\s+units?\b/i);

  if (!explicit?.[1]) return undefined;

  const quantity = Number(explicit[1].replaceAll(",", ""));
  return Number.isSafeInteger(quantity) && quantity > 0 ? quantity : undefined;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const lower = sorted[middle - 1];
  const upper = sorted[middle];

  if (sorted.length % 2 === 1) return upper ?? 0;
  return ((lower ?? 0) + (upper ?? 0)) / 2;
}

export function detectCrossAgencyOutliers(lines: BudgetLineItem[]): AnomalySignal[] {
  const grouped = new Map<
    ProcurementCategory,
    Array<{ line: BudgetLineItem; unitCostNgn: number }>
  >();

  for (const line of lines) {
    const category = procurementCategory(line);
    const quantity = quantityFor(line);
    if (!category || !quantity) continue;

    const entries = grouped.get(category) ?? [];
    entries.push({ line, unitCostNgn: line.amountNgn / quantity });
    grouped.set(category, entries);
  }

  const signals: AnomalySignal[] = [];

  for (const [category, entries] of grouped) {
    const ministries = new Set(entries.map(({ line }) => normalize(line.ministry)));

    if (entries.length < MIN_OUTLIER_COMPARABLE_LINES || ministries.size < 2) {
      continue;
    }

    const groupMedian = median(entries.map(({ unitCostNgn }) => unitCostNgn));
    if (groupMedian <= 0) continue;

    for (const entry of entries) {
      const ratio = entry.unitCostNgn / groupMedian;
      if (ratio <= OUTLIER_MULTIPLIER) continue;

      const peers = entries
        .filter(({ line }) => line.id !== entry.line.id)
        .map(({ line }) => line.id);

      signals.push(
        makeSignal({
          id: signalId("cross_agency_outlier", entry.line.id, category),
          ruleType: "cross_agency_outlier",
          severity: ratio >= 5 ? "high" : "medium",
          title: "Unit cost is high compared with similar budget lines",
          plainSummary:
            `This ${category.replaceAll("_", " ")} line implies a unit cost of ` +
            `₦${entry.unitCostNgn.toLocaleString("en-NG")}, about ${ratio.toFixed(1)}× ` +
            `the cross-agency median of ₦${groupMedian.toLocaleString("en-NG")}.`,
          metrics: {
            category,
            quantity: quantityFor(entry.line) ?? 1,
            unitCostNgn: entry.unitCostNgn,
            medianUnitCostNgn: groupMedian,
            medianMultiple: Number(ratio.toFixed(3)),
          },
          primaryLine: entry.line,
          relatedLineIds: peers,
        }),
      );
    }
  }

  return signals;
}
