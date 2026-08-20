import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export const DEFAULT_API_URL = "http://localhost:4000";

interface ConfigFile {
  base_url?: unknown;
}

export interface ResolveBaseUrlOptions {
  flag?: string;
  env?: NodeJS.ProcessEnv;
  configPath?: string;
}

export function defaultConfigPath(env: NodeJS.ProcessEnv = process.env): string {
  const configHome = env.XDG_CONFIG_HOME ?? join(homedir(), ".config");
  return join(configHome, "autocode", "config.json");
}

function normalizeBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`invalid backend base URL: ${value}`);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`invalid backend base URL: ${value}`);
  }

  return value.replace(/\/+$/, "");
}

async function readConfiguredBaseUrl(path: string): Promise<string | undefined> {
  let content: string;
  try {
    content = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }

  let config: ConfigFile;
  try {
    config = JSON.parse(content) as ConfigFile;
  } catch {
    throw new Error(`invalid JSON in autocode config file: ${path}`);
  }

  if (config.base_url === undefined) return undefined;
  if (typeof config.base_url !== "string" || config.base_url.length === 0) {
    throw new Error(`invalid base_url in autocode config file: ${path}`);
  }
  return config.base_url;
}

export async function resolveBaseUrl(options: ResolveBaseUrlOptions = {}): Promise<string> {
  const env = options.env ?? process.env;
  if (options.flag !== undefined) return normalizeBaseUrl(options.flag);
  if (env.AUTOCODE_API_URL !== undefined) return normalizeBaseUrl(env.AUTOCODE_API_URL);
  const configured = await readConfiguredBaseUrl(options.configPath ?? defaultConfigPath(env));
  return normalizeBaseUrl(configured ?? DEFAULT_API_URL);
}
