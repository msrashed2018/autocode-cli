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
