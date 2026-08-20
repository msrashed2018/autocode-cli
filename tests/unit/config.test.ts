import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_API_URL, resolveBaseUrl } from "../../src/config.js";

describe("resolveBaseUrl", () => {
  it("uses the command-line flag before every other source", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));
    const configPath = join(root, "config.json");
    await writeFile(configPath, JSON.stringify({ base_url: "http://config:4000" }));

    await expect(
      resolveBaseUrl({
        flag: "http://flag:4000/",
        env: { AUTOCODE_API_URL: "http://env:4000" },
        configPath,
      }),
    ).resolves.toBe("http://flag:4000");
  });

  it("does not read an invalid lower-precedence config when a flag is present", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));
    const configPath = join(root, "config.json");
    await writeFile(configPath, "not-json");

    await expect(
      resolveBaseUrl({ flag: "http://flag:4000", env: {}, configPath }),
    ).resolves.toBe("http://flag:4000");
  });

  it("uses the environment before the config file", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));
    const configPath = join(root, "config.json");
    await writeFile(configPath, JSON.stringify({ base_url: "http://config:4000" }));

    await expect(
      resolveBaseUrl({ env: { AUTOCODE_API_URL: "http://env:4000/" }, configPath }),
    ).resolves.toBe("http://env:4000");
  });

  it("does not read an invalid lower-precedence config when the environment is set", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));
    const configPath = join(root, "config.json");
    await writeFile(configPath, "not-json");

    await expect(
      resolveBaseUrl({ env: { AUTOCODE_API_URL: "http://env:4000" }, configPath }),
    ).resolves.toBe("http://env:4000");
  });

  it("reads base_url from the config file", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));
    const configPath = join(root, ".config", "autocode", "config.json");
    await mkdir(join(root, ".config", "autocode"), { recursive: true });
    await writeFile(configPath, JSON.stringify({ base_url: "http://config:4500/" }));

    await expect(resolveBaseUrl({ env: {}, configPath })).resolves.toBe("http://config:4500");
  });

  it("uses the default when the config file is absent", async () => {
    const root = await mkdtemp(join(tmpdir(), "autocode-config-"));

    await expect(resolveBaseUrl({ env: {}, configPath: join(root, "missing.json") })).resolves.toBe(
      DEFAULT_API_URL,
    );
  });

  it("rejects malformed configured URLs", async () => {
    await expect(resolveBaseUrl({ flag: "not-a-url", env: {} })).rejects.toThrow(
      "invalid backend base URL",
    );
  });
});
