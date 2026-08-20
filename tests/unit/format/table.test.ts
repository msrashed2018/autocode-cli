import { describe, expect, it } from "vitest";
import { render } from "../../../src/format/table.js";
import { project } from "../../fixtures/envelopes.js";

describe("render", () => {
  it("pretty-prints the raw data in JSON mode", () => {
    expect(render([project], "json", ["id", "name"])).toBe(JSON.stringify([project], null, 2));
  });

  it("renders selected list columns as a readable table", () => {
    const output = render([project], "table", ["id", "name", "local_path", "status"]);

    expect(output).toContain("ID");
    expect(output).toContain("NAME");
    expect(output).toContain(project.id);
    expect(output).toContain(project.local_path);
  });

  it("renders a single resource as a summary", () => {
    const output = render(project, "table", ["id", "name"]);

    expect(output).toContain(`id  : ${project.id}`);
    expect(output).toContain(`name: ${project.name}`);
  });

  it("renders an empty list without inventing rows", () => {
    expect(render([], "table", ["id", "name"])).toBe("No results.");
  });
});
