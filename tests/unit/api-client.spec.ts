import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet, buildApiUrl, resolveApiBaseUrl } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

const json = (body: unknown, status = 200, type = "application/json") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": type } });

describe("resolveApiBaseUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("prefers the server-only API_URL over NEXT_PUBLIC_API_URL", () => {
    vi.stubEnv("API_URL", "http://internal:4000/api/v1/");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://public:4000/api/v1");
    expect(resolveApiBaseUrl()).toBe("http://internal:4000/api/v1");
  });

  it("falls back to NEXT_PUBLIC_API_URL", () => {
    vi.stubEnv("API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://public:4000/api/v1");
    expect(resolveApiBaseUrl()).toBe("http://public:4000/api/v1");
  });

  it("throws API_NOT_CONFIGURED when neither is set", () => {
    vi.stubEnv("API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(() => resolveApiBaseUrl()).toThrowError(expect.objectContaining({ code: "API_NOT_CONFIGURED" }));
  });
});

describe("buildApiUrl", () => {
  it("joins the path and serializes the query, omitting undefined and empty values", () => {
    const url = buildApiUrl("http://api/api/v1", "/listings", {
      q: "van",
      limit: 8,
      verifiedOnly: true,
      empty: "",
      missing: undefined,
      attr: { transmission: "automatic", seats: undefined },
    });
    const parsed = new URL(url);
    expect(parsed.pathname).toBe("/api/v1/listings");
    expect(parsed.searchParams.get("q")).toBe("van");
    expect(parsed.searchParams.get("limit")).toBe("8");
    expect(parsed.searchParams.get("verifiedOnly")).toBe("true");
    expect(parsed.searchParams.get("attr[transmission]")).toBe("automatic");
    expect(parsed.searchParams.has("empty")).toBe(false);
    expect(parsed.searchParams.has("missing")).toBe(false);
    expect(parsed.searchParams.has("attr[seats]")).toBe(false);
  });

  it("repeats array values", () => {
    const parsed = new URL(buildApiUrl("http://api/v1", "/x", { tag: ["a", "b"] }));
    expect(parsed.searchParams.getAll("tag")).toEqual(["a", "b"]);
  });
});

describe("apiGet", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api.test/api/v1");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns parsed JSON on success and sends Accept: application/json with a timeout signal", async () => {
    fetchMock.mockResolvedValue(json({ data: [1, 2] }));
    await expect(apiGet<{ data: number[] }>("/categories", { sort: "popular" })).resolves.toEqual({ data: [1, 2] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://api.test/api/v1/categories?sort=popular");
    expect(new Headers(init?.headers).get("accept")).toBe("application/json");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("maps a Problem Details body to ApiError with status, code and traceId", async () => {
    fetchMock.mockResolvedValue(
      json(
        { type: "about:blank", title: "Service unavailable", status: 503, code: "SERVICE_UNAVAILABLE", traceId: "abc" },
        503,
        "application/problem+json",
      ),
    );
    const error = await apiGet("/listings/featured").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, code: "SERVICE_UNAVAILABLE", traceId: "abc" });
  });

  it("maps a non-JSON error body to a generic HTTP code", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>bad gateway</html>", { status: 502, headers: { "content-type": "text/html" } }),
    );
    await expect(apiGet("/x")).rejects.toMatchObject({ status: 502, code: "HTTP_502" });
  });

  it("maps a non-JSON success body to BAD_RESPONSE", async () => {
    fetchMock.mockResolvedValue(new Response("ok", { status: 200, headers: { "content-type": "text/plain" } }));
    await expect(apiGet("/x")).rejects.toMatchObject({ code: "BAD_RESPONSE" });
  });

  it("maps network failures to NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(apiGet("/x")).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("maps a timeout to NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
    await expect(apiGet("/x")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("logs code and traceId but never the host", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(
      json({ type: "about:blank", title: "x", status: 500, code: "INTERNAL_ERROR", traceId: "t-1" }, 500, "application/problem+json"),
    );
    await apiGet("/listings/featured").catch(() => {});
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("INTERNAL_ERROR");
    expect(logged).toContain("t-1");
    expect(logged).not.toContain("api.test");
  });
});
