import type { NextRequest } from "next/server";
import { getBookById } from "@/features/catalog/server";
import {
  createCheckoutRequestSchema,
  createOrder,
} from "@/features/checkout/server";

const MAX_BODY_BYTES = 20_000;

/** Error bodies are deliberately generic: no internals, never any card data. */
function fail(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
) {
  return Response.json(
    { error: { code, message, ...extra } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  // A browser can only send this content type cross-site after a CORS
  // preflight, which this API never grants: a simple CSRF guard.
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    return fail(415, "unsupported-media-type", "Send the order as JSON.");
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return fail(413, "too-large", "That request is too large.");
    }
    body = JSON.parse(text);
  } catch {
    return fail(400, "invalid-request", "We couldn't read that request.");
  }

  const parsed = createCheckoutRequestSchema().safeParse(body);
  if (!parsed.success) {
    // Field paths only. Zod messages and the submitted values are left out so
    // nothing the shopper typed (such as a card number) is echoed back.
    const fields = [
      ...new Set(parsed.error.issues.map((i) => i.path.join("."))),
    ];
    return fail(400, "invalid-request", "Check your details and try again.", {
      fields,
    });
  }

  try {
    const result = createOrder(parsed.data, { getBook: getBookById });
    if (result.ok) {
      return Response.json(
        { order: result.order },
        { status: 201, headers: { "Cache-Control": "no-store" } },
      );
    }
    switch (result.code) {
      case "promo-invalid":
        return fail(409, "promo-invalid", "That promo code isn't valid.");
      case "unavailable":
        return fail(
          409,
          "unavailable",
          "Some items are no longer available in the quantity you chose.",
          { bookIds: result.bookIds },
        );
      case "price-changed":
        return fail(
          409,
          "price-changed",
          "Prices changed since you last looked.",
          { currentTotalCents: result.currentTotalCents },
        );
      case "card-declined":
        return fail(402, "card-declined", "Your card was declined.");
      case "insufficient-funds":
        return fail(
          402,
          "insufficient-funds",
          "Your card has insufficient funds.",
        );
    }
  } catch {
    // Log only that it failed: the request holds card details and an address.
    console.error("POST /api/orders failed");
    return fail(500, "server-error", "Something went wrong. Try again.");
  }
}
