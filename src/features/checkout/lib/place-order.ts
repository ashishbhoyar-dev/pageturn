import { z } from "zod";
import type { ShippingRegion } from "@/features/cart/logic";
import { parseOrder, type Order } from "@/features/orders/schema";
import type { PaymentInput, ShippingInput } from "./checkout-schema";

/**
 * Sends the order to `POST /api/orders` and turns every possible response
 * into one of a few outcomes the UI can act on. Never throws, and never
 * keeps or logs the request body (it holds card details).
 */

export interface CheckoutPayload {
  items: { bookId: string; quantity: number }[];
  promoCode: string | null;
  region: ShippingRegion;
  expectedTotalCents: number;
  shipping: ShippingInput;
  payment: PaymentInput;
}

export type PlaceOrderOutcome =
  | { ok: true; order: Order }
  | { ok: false; kind: "price-changed"; currentTotalCents: number }
  | { ok: false; kind: "unavailable"; bookIds: string[] }
  | { ok: false; kind: "promo-invalid" }
  | {
      ok: false;
      kind: "payment";
      reason: "card-declined" | "insufficient-funds";
    }
  | { ok: false; kind: "invalid"; fields: string[] }
  | { ok: false; kind: "network" }
  | { ok: false; kind: "server" };

const errorBody = z.object({
  error: z.object({
    code: z.string(),
    fields: z.array(z.string()).optional(),
    bookIds: z.array(z.string()).optional(),
    currentTotalCents: z.number().int().optional(),
  }),
});

export const ORDER_TIMEOUT_MS = 15_000;

export async function placeOrder(
  payload: CheckoutPayload,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PlaceOrderOutcome> {
  const { fetchImpl = fetch, timeoutMs = ORDER_TIMEOUT_MS } = options;

  let response: Response;
  try {
    response = await fetchImpl("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return { ok: false, kind: "network" };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { ok: false, kind: "server" };
  }

  if (response.ok) {
    const order = parseOrder((json as { order?: unknown } | null)?.order);
    return order ? { ok: true, order } : { ok: false, kind: "server" };
  }

  const parsed = errorBody.safeParse(json);
  if (!parsed.success) return { ok: false, kind: "server" };
  const { code, fields, bookIds, currentTotalCents } = parsed.data.error;

  switch (code) {
    case "price-changed":
      return {
        ok: false,
        kind: "price-changed",
        currentTotalCents: currentTotalCents ?? 0,
      };
    case "unavailable":
      return { ok: false, kind: "unavailable", bookIds: bookIds ?? [] };
    case "promo-invalid":
      return { ok: false, kind: "promo-invalid" };
    case "card-declined":
    case "insufficient-funds":
      return { ok: false, kind: "payment", reason: code };
    case "invalid-request":
      return { ok: false, kind: "invalid", fields: fields ?? [] };
    default:
      return { ok: false, kind: "server" };
  }
}
