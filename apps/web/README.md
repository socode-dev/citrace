# Citrace Web

The Citrace web app is the public interface for reviewing the pre-indexed Oyo State FY 2026 NCOA Approved Budget. It is part of the Citrace pnpm monorepo.

## What it does

- Lists available budgets and opens the indexed Oyo 2026 dataset.
- Shows deterministic budget checks and separate extraction-reading uncertainties.
- Links review items to source pages and provides a zoomable candidate-evidence PDF.
- Lets visitors submit anonymous community feedback on possible amounts. Feedback is stored in Supabase and shown as unverified community input.

Automated checks and community feedback are prompts for closer review. They do not prove misuse, fraud, or wrongdoing. The evidence PDF covers extraction-review candidates; it is not evidence for an automated signal unless the relevant source page is included.

## Run locally

From the repository root:

```bash
pnpm install
pnpm --filter web dev
```

The web app can run without Supabase configuration, but community feedback will be unavailable. To enable it, create `apps/web/.env.local` with the production or development project values:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Use only the publishable key in this browser app. Never put a Supabase secret or service-role key in a `VITE_` variable.

## Web app scripts

Run these from the repository root:

```bash
pnpm --filter web dev
pnpm --filter web build
pnpm --filter web lint
pnpm --filter web preview
```

Workspace-wide checks and signal tests are documented in the root [README](../../README.md).

## Dataset and evidence

The app reads versioned JSON and evidence artifacts from `packages/datasets/oyo-2026`. PDF extraction runs locally in `apps/indexer`; the original source PDF is not uploaded by web visitors. See the [data indexing playbook](../../docs/data-indexing-playbook.md) for regeneration and review guidance.

This prototype covers one budget. Some records are machine-extracted and have not all been human-verified. Read the [prototype scope](../../docs/prototype.md) for the full limits and visitor flow.
