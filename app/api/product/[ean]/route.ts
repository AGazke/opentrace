import { fetchOffProduct } from "@/lib/off/fetch";
import { isValidEan } from "@/lib/off/product";

// Cached by the Vercel CDN for 24 h, not by the browser (SPEC.md section 4).
const CACHE_SUCCESS = "public, max-age=0, s-maxage=86400";

function errorResponse(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/api/product/[ean]">) {
  const { ean } = await params;
  if (!isValidEan(ean)) {
    return errorResponse(400, "invalid-ean", "Die EAN muss aus 8 bis 14 Ziffern bestehen.");
  }

  const result = await fetchOffProduct(ean);
  switch (result.status) {
    case "found":
      return Response.json(result.product, { headers: { "Cache-Control": CACHE_SUCCESS } });
    case "not-found":
      return errorResponse(404, "not-found", "Dieses Produkt ist bei Open Food Facts nicht erfasst.");
    case "rate-limited":
      return errorResponse(
        503,
        "rate-limited",
        "Zu viele Anfragen an Open Food Facts. Bitte in einer Minute erneut versuchen.",
      );
    case "unavailable":
      return errorResponse(502, "unavailable", "Open Food Facts ist gerade nicht erreichbar.");
  }
}
