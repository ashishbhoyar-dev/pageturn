import { SHIPPING_RATES } from "@/features/cart/logic";
import type { Order } from "./order-schema";

export const CARD_BRAND_LABELS: Record<Order["payment"]["brand"], string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  card: "Card",
};

export function regionLabel(region: Order["region"]): string {
  return SHIPPING_RATES[region].label;
}

const COUNTRIES: Readonly<Record<string, string>> = {
  US: "United States",
  CA: "Canada",
  AU: "Australia",
  AT: "Austria",
  BE: "Belgium",
  BR: "Brazil",
  DK: "Denmark",
  FI: "Finland",
  FR: "France",
  DE: "Germany",
  IN: "India",
  IE: "Ireland",
  IT: "Italy",
  JP: "Japan",
  MX: "Mexico",
  NL: "Netherlands",
  NZ: "New Zealand",
  NO: "Norway",
  SG: "Singapore",
  ZA: "South Africa",
  ES: "Spain",
  SE: "Sweden",
  CH: "Switzerland",
  GB: "United Kingdom",
};

export function countryLabel(code: string): string {
  return COUNTRIES[code] ?? code;
}
