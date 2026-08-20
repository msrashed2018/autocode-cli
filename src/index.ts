#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Command, CommanderError } from "commander";
import { request as httpRequest, formatCliError } from "./client/http.js";
import { registerProjectCommands, type RequestFn } from "./commands/project.js";
import { resolveBaseUrl } from "./config.js";

export interface RunDependencies {
  request?: RequestFn;
  stdout?: (value: string) => void;
  stderr?: (value: string) => void;
}

export async function run(argv: string[], dependencies: RunDependencies = {}): Promise<number> {
  const stdout = dependencies.stdout ?? ((value: string) => console.log(value));
  const stderr = dependencies.stderr ?? ((value: string) => console.error(value));
  const program = new Command();

  program
    .name("autocode")
    .description("Thin REST client for the local autocode backend")
    .option("--base-url <url>", "backend base URL")
    .showHelpAfterError()
    .exitOverride()
    .configureOutput({
      writeOut: (value) => stdout(value.trimEnd()),
      writeErr: (value) => stderr(value.trimEnd()),
    });

  let cachedRequest: RequestFn | undefined = dependencies.request;
  const getRequest = async (): Promise<RequestFn> => {
    if (cachedRequest !== undefined) return cachedRequest;
    const baseUrl = await resolveBaseUrl({ flag: program.opts<{ baseUrl?: string }>().baseUrl });
    cachedRequest = (method, path, body) => httpRequest(baseUrl, method, path, { body });
    return cachedRequest;
  };

  registerProjectCommands(program, { getRequest, stdout });

  try {
    await program.parseAsync(argv, { from: "user" });
    return 0;
  } catch (error) {
    if (error instanceof CommanderError) return error.exitCode;
    stderr(formatCliError(error));
    return 1;
  }
}

export function isEntrypoint(
  moduleUrl: string,
  argvPath: string | undefined,
  resolvePath: (path: string) => string = realpathSync,
): boolean {
  return argvPath !== undefined && resolvePath(argvPath) === fileURLToPath(moduleUrl);
}

if (isEntrypoint(import.meta.url, process.argv[1])) {
  process.exitCode = await run(process.argv.slice(2));
}
