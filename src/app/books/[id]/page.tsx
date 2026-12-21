import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCartForm } from "@/features/cart";
import {
  BookBreadcrumb,
  BookDetail,
  RelatedBooks,
  bookPath,
  buildBookJsonLd,
  serializeJsonLd,
} from "@/features/catalog";
import {
  getAllBookIds,
  getBookById,
  getRelatedBooks,
} from "@/features/catalog/server";
import { ReviewList } from "@/features/reviews";
import { getReviewsForBook } from "@/features/reviews/server";
import { WishlistButton } from "@/features/wishlist";
import { siteConfig } from "@/config/site";

const REVIEWS_ID = "reviews-heading";

export function generateStaticParams() {
  return getAllBookIds().map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/books/[id]">): Promise<Metadata> {
  const { id } = await params;
  const book = getBookById(id);
  if (!book) return { title: "Book not found", robots: { index: false } };

  const title = `${book.title} by ${book.author}`;
  const description = book.description;
  const url = bookPath(book.id);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "book",
      title,
      description,
      url,
      siteName: siteConfig.name,
      images: [{ url: book.coverUrl, width: 600, height: 900, alt: title }],
      isbn: book.isbn,
      authors: [book.author],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [book.coverUrl],
    },
  };
}

export default async function BookPage({ params }: PageProps<"/books/[id]">) {
  const { id } = await params;
  const book = getBookById(id);
  if (!book) notFound();

  const reviews = getReviewsForBook(book.id, book.rating);
  const related = getRelatedBooks(book, 4);
  const jsonLd = buildBookJsonLd(book, reviews, siteConfig.url);

  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <BookBreadcrumb book={book} />
      <BookDetail
        book={book}
        reviewCount={reviews.length}
        reviewsId={REVIEWS_ID}
        actions={
          <div className="flex flex-col items-start gap-3">
            <AddToCartForm book={book} />
            <WishlistButton book={book} showLabel />
          </div>
        }
      />
      <div className="mt-section flex flex-col gap-section">
        <ReviewList
          reviews={reviews}
          rating={book.rating}
          headingId={REVIEWS_ID}
        />
        <RelatedBooks books={related} headingId="related-heading" />
      </div>
    </div>
  );
}
