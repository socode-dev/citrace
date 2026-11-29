import { supabase } from "./supabase";
import type { Database } from "./database.types";

export type CommunityDecision = "confirmed" | "incorrect" | "uncertain";

export type CommunityReview = Database["public"]["Tables"]["community_review_events"]["Row"];

export interface ReviewTarget {
  datasetId: "oyo-2026";
  datasetVersion: string;
  candidateId: string;
}

function getSupabase() {
  if (!supabase) {
    throw new Error("Community reviews are currently unavailable.");
  }

  return supabase;
}

export async function listCommunityReviews(target: ReviewTarget): Promise<CommunityReview[]> {
  const { data, error } = await getSupabase()
    .from("community_review_events")
    .select("id,dataset_id,dataset_version,candidate_id,decision,note,created_at")
    .eq("dataset_id", target.datasetId)
    .eq("dataset_version", target.datasetVersion)
    .eq("candidate_id", target.candidateId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  return data;
}

export async function submitCommunityReview(input: {
  target: ReviewTarget;
  decision: CommunityDecision;
  note?: string;
}): Promise<void> {
  const note = input.note?.trim() || null;

  if (note && note.length > 500) {
    throw new Error("The note must be 500 characters or fewer.");
  }

  const { error } = await getSupabase().from("community_review_events").insert({
    dataset_id: input.target.datasetId,
    dataset_version: input.target.datasetVersion,
    candidate_id: input.target.candidateId,
    decision: input.decision,
    note,
  });

  if (error) {
    throw error;
  }
}
