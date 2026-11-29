# Data Indexing Playbook

## Scope

This playbook covers local generation and review of the Oyo FY 2026 demo dataset. It does not describe a hosted ingestion service. Keep the source PDF in the ignored `apps/indexer/raw/` directory and publish only artifacts allowed by the source terms and repository policy.

## Pipeline

1. Record the source title, jurisdiction, fiscal year, publisher, official URL, retrieval date, and checksum. If the retrieval date is unknown, record it as unknown; do not substitute the PDF creation or publication date.
2. Run `pnpm index:oyo` from the repository root to generate line and review JSON plus evidence artifacts.
3. The indexing command writes `manifest.json` with the source citation, source and artifact checksums, source page count, indexer version, generated date, line/review counts, evidence counts, and known limitations. Check its `retrievedAt` field; it must remain `null` until the actual retrieval date is known.
4. Inspect review reasons, representative pages, and unsupported layouts before publishing.
5. Review generated diffs and counts. Fix the extractor and regenerate rather than hand-editing generated JSON as the durable correction.

## Review priorities

1. Unsupported layout or wrong column mapping: withhold affected records until the parser handles or excludes the layout.
2. Missing description or amount: inspect the source and preserve unresolved items as review candidates.
3. Multiple amount candidates: verify the approved-budget column and row association in the source; do not select by proximity alone.
4. Duplicate project codes: compare source rows and preserve genuine repeated entries.
5. Corrupted characters or malformed text: compare with the PDF and correct decoding or normalization in extraction.

An unresolved candidate is not a confirmed budget line. Never silently choose an amount or promote uncertain extraction to human-verified data.

## Evidence checks

- Page numbering is one-based and matches the PDF viewer.
- Bounding boxes use the extraction library's documented coordinate space.
- Evidence includes enough neighboring content to identify the cited row.
- Candidate evidence pages make the relevant budget column and row context clear.
- Highlights identify the cited row, not a nearby total or adjacent allocation.
- Vector source content remains vector where available; raster source quality remains a stated limitation.

## Human review and versioning

Keep review decisions in Supabase, separate from generated JSON, so re-indexing cannot erase or invent decisions. Give each candidate a stable ID independent of array order. Bind each review event to a dataset release or source checksum. A reviewer decision records an assessment; it does not prove wrongdoing or actual expenditure.

## Publication record

For each release, publish the source citation, retrieval date (or explicitly unknown status), PDF checksum, parser version or commit, generation date, line/signal/review counts, and known gaps. Keep `manifest.json` with the dataset and make these details visible through dataset metadata or the demo documentation.
