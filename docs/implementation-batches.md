# Prototype Implementation Batches

This plan keeps the fellowship prototype focused on a demonstrable, honest slice. See [prototype.md](prototype.md) for boundaries and [full-application.md](full-application.md) for the longer-term vision.

## Current baseline

The repository contains the pnpm/Vite+ workspace, shared contracts, deterministic signal package, Python indexer, and evidence-generation code. Batch 1's Oyo release is generated and checked; its provenance manifest explicitly marks the original download date as unknown. The web app is still the Vite/React starter, and Supabase review persistence is not yet wired into the app.

## Progress

- [x] Batch 1 — Oyo dataset release confirmed and documented.
- [ ] Batch 2 — Public Supabase community review storage.
- [ ] Batch 3 — Public catalog and dataset loading.
- [ ] Batch 4 — Audit and evidence view.
- [ ] Batch 5 — Anonymous community review flow.
- [ ] Batch 6 — Demo polish and release.

## Batch 1 — Confirm the Oyo dataset release

**Status: complete.** The generated release is recorded in `packages/datasets/oyo-2026/manifest.json`. The original PDF download date was not available, so the manifest records it as unknown rather than inferring it from the PDF's creation date.

**Goal:** establish a stable, reviewable dataset for the demo.

- Run the existing Oyo indexing command against the intended source PDF.
- Record source citation, retrieval date, PDF checksum, parser version, generated date, counts, and known limitations.
- Inspect `lines.json`, `review.json`, evidence crops, and the candidate evidence PDF against source pages.
- Add stable candidate IDs and a dataset version to review candidates.
- Do not hand-select ambiguous amounts or call unresolved records verified.

**Done when:** a documented dataset release can be loaded by the app and sampled citations match the PDF.

## Batch 2 — Set up public Supabase review storage

**Goal:** let anyone submit anonymous feedback on a candidate without an account or invitation.

- Create a Supabase project for the prototype.
- Use Supabase only for community review events. Keep the budget dataset and evidence files in the repository.
- Create an append-only `community_review_events` table keyed by dataset ID, dataset version, and candidate ID.
- Allow anonymous visitors to read and insert review events through narrowly scoped grants and Row Level Security (RLS) policies.
- Do not grant anonymous users update or delete access.
- Do not store reviewer names, email addresses, or other personal information.
- Add database constraints for allowed decisions and maximum note length.
- Use only the Supabase publishable key in the web client. Never expose a secret or `service_role` key.
- Add local environment variables to the ignored `apps/web/.env.local` file and configure the same variables in Vercel for the required deployment environments.
- Make clear in the interface that anonymous submissions are community feedback, not verified findings. Without accounts, Citrace cannot reliably identify repeat submissions or establish who submitted a decision.

**Supabase dashboard setup:**

1. Create a project from the Supabase dashboard and record its project reference.
2. In the project’s **Connect** panel, copy the project URL and publishable key.
3. In **Project Settings → API Keys**, confirm you are using the publishable key. Do not use a secret key in browser code.
4. No reviewer invitations or sign-in provider setup are needed for this batch.
5. In the Vercel project, open **Settings → Environment Variables**. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production, and Preview if preview deployments should connect to Supabase.
6. Redeploy after changing Vercel environment variables.

**Codebase setup:**

- Install `@supabase/supabase-js` in the `web` workspace.
- Initialize the Supabase CLI in the repository and link it to the project using the project reference.
- Add a tracked migration for the community review table, grants, indexes, and RLS policies.
- Review the migration with a remote dry run before applying it.
- Add a Supabase client module that reads the two Vite environment variables.
- Add data-access functions to load and submit feedback for the active dataset version.
- Validate submissions in both the UI and database. Client-side checks improve usability; database constraints protect stored data.
- Do not treat client-side throttling as reliable spam protection. Anonymous direct inserts can be repeated, so present the feedback as untrusted and keep moderation or stronger abuse controls out of scope for this prototype.

**Done when:** an unsigned visitor can submit feedback, read community submissions for a candidate, and cannot update or delete stored events. The UI clearly distinguishes community feedback from deterministic signals and human verification.

## Batch 3 — Build the public catalog and dataset loading

**Goal:** replace the starter screen with the public entry point.

- Load the indexed Oyo metadata and show status, year, jurisdiction, and accurate counts.
- Clearly label any other catalog entries as illustrative/queued; do not imply files were fetched.
- Load compact JSON before evidence documents.
- Add responsive layout, loading, empty, and error states.

**Done when:** a visitor can understand what data is available without signing in.

## Batch 4 — Build the audit and evidence view

**Goal:** make every displayed signal inspectable.

- Show candidate/signal title, deterministic rule, relevant metrics, and careful explanation.
- Add basic filters appropriate to the available data.
- Open the correct evidence PDF page with source context; retain citations to the original document.
- Surface extraction uncertainty and missing evidence instead of guessing.

**Done when:** a visitor can follow a signal to the source evidence and see the basis and limits of the rule.

## Batch 5 — Add the anonymous community review flow

**Goal:** let visitors leave feedback while keeping it distinct from verified audit findings.

- Show `confirmed`, `incorrect`, and `uncertain` as anonymous community response options.
- Include an optional, length-limited note and advise visitors not to include personal information.
- Insert append-only events with the current dataset version and stable candidate ID.
- Show a submission as saved only after Supabase confirms success; provide retry and error feedback.
- Label these events as anonymous community feedback, not a verified human finding.
- Keep browsing, signals, and evidence available without signing in.

**Done when:** an unsigned visitor can submit and read feedback for a candidate, and the interface does not imply that submissions identify or verify their authors.

## Batch 6 — Demo polish and release

**Goal:** make the prototype credible and easy to evaluate.

- Add project overview, data provenance, rule explanations, and limitations to the README/docs.
- Verify mobile layout, low-bandwidth loading order, and evidence links.
- Configure Vercel environment variables and deploy the public demo.
- Confirm secrets are absent from client bundles and repository history.
- Capture a short walkthrough and ensure the application accurately labels working versus planned features.

**Done when:** the live demo, repository, and documentation tell the same truthful story.

## Defer until after fellowship selection

Managed document fetching, multi-jurisdiction coverage, API/job infrastructure, AI explanations, advanced dossier exports, collaborative adjudication, and production operations are outside the prototype batches. Revisit them after user research, funding, and a maintenance plan.
