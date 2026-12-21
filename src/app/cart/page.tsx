import type { Metadata } from "next";
import { CartPageView } from "@/features/cart";

export const metadata: Metadata = {
  title: "Your cart",
  // A personal page: nothing for search engines to index.
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <h1 className="mb-6 text-headline">Your cart</h1>
      <CartPageView />
    </div>
  );
}
