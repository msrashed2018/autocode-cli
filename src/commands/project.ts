import type { Command } from "commander";
import type { CreateProjectInput, Project, ReindexResult } from "../types/api.js";
import { render, type OutputFormat } from "../format/table.js";

export type RequestFn = (method: string, path: string, body?: unknown) => Promise<unknown>;

export interface CreateProjectOptions {
  name: string;
  localPath: string;
  remoteUrl?: string;
}

export async function createProject(
  request: RequestFn,
  options: CreateProjectOptions,
): Promise<Project> {
  const body: CreateProjectInput = {
    name: options.name,
    local_path: options.localPath,
    ...(options.remoteUrl === undefined ? {} : { git_remote_url: options.remoteUrl }),
  };
  return (await request("POST", "/api/v1/projects", body)) as Project;
}

export async function listProjects(request: RequestFn): Promise<Project[]> {
  return (await request("GET", "/api/v1/projects")) as Project[];
}

export async function reindexProject(request: RequestFn, projectId: string): Promise<ReindexResult> {
  return (await request(
    "POST",
    `/api/v1/projects/${encodeURIComponent(projectId)}/reindex`,
  )) as ReindexResult;
}

interface CommandContext {
  getRequest: () => Promise<RequestFn>;
  stdout: (value: string) => void;
}

function outputFormat(options: { json?: boolean }): OutputFormat {
  return options.json === true ? "json" : "table";
}

export function registerProjectCommands(program: Command, context: CommandContext): void {
  const project = program.command("project").description("Manage registered projects");

  project
    .command("create")
    .description("Register a local project")
    .requiredOption("--name <name>", "project name")
    .requiredOption("--local-path <path>", "existing local project directory")
    .option("--remote-url <url>", "Git remote URL")
    .option("--json", "print raw JSON data")
    .action(async (options: CreateProjectOptions & { json?: boolean }) => {
      const data = await createProject(await context.getRequest(), options);
      context.stdout(render(data, outputFormat(options), ["id", "name", "local_path", "status"]));
    });

  project
    .command("list")
    .description("List registered projects")
    .option("--json", "print raw JSON data")
    .action(async (options: { json?: boolean }) => {
      const data = await listProjects(await context.getRequest());
      context.stdout(render(data, outputFormat(options), ["id", "name", "local_path", "status"]));
    });

  project
    .command("reindex")
    .description("Request a backend project reindex")
    .requiredOption("--project <id>", "project ID")
    .option("--json", "print raw JSON data")
    .action(async (options: { project: string; json?: boolean }) => {
      const data = await reindexProject(await context.getRequest(), options.project);
      context.stdout(render(data, outputFormat(options)));
    });
}
