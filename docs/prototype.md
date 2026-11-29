# Citrace Prototype

## Purpose

This prototype demonstrates how public budget records can be extracted, checked with transparent rules, and reviewed against source material. It focuses on the Oyo State FY 2026 NCOA Approved Budget.

It is a narrow fellowship-application demonstration, not the full Citrace service.

## Visitor journey

1. A visitor opens the budget catalog.
2. The visitor selects an indexed budget. Queued entries are visibly unavailable.
3. Citrace loads that dataset and runs its deterministic checks.
4. The visitor browses items selected for review and pages where extraction was uncertain.
5. The visitor opens available source evidence.
6. The visitor may submit anonymous community feedback on a possible amount.

The catalog and budget data remain available without an account.

## Included

- One real indexed source: Oyo State FY 2026 NCOA Approved Budget.
- Local Python extraction and evidence generation.
- Versioned JSON artifacts and candidate evidence PDF.
- Deterministic TypeScript checks with visible explanations and figures.
- Public catalog, budget review screens, and responsive layout.
- Supabase Postgres for append-only community feedback events.
- Anonymous feedback choices: `confirmed`, `incorrect`, and `uncertain`.
- Optional, length-limited note. The interface advises contributors not to include personal information.

## Not included

- Automatic fetching or indexing of other governments' PDFs.
- A general-purpose ingestion API or job queue.
- AI-generated explanations.
- User accounts, reviewer invitations, or identity-based reputation.
- Claims that automated checks or community feedback establish wrongdoing.
- A production abuse-prevention or moderation system.

## Data and evidence limits

The source PDF is processed locally. The web app consumes generated public artifacts; it does not upload a visitor's PDF.

The Oyo dataset manifest records the source checksum, generator version, artifact counts, and known limitations. The original download date was not recorded, so it remains unknown.

The dataset contains machine-extracted records that have not all been human-verified. The indexer withheld amount candidates when their alignment with descriptions was uncertain. It also recorded duplicate project-code rows and an unsupported page layout for review.

The zoomable candidate evidence PDF supports extraction-review candidates. It must not be presented as evidence for an automated signal unless it contains that signal's actual source page and relevant line. Automated signals without matching highlighted evidence should show the source citation and clearly state that a signal-specific evidence view is unavailable.

## Community feedback

A feedback event is tied to the dataset ID, dataset version, and stable candidate ID. It stores a decision, optional note, and timestamp. The form does not request a name or account.

Events are append-only. Visitors may read and insert feedback but must not update or delete stored events. The UI reports feedback as saved only after Supabase confirms the insert.

Community feedback is unverified and does not identify who submitted it. It is not a human-verified audit finding.

## Architecture

```mermaid
flowchart LR
  PDF[Oyo State FY 2026 budget PDF] --> INDEXER[Local Python indexer]
  INDEXER --> DATA[Static JSON and evidence artifacts]
  DATA --> WEB[Public React app]
  WEB --> RULES[Deterministic checks]
  WEB --> DB[(Supabase community review events)]
```

By processing the budget locally and serving compact JSON with evidence pages only when requested, Citrace lets people inspect public spending without first downloading the entire multi-megabyte government PDF over mobile data.
