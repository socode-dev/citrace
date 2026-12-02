# Citrace

**Evidence-linked civic audit infrastructure for public budgets and procurement records.**

Citrace turns dense, multi-hundred-page government budget PDFs into structured, searchable records—combining transparent deterministic checks, source-page citations, and low-bandwidth evidence views so journalists, civic groups, and residents can inspect public spending without downloading massive files over mobile data.

> **Live Demo:** [Open Citrace](https://citrace.vercel.app)
> **Status:** Working Prototype (Oyo State FY 2026 NCOA Approved Budget)

---

## Why Citrace Exists

Public budgets in Nigeria and across the Global South are often published as 500–1,000-page PDFs. While technically public, high mobile-data costs, unsearchable layouts, and scattered tables make routine civic inspection difficult for small newsrooms and community monitors.

Citrace is built around three core engineering principles:

- **Evidence Before Interpretation:** Records and flags carry dataset-version and source-page citations. The current prototype has a zoomable evidence PDF for extraction-review candidates; the planned full application will provide a signal-specific view for every flag.
- **Deterministic Checks Over Black-Box AI:** Transparent, auditable TypeScript rules identify review candidates first—never implying misconduct from a statistical anomaly alone.
- **Bandwidth-Conscious Design:** Heavy PDF extraction runs offline into compact JSON artifacts, loading targeted evidence pages only when requested.

---

## Prototype Architecture

```mermaid
flowchart LR
  PDF[Oyo State FY 2026 Budget PDF] --> INDEXER[Local Python Indexer]
  INDEXER --> DATA[Versioned JSON & Evidence Artifacts]
  DATA --> WEB[Public React + Vite+ App]
  WEB --> RULES[Deterministic TypeScript Checks]
  WEB --> DB[(Supabase Append-Only Community Review)]
```

---

## Prototype Scope vs. Full Vision

This repository contains a focused, working demonstration built around the **Oyo State FY 2026 NCOA Approved Budget**, alongside the architecture for the full 12-month open-source platform.

| Capability                | Current Prototype                                                     | Planned Full Platform                                                                      |
| :------------------------ | :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| **Budget Coverage**       | Oyo State FY 2026 Approved Budget (pre-indexed)                       | Automated background ingestion across federal, state, and procurement portals              |
| **Extraction & Evidence** | Local Python extraction + zoomable candidate evidence PDF             | Multi-layout parser with OCR fallback and automated line-level coordinate highlighting     |
| **Audit Rules**           | Deterministic TypeScript checks (duplicates, extraction review flags) | Expanded open rule library (cross-agency unit-cost outliers, split contracts, YoY shifts)  |
| **Explanations**          | Transparent rule metrics & plain rule descriptions                    | Controlled, citation-grounded AI explanations for every flag, with deterministic fallbacks |
| **Human Review**          | Anonymous, append-only community feedback via Supabase                | Authenticated reviewer workflows, disagreement tracking, and cited dossier exports         |

---

## Monorepo Structure

Built with `pnpm` workspaces and **Vite+** (`vp`) for unified linting, formatting, testing, and task orchestration:

```text
citrace/
├── apps/
│   ├── web/            # Public React + TypeScript audit and evidence interface
│   └── indexer/        # Local Python extraction, manifest, and evidence generator
├── packages/
│   ├── contracts/      # Shared schemas and dataset manifest types
│   ├── signals/        # Pure TypeScript deterministic audit rules + unit tests
│   └── datasets/       # Versioned Oyo FY 2026 JSON artifacts & evidence files
└── docs/               # Scope, full vision, build batches, and indexing playbook
```

---

## Quickstart & Verification

```bash
# Install workspace dependencies
pnpm install

# Run formatting, linting, and typechecks via Vite+
vp check

# Run deterministic signal unit tests
vp run -r test

# Start the local web application
pnpm --filter web dev
```

_To regenerate the local Oyo dataset from a raw source PDF placed in `apps/indexer/raw/`, run `pnpm index:oyo` (see the [Data Indexing Playbook](docs/data-indexing-playbook.md))._

---

## Documentation

- **[Prototype Scope (`docs/prototype.md`)](docs/prototype.md):** Visitor journey, included vs. excluded capabilities, and strict evidence guardrails.
- **[Full Application Vision (`docs/full-application.md`)](docs/full-application.md):** Long-term architecture, provenance model, delivery roadmap, and open-source governance.
- **[Data Indexing Playbook (`docs/data-indexing-playbook.md`)](docs/data-indexing-playbook.md):** Local extraction workflow, uncertainty handling, and quality verification rules.
- **[Implementation Batches (`docs/implementation-batches.md`)](docs/implementation-batches.md):** Incremental build log from dataset release to Supabase integration and deployment.

---

## Epistemic & Legal Notice

Automated checks and anonymous community submissions identify records worth human inspection. **They do not establish fraud, corruption, intent, or actual expenditure.** All source citations trace back to official public budget documents for independent verification.

## License

MIT License - see [LICENSE](LICENSE) for details.
