# Citrace Prototype

## Why I built it

I built this prototype to show how people can inspect a real public budget with transparent checks and source citations. It uses the Oyo State FY 2026 NCOA Approved Budget. It is a working, deliberately limited demonstration of the larger Citrace application I plan to build.

## What people can do today

1. Open the public budget catalog and select the indexed Oyo budget.
2. Browse its 1,248 machine-extracted budget lines and the items selected by deterministic checks.
3. Review 23 extraction-review entries, including 20 possible amount candidates.
4. Open the zoomable candidate evidence PDF for those extraction-review candidates.
5. Submit anonymous community feedback on a possible amount and read the responses.

The catalog and dataset do not require an account. The feedback form uses Supabase and does not request a name or account.

## What I implemented

- A local Python indexer that creates versioned JSON data and evidence artifacts.
- A public React application that loads the generated Oyo dataset.
- Deterministic TypeScript checks with visible rule descriptions and measurements.
- A zoomable PDF containing source-page context for extraction-review amount candidates.
- Anonymous, append-only Supabase community feedback with the choices `confirmed`, `incorrect`, and `uncertain`.

## What this prototype does not do

The live prototype does not fetch or index other governments' documents in the background. It has no hosted ingestion API, job queue, user accounts, authenticated review workflow, AI-generated explanations, or production moderation and abuse controls. Its queued catalog entries are illustrative and are not indexed budgets.

## Data and evidence limits

I processed the Oyo source PDF locally. The web app serves the generated dataset; visitors do not upload a PDF. The manifest records the source checksum, generator version, artifact counts, and known limitations. The original PDF download date was not recorded and remains unknown.

The 1,248 extracted lines are machine-generated and have not all been human-verified. The indexer withheld 20 possible amounts because their alignment with descriptions was uncertain. It also recorded two repeated project-code rows and one unsupported page layout for review.

Automated signals show a source page number and link to the Oyo State budget page, where visitors can open the original budget documents. The link does not jump directly to the cited PDF page, and automated signals do not currently have a signal-specific zoomable PDF view. The candidate evidence PDF is for extraction-review candidates only; it is not evidence for an automated signal unless it contains that signal's source page and relevant line. The app says when a signal-specific view is unavailable.

## Community feedback

Each feedback event records the dataset ID, dataset version, stable candidate ID, response, optional note, and timestamp. Visitors may read and submit events; they cannot update or delete them. The app reports a response as saved only after Supabase confirms the insert.

Feedback is anonymous and unverified. It records a visitor's view; it does not verify a budget line or establish who submitted the response. The form advises visitors not to include personal information.

## How the prototype works

```mermaid
flowchart LR
  PDF[Oyo State FY 2026 budget PDF] --> INDEXER[Local Python indexer]
  INDEXER --> DATA[Static JSON and evidence artifacts]
  DATA --> WEB[Public React app]
  WEB --> RULES[Deterministic checks]
  WEB --> DB[(Supabase community review events)]
```

I process the large source PDF locally and publish compact JSON with the evidence PDF available when requested. This lets people inspect the indexed budget without first downloading the entire multi-megabyte source PDF over mobile data.
