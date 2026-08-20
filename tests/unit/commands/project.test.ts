import { describe, expect, it, vi } from "vitest";
import {
  createProject,
  listProjects,
  reindexProject,
  type RequestFn,
} from "../../../src/commands/project.js";
import { project } from "../../fixtures/envelopes.js";

describe("project request mappings", () => {
  it("maps create flags to POST /api/v1/projects", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(project);

    await expect(
      createProject(request, {
        name: "autocode-cli",
        localPath: "/workspace/autocode-cli",
        remoteUrl: "https://github.com/example/autocode-cli.git",
      }),
    ).resolves.toEqual(project);

    expect(request).toHaveBeenCalledWith("POST", "/api/v1/projects", {
      name: "autocode-cli",
      local_path: "/workspace/autocode-cli",
      git_remote_url: "https://github.com/example/autocode-cli.git",
    });
  });

  it("omits git_remote_url when --remote-url is absent", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue(project);

    await createProject(request, { name: "autocode-cli", localPath: "/workspace/autocode-cli" });

    expect(request).toHaveBeenCalledWith("POST", "/api/v1/projects", {
      name: "autocode-cli",
      local_path: "/workspace/autocode-cli",
    });
  });

  it("maps list to GET /api/v1/projects", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue([project]);

    await expect(listProjects(request)).resolves.toEqual([project]);
    expect(request).toHaveBeenCalledWith("GET", "/api/v1/projects");
  });

  it("maps reindex to the project action endpoint without scanning locally", async () => {
    const result = { project_id: project.id, status: "reindexed" };
    const request = vi.fn<RequestFn>().mockResolvedValue(result);

    await expect(reindexProject(request, project.id)).resolves.toEqual(result);
    expect(request).toHaveBeenCalledWith("POST", `/api/v1/projects/${project.id}/reindex`);
  });
});
