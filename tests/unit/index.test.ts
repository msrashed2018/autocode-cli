import { describe, expect, it, vi } from "vitest";
import { isEntrypoint, run } from "../../src/index.js";
import { ApiError } from "../../src/client/http.js";
import type { RequestFn } from "../../src/commands/project.js";
import { project } from "../fixtures/envelopes.js";

describe("CLI", () => {
  it("recognizes an npm-linked symlink as the executable entrypoint", () => {
    expect(
      isEntrypoint(
        "file:///workspace/autocode-cli/dist/src/index.js",
        "/home/user/.local/bin/autocode",
        () => "/workspace/autocode-cli/dist/src/index.js",
      ),
    ).toBe(true);
  });

  it("renders project list JSON with no decorative stdout", async () => {
    const request = vi.fn<RequestFn>().mockResolvedValue([project]);
    const stdout = vi.fn();
    const stderr = vi.fn();

    const exitCode = await run(["project", "list", "--json"], { request, stdout, stderr });

    expect(exitCode).toBe(0);
    expect(stdout).toHaveBeenCalledOnce();
    expect(stdout).toHaveBeenCalledWith(JSON.stringify([project], null, 2));
    expect(stderr).not.toHaveBeenCalled();
  });

  it("prints API messages and details to stderr without a stack trace", async () => {
    const error = new ApiError(
      "validation_error",
      "local_path does not exist",
      { field: "local_path" },
      400,
    );
    const request = vi.fn<RequestFn>().mockRejectedValue(error);
    const stdout = vi.fn();
    const stderr = vi.fn();

    const exitCode = await run(
      ["project", "create", "--name", "bad", "--local-path", "/missing"],
      { request, stdout, stderr },
    );

    expect(exitCode).toBe(1);
    expect(stdout).not.toHaveBeenCalled();
    expect(stderr).toHaveBeenCalledWith('local_path does not exist\nDetails: {"field":"local_path"}');
  });
});
