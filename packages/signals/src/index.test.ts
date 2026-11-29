import { describe, expect, it } from "vite-plus/test";
import type { BudgetLineItem } from "@citrace/contracts";
import {
  detectCrossAgencyOutliers,
  detectDuplicateAllocations,
  detectVagueLumpSums,
} from "./index.ts";

function line(id: string, overrides: Partial<BudgetLineItem> = {}): BudgetLineItem {
  return {
    id,
    ministry: "Ministry of Works",
    subHead: "Capital expenditure",
    description: "Purchase of laptop computers",
    amountNgn: 1_000_000,
    verificationStatus: "machine_extracted",
    anchor: {
      documentId: "oyo-2026",
      pageNumber: 10,
      bbox: [10, 20, 300, 40],
      cropPath: "oyo-2026/page-10.webp",
    },
    ...overrides,
  };
}

describe("detectDuplicateAllocations", () => {
  it("flags similar descriptions and matching amounts across ministries", () => {
    const result = detectDuplicateAllocations([
      line("a", { description: "Supply of laptop computers" }),
      line("b", {
        ministry: "Ministry of Education",
        subHead: "ICT equipment",
        description: "Supply of laptops computers",
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]?.relatedLineIds).toEqual(["b"]);
  });

  it("ignores matching lines within the same sub-head and ministry", () => {
    expect(detectDuplicateAllocations([line("a"), line("b")])).toHaveLength(0);
  });

  it("ignores different amounts and dissimilar descriptions", () => {
    expect(
      detectDuplicateAllocations([
        line("a"),
        line("b", {
          ministry: "Ministry of Education",
          amountNgn: 5_000_000,
          description: "Rural health facility construction",
        }),
      ]),
    ).toHaveLength(0);
  });
});

describe("detectVagueLumpSums", () => {
  it("flags a large generic allocation without itemized units", () => {
    const result = detectVagueLumpSums([
      line("a", {
        description: "General renovation and logistics",
        amountNgn: 80_000_000,
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]?.ruleType).toBe("vague_lump_sum");
  });

  it("does not flag below the threshold or a stated quantity", () => {
    expect(
      detectVagueLumpSums([
        line("a", {
          description: "Consultancy",
          amountNgn: 49_000_000,
        }),
        line("b", {
          description: "Logistics for 12 units",
          amountNgn: 80_000_000,
        }),
      ]),
    ).toHaveLength(0);
  });
});

describe("detectCrossAgencyOutliers", () => {
  it("flags a high unit cost against a cross-ministry median", () => {
    const result = detectCrossAgencyOutliers([
      line("a", {
        ministry: "Works",
        description: "Purchase of 1 laptop",
        amountNgn: 1_000_000,
      }),
      line("b", {
        ministry: "Health",
        description: "Purchase of 1 laptop",
        amountNgn: 1_100_000,
      }),
      line("c", {
        ministry: "Education",
        description: "Purchase of 1 laptop",
        amountNgn: 10_000_000,
      }),
    ]);

    expect(result.map((signal) => signal.primaryLine.id)).toContain("c");
  });

  it("ignores groups without enough comparable lines or explicit quantities", () => {
    expect(
      detectCrossAgencyOutliers([
        line("a", { description: "Purchase of laptops" }),
        line("b", {
          ministry: "Health",
          description: "Purchase of laptops",
        }),
      ]),
    ).toHaveLength(0);
  });
});
