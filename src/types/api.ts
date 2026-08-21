export interface Project {
  id: string;
  name: string;
  local_path: string;
  git_remote_url: string | null;
  default_branch: string;
  vcs_provider: "github";
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export interface CreateProjectInput {
  name: string;
  local_path: string;
  git_remote_url?: string;
}

export interface ReindexResult extends Record<string, unknown> {
  project_id?: string;
  status?: string;
}

export interface Story {
  key: string;
  project_id: string;
  sprint_id: string | null;
  title: string;
  problem_statement: string;
  technical_notes: string | null;
  final_summary: string | null;
  status: string;
  story_type: string;
  priority: string;
  complexity_tier: string;
  acceptance_criteria: Array<{
    id: string;
    text: string;
    status: "pending" | "met" | "not_met";
    verified_by_session_id: string | null;
  }>;
  source_file_refs: Array<Record<string, unknown>>;
  pr_id: string | null;
  session_ids: string[];
  created_at: string;
  updated_at: string;
}
