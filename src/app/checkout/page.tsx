import type { Metadata } from "next";
import { CheckoutFlow } from "@/features/checkout";

export const metadata: Metadata = {
  title: "Checkout",
  // A personal page: nothing for search engines to index.
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <h1 className="mb-6 text-headline">Checkout</h1>
      <CheckoutFlow />
    </div>
  );
}
