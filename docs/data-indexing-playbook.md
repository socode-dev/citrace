# How I Index and Review the Oyo Budget

## Scope

I use this playbook to regenerate and review the Oyo FY 2026 demo dataset. This is a local workflow, not a hosted ingestion service. I keep the source PDF in the ignored `apps/indexer/raw/` directory and publish only artifacts allowed by the source terms and repository policy.

## My indexing process

1. I record the source title, jurisdiction, fiscal year, publisher, official URL, retrieval date, and checksum. If I do not know the retrieval date, I leave it unknown; I do not substitute the PDF creation or publication date.
2. From the repository root, I run `pnpm index:oyo` to generate the line and review JSON plus evidence artifacts.
3. I check the generated `manifest.json` for the source citation, source and artifact checksums, source page count, indexer version, generation date, record counts, evidence counts, and known limitations. I leave `retrievedAt` null until I know the actual retrieval date.
4. I inspect review reasons, representative pages, and unsupported layouts before publishing a release.
5. I review the generated diffs and counts. When I find an extraction problem, I fix the indexer and regenerate the artifacts instead of hand-editing generated JSON as the lasting correction.

## How I handle uncertain extraction

- When a page layout or column mapping is unsupported, I withhold affected records until the parser handles or excludes that layout.
- When a description or amount is missing, I inspect the source and retain unresolved content as a review candidate.
- When several amounts are near a description, I verify the approved-budget column and row association in the source. I do not select an amount by proximity alone.
- When a project code appears more than once, I compare the source rows and preserve genuine repeated entries.
- When characters or text are corrupted, I compare them with the PDF and fix decoding or normalization in extraction.

I do not silently choose an uncertain amount or describe unresolved extraction as human-verified data.

## Evidence checks I apply

- I use one-based page numbers that match the PDF viewer.
- I use the extraction library's documented coordinate system for bounding boxes.
- I include enough neighboring content for a person to identify the cited row.
- I check that candidate evidence pages show the relevant budget column and row context.
- I check that highlights identify the cited row rather than a nearby total or adjacent allocation.
- I preserve vector source content where available and record raster quality as a limitation.

## Review history and dataset versions

I keep community review events in Supabase, separate from generated JSON, so re-indexing does not erase or invent decisions. I give each candidate a stable ID that does not depend on its array position. I bind every event to a dataset release or source checksum. A review response records someone's assessment; it does not prove wrongdoing or actual expenditure.

## What I publish with a release

For every release, I publish the source citation, known or explicitly unknown retrieval date, PDF checksum, parser version or commit, generation date, line, signal, and review counts, and known gaps. I keep `manifest.json` with the dataset and surface its provenance and limitations in the application or demo documentation.
