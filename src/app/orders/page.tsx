import type { Metadata } from "next";
import { OrderHistory } from "@/features/orders";

export const metadata: Metadata = {
  title: "Order history",
  // A personal page: nothing for search engines to index.
  robots: { index: false },
};

export default function OrdersPage() {
  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <h1 className="mb-6 text-headline">Order history</h1>
      <OrderHistory />
    </div>
  );
}
