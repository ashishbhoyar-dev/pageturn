import type { Metadata } from "next";
import { WishlistPageView } from "@/features/wishlist";

export const metadata: Metadata = {
  title: "Your wishlist",
  // A personal page: nothing for search engines to index.
  robots: { index: false },
};

export default function WishlistPage() {
  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <h1 className="mb-6 text-headline">Your wishlist</h1>
      <WishlistPageView />
    </div>
  );
}
