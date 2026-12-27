import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/product/[ean]/route";
import { USER_AGENT } from "@/lib/config";
import { RESPONSES } from "./__fixtures__";

const get = (ean: string) =>
  GET(new Request(`http://localhost/api/product/${ean}`), { params: Promise.resolve({ ean }) });

function mockFetch(answer: () => Response | Promise<Response>) {
  const mock = vi.fn<typeof fetch>(async () => answer());
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/product/[ean]", () => {
  it("returns the normalised product and lets the CDN cache it", async () => {
    const mock = mockFetch(() => Response.json(RESPONSES.nutella.response));
    const response = await get("3017620422003");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=0, s-maxage=86400");
    expect(await response.json()).toMatchObject({
      ean: "3017620422003",
      name: "Nutella",
      productQuantity: 400,
      productQuantityUnit: "g",
      originsTags: [],
    });
    const [url, init] = mock.mock.calls[0];
    expect(String(url)).toContain("/api/v3.6/product/3017620422003.json?fields=code,");
    expect(new Headers(init?.headers).get("User-Agent")).toBe(USER_AGENT);
  });

  it.each(["1234567", "123456789012345", "30176204abc", "../12345678"])(
    "rejects %s without asking Open Food Facts",
    async (ean) => {
      const mock = mockFetch(() => Response.json({}));
      expect((await get(ean)).status).toBe(400);
      expect(mock).not.toHaveBeenCalled();
    },
  );

  it.each([
    "product_not_found",
    "product_found_with_a_different_product_type",
  ])("answers 404 for %s", async (id) => {
    mockFetch(() => Response.json({ status: "failure", result: { id } }, { status: 404 }));
    const response = await get("00000000");
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).error.code).toBe("not-found");
  });

  it.each([
    ["rate limit", () => new Response("", { status: 429 }), 503],
    ["HTML error page", () => new Response("<html>", { status: 503 }), 502],
    ["network error", () => Promise.reject(new Error("offline")), 502],
  ])("does not cache a failure: %s", async (_, answer, status) => {
    mockFetch(answer);
    const response = await get("3017620422003");
    expect(response.status).toBe(status);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
