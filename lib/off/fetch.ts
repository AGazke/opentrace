import { USER_AGENT } from "@/lib/config";
import { normalizeProduct, OFF_FIELDS, type OffProduct } from "./product";

const API_BASE = "https://world.openfoodfacts.org/api/v3.6/product";
const TIMEOUT_MS = 10_000;

export type OffResult =
  | { status: "found"; product: OffProduct }
  | { status: "not-found" }
  | { status: "rate-limited" }
  | { status: "unavailable" };

interface OffResponse {
  status?: string;
  result?: { id?: string };
  product?: Record<string, unknown>;
}

/** Looks up one product. Server only: browsers do not let us set the User-Agent. */
export async function fetchOffProduct(ean: string): Promise<OffResult> {
  let response: Response;
  let body: OffResponse;
  try {
    response = await fetch(`${API_BASE}/${ean}.json?fields=${OFF_FIELDS.join(",")}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 429) return { status: "rate-limited" };
    body = await response.json();
  } catch {
    return { status: "unavailable" }; // network error, timeout, or an HTML error page
  }

  // status is "success", "success_with_warnings" or similar, or "failure".
  const success = response.ok && body?.status?.startsWith("success");
  if (success && body.result?.id === "product_found" && body.product) {
    return { status: "found", product: normalizeProduct(body.product, ean) };
  }
  // Also "product_found_with_a_different_product_type", e.g. cosmetics: not in this database.
  if (body?.result?.id?.startsWith("product_")) return { status: "not-found" };
  return { status: "unavailable" };
}
