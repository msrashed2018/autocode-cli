import type { Command } from "commander";
import type { Story } from "../types/api.js";
import { render, type OutputFormat } from "../format/table.js";

export type RequestFn = (method: string, path: string, body?: unknown) => Promise<unknown>;

export async function listStories(
  request: RequestFn,
  projectId: string,
  status?: string,
  sprintId?: string,
): Promise<Story[]> {
  const queryParams = new URLSearchParams();
  if (status) queryParams.append("status", status);
  if (sprintId) queryParams.append("sprint_id", sprintId);
  
  const queryString = queryParams.toString();
  const path = `/api/v1/projects/${encodeURIComponent(projectId)}/stories${queryString ? `?${queryString}` : ''}`;
  
  return (await request("GET", path)) as Story[];
}

export async function viewStory(request: RequestFn, projectId: string, key: string): Promise<Story> {
  return (await request("GET", `/api/v1/projects/${encodeURIComponent(projectId)}/stories/${encodeURIComponent(key)}`)) as Story;
}

export async function setStoryStatus(
  request: RequestFn,
  projectId: string,
  key: string,
  newStatus: string,
  reason?: string,
): Promise<Story> {
  const body: Record<string, unknown> = { new_status: newStatus };
  if (reason !== undefined) {
    body.reason = reason;
  }
  
  return (await request("POST", `/api/v1/projects/${encodeURIComponent(projectId)}/stories/${encodeURIComponent(key)}/status`, body)) as Story;
}

interface CommandContext {
  getRequest: () => Promise<RequestFn>;
  stdout: (value: string) => void;
}

function outputFormat(options: { json?: boolean }): OutputFormat {
  return options.json === true ? "json" : "table";
}

export function registerStoryCommands(program: Command, context: CommandContext): void {
  const story = program.command("story").description("Manage stories");

  story
    .command("list")
    .description("List stories in a project")
    .requiredOption("--project <id>", "project ID")
    .option("--status <status>", "filter by status")
    .option("--sprint <id>", "filter by sprint ID")
    .option("--json", "print raw JSON data")
    .action(async (options: { project: string; status?: string; sprint?: string; json?: boolean }) => {
      const data = await listStories(await context.getRequest(), options.project, options.status, options.sprint);
      context.stdout(render(data, outputFormat(options), ["key", "title", "status", "priority"]));
    });

  story
    .command("view")
    .description("View a story")
    .requiredOption("--project <id>", "project ID")
    .requiredOption("--key <key>", "story key")
    .option("--json", "print raw JSON data")
    .action(async (options: { project: string; key: string; json?: boolean }) => {
      const data = await viewStory(await context.getRequest(), options.project, options.key);
      context.stdout(render(data, outputFormat(options)));
    });

  story
    .command("set-status")
    .description("Set a story's status")
    .requiredOption("--project <id>", "project ID")
    .requiredOption("--key <key>", "story key")
    .requiredOption("--new-status <status>", "new status")
    .option("--reason <text>", "reason for status change")
    .option("--json", "print raw JSON data")
    .action(async (options: { project: string; key: string; newStatus: string; reason?: string; json?: boolean }) => {
      const data = await setStoryStatus(
        await context.getRequest(),
        options.project,
        options.key,
        options.newStatus,
        options.reason,
      );
      context.stdout(render(data, outputFormat(options)));
    });
}