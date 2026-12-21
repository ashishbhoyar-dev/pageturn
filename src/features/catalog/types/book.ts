export const GENRES = [
  "fiction",
  "mystery",
  "science-fiction",
  "fantasy",
  "romance",
  "history",
  "science",
  "biography",
] as const;

export const FORMATS = [
  "hardcover",
  "paperback",
  "ebook",
  "audiobook",
] as const;

export type Genre = (typeof GENRES)[number];
export type BookFormat = (typeof FORMATS)[number];

export interface Book {
  id: string;
  title: string;
  author: string;
  /** Price in USD, e.g. 14.99. */
  price: number;
  /** Average rating from 0 to 5. */
  rating: number;
  genre: Genre;
  format: BookFormat;
  description: string;
  /** ISBN-13 without hyphens. */
  isbn: string;
  coverUrl: string;
  /** Units available. 0 means out of stock. */
  stock: number;
}
