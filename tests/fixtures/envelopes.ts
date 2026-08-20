export const project = {
  id: "5a2cb748-4d50-42b5-ae38-ff3fd74899ca",
  name: "autocode-cli",
  local_path: "/workspace/autocode-cli",
  git_remote_url: null,
  default_branch: "main",
  vcs_provider: "github",
  status: "active",
  created_at: "2026-08-20T10:00:00.000Z",
  updated_at: "2026-08-20T10:00:00.000Z",
} as const;

export const singleEnvelope = { data: project } as const;
export const listEnvelope = {
  data: [project],
  meta: { cursor: null, has_more: false },
} as const;
export const validationErrorEnvelope = {
  error: {
    code: "validation_error",
    message: "local_path does not exist or is not a directory",
    details: { field: "local_path" },
  },
} as const;
export const conflictErrorEnvelope = {
  error: {
    code: "illegal_transition",
    message: "project cannot be reindexed",
    details: null,
  },
} as const;
export const internalErrorEnvelope = {
  error: { code: "internal_error", message: "internal server error", details: null },
} as const;
