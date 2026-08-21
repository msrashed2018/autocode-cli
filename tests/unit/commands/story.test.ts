import { describe, expect, it, vi } from "vitest";
import {
  listStories,
  viewStory,
  setStoryStatus,
  type RequestFn,
} from "../../../src/commands/story.js";
import { 
  singleEnvelope, 
  listEnvelope,
  validationErrorEnvelope,
  conflictErrorEnvelope,
} from "../../fixtures/envelopes.js";

const mockStory = {
  key: "CLI-003",
  project_id: "proj_test",
  sprint_id: null,
  title: "Story management commands",
  problem_statement: "Implement CLI commands for story management",
  technical_notes: null,
  final_summary: null,
  status: "backlog",
  story_type: "feature",
  priority: "p1",
  complexity_tier: "m",
  acceptance_criteria: [
    {
      id: "AC-1",
      text: "autocode story list --project <id> [--status <s>] [--sprint <id>] calls GET /api/v1/projects/:id/stories with matching query filters and prints key/title/status/priority in a table",
      status: "pending",
      verified_by_session_id: null,
    },
    {
      id: "AC-2",
      text: "autocode story view <key> --project <id> calls GET /api/v1/projects/:id/stories/:key and prints problem statement, acceptance criteria (with status), technical notes, and linked PR/session ids",
      status: "pending",
      verified_by_session_id: null,
    },
  ],
  source_file_refs: [],
  pr_id: null,
  session_ids: [],
  created_at: "2026-01-08T10:00:00Z",
  updated_at: "2026-01-08T10:00:00Z",
} as const;

describe("story request mappings", () => {
  it("maps list to GET /api/v1/projects/:id/stories with filters", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue([mockStory]);
    
    await expect(
      listStories(request, "proj_test", "backlog", "spr_test"),
    ).resolves.toEqual([mockStory]);
    
    expect(request).toHaveBeenCalledWith("GET", "/api/v1/projects/proj_test/stories?status=backlog&sprint_id=spr_test");
  });

  it("maps list to GET /api/v1/projects/:id/stories without filters", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue([mockStory]);
    
    await expect(
      listStories(request, "proj_test"),
    ).resolves.toEqual([mockStory]);
    
    expect(request).toHaveBeenCalledWith("GET", "/api/v1/projects/proj_test/stories");
  });

  it("maps view to GET /api/v1/projects/:id/stories/:key", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(mockStory);
    
    await expect(
      viewStory(request, "proj_test", "CLI-003"),
    ).resolves.toEqual(mockStory);
    
    expect(request).toHaveBeenCalledWith("GET", "/api/v1/projects/proj_test/stories/CLI-003");
  });

  it("maps set-status to POST /api/v1/projects/:id/stories/:key/status", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(mockStory);
    
    await expect(
      setStoryStatus(request, "proj_test", "CLI-003", "in_progress", "Starting work on this story"),
    ).resolves.toEqual(mockStory);
    
    expect(request).toHaveBeenCalledWith("POST", "/api/v1/projects/proj_test/stories/CLI-003/status", {
      new_status: "in_progress",
      reason: "Starting work on this story",
    });
  });

  it("handles set-status without reason", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(mockStory);
    
    await expect(
      setStoryStatus(request, "proj_test", "CLI-003", "in_progress"),
    ).resolves.toEqual(mockStory);
    
    expect(request).toHaveBeenCalledWith("POST", "/api/v1/projects/proj_test/stories/CLI-003/status", {
      new_status: "in_progress",
    });
  });

  it("properly calls the API for set-status", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(mockStory);
    
    await setStoryStatus(request, "proj_test", "CLI-003", "in_progress", "Starting work on this story");
    
    expect(request).toHaveBeenCalledWith("POST", "/api/v1/projects/proj_test/stories/CLI-003/status", {
      new_status: "in_progress",
      reason: "Starting work on this story",
    });
  });
});