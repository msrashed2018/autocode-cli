import { describe, expect, it, vi } from "vitest";
import { ApiError, NetworkError, request } from "../../../src/client/http.js";
import {
  conflictErrorEnvelope,
  internalErrorEnvelope,
  listEnvelope,
  singleEnvelope,
  validationErrorEnvelope,
} from "../../fixtures/envelopes.js";

function response(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("request", () => {
  it("returns the unmodified data from a single-resource success envelope", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response(201, singleEnvelope));

    const result = await request("http://localhost:4000", "POST", "/api/v1/projects", {
      body: { name: "autocode-cli", local_path: "/workspace/autocode-cli" },
      fetchImpl,
    });

    expect(result).toEqual(singleEnvelope.data);
    expect(fetchImpl).toHaveBeenCalledWith("http://localhost:4000/api/v1/projects", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ name: "autocode-cli", local_path: "/workspace/autocode-cli" }),
    });
  });

  it("returns list data without the envelope metadata", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response(200, listEnvelope));

    await expect(
      request("http://localhost:4000", "GET", "/api/v1/projects", { fetchImpl }),
    ).resolves.toEqual(listEnvelope.data);
  });

  it.each([
    [400, validationErrorEnvelope],
    [409, conflictErrorEnvelope],
    [500, internalErrorEnvelope],
  ])("throws a typed ApiError for HTTP %i envelopes", async (status, envelope) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response(status, envelope));

    const error = await request("http://localhost:4000", "GET", "/api/v1/projects", {
      fetchImpl,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: envelope.error.code,
      message: envelope.error.message,
      details: envelope.error.details,
      httpStatus: status,
    });
  });

  it("uses a generic message for a 5xx response without an error envelope", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("bad gateway", { status: 502 }));

    await expect(
      request("http://localhost:4000", "GET", "/api/v1/projects", { fetchImpl }),
    ).rejects.toMatchObject({ message: "backend error", httpStatus: 502 });
  });

  it("wraps transport failures with the attempted base URL", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));

    await expect(
      request("http://localhost:4000", "GET", "/api/v1/projects", { fetchImpl }),
    ).rejects.toEqual(new NetworkError("http://localhost:4000"));
  });
});
