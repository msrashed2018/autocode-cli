export interface ApiErrorBody {
  code: string;
  message: string;
  details: unknown;
}

interface DataEnvelope<T> {
  data: T;
  meta?: { cursor: string | null; has_more: boolean };
}

interface ErrorEnvelope {
  error: ApiErrorBody;
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details: unknown,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class NetworkError extends Error {
  constructor(public readonly baseUrl: string) {
    super(`autocode: cannot reach backend at ${baseUrl} — is it running?`);
    this.name = "NetworkError";
  }
}

export interface RequestOptions {
  body?: unknown;
  fetchImpl?: typeof fetch;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  if (!isRecord(value) || !isRecord(value.error)) return false;
  return typeof value.error.code === "string" && typeof value.error.message === "string";
}

function isDataEnvelope<T>(value: unknown): value is DataEnvelope<T> {
  return isRecord(value) && Object.hasOwn(value, "data");
}

async function parseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/json")) return undefined;
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

export async function request<T>(
  baseUrl: string,
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const init: RequestInit = {
    method,
    headers: options.body === undefined
      ? { accept: "application/json" }
      : { accept: "application/json", "content-type": "application/json" },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  };

  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl}${path}`, init);
  } catch {
    throw new NetworkError(baseUrl);
  }

  const payload = await parseBody(response);
  if (!response.ok) {
    if (isErrorEnvelope(payload)) {
      throw new ApiError(
        payload.error.code,
        payload.error.message,
        payload.error.details ?? null,
        response.status,
      );
    }
    throw new ApiError("backend_error", "backend error", null, response.status);
  }

  if (!isDataEnvelope<T>(payload)) {
    throw new ApiError("invalid_response", "backend returned an invalid response", null, response.status);
  }
  return payload.data;
}

export function formatCliError(error: unknown): string {
  if (error instanceof ApiError) {
    const hasDetails = error.details !== null
      && error.details !== undefined
      && (!isRecord(error.details) || Object.keys(error.details).length > 0);
    return hasDetails ? `${error.message}\nDetails: ${JSON.stringify(error.details)}` : error.message;
  }
  if (error instanceof NetworkError) return error.message;
  return error instanceof Error ? error.message : "unknown error";
}
