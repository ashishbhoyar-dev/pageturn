const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatPrice(amount: number): string {
  return usd.format(amount);
}

const date = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC", // Same output on server and client.
});

/** Formats an ISO date (`YYYY-MM-DD`) like "March 4, 2026". */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

/** Formats an integer amount of cents, e.g. 1999 -> "$19.99". */
export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}
