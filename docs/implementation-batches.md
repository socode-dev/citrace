# Citrace Prototype: Build Record and Next Milestones

I use this document to record the fellowship prototype I completed and the work I plan to do during the fellowship. It is a progress record, not a set of instructions for another builder. The current prototype boundary is in [prototype.md](prototype.md); the full-application commitments are in [full-application.md](full-application.md).

## Current release

Citrace is deployed at [citrace.vercel.app](https://citrace.vercel.app). The live prototype indexes the Oyo State FY 2026 NCOA Approved Budget and uses a local Python indexer, static versioned dataset artifacts, a React web app, deterministic TypeScript checks, and Supabase for anonymous community feedback.

The release contains 1,248 extracted lines, 23 extraction-review entries, 20 possible amount candidates, and a zoomable candidate evidence PDF. The manifest records the source checksum and known limitations. The original PDF download date was not recorded and remains unknown.

## Prototype batches completed

- [x] **Batch 1 - Oyo dataset release:** The generated dataset is versioned and documented with its provenance. Uncertain extraction remains marked for review.
- [x] **Batch 2 - Public Supabase feedback:** The app uses append-only Supabase storage. Anonymous visitors can read and submit responses but cannot update or delete events.
- [x] **Batch 3 - Public catalog:** The catalog distinguishes the indexed Oyo budget from illustrative, unavailable entries.
- [x] **Batch 4 - Audit and evidence view:** The audit screen separates deterministic signals from extraction-review entries and provides source citations. Its zoomable PDF covers extraction-review candidates; automated signals show their source page and publisher link but do not yet have signal-specific PDF views.
- [x] **Batch 5 - Anonymous feedback:** The feedback form, submission status, and community response list are live. The interface labels responses as anonymous and unverified.
- [x] **Batch 6 - Demo and release:** The prototype boundary is documented, the web app is deployed, and the public repository is available for review.

## Planned fellowship milestones

### Q1, June-August 2027: document catalog and ingestion

I will build the managed background fetcher, flexible PDF and OCR reader, and live catalog. I will start with Nigerian federal and state budgets. Each catalog entry will show its source, indexing status, and known extraction limits.

### Q2, September-November 2027: rules and controlled AI explanations

I will expand the deterministic rules for repeated items, unusual comparable costs, and patterns that may warrant closer contract review. Every resulting signal will receive a controlled AI explanation; deterministic templates will supply explanations when the AI service is unavailable or its output fails validation.

### Q3, December 2027-February 2028: evidence, review, and pilot

I will build a low-bandwidth workspace that opens the exact cited source page for every signal, supports authenticated formal review, preserves reviewer decisions, and exports cited reports. I will test it with three to five newsrooms and civic groups.

### Q4, March-May 2028: reuse beyond Nigeria

I will add support for international open-contracting formats and publish practical guides and datasets so civic groups elsewhere can adapt the project.

## Work after the fellowship

After the fellowship, I plan to maintain the open-source code, update datasets and rules, strengthen security and abuse controls, and work with users on ongoing review and governance. Coverage will expand at a pace that the project can support responsibly.
