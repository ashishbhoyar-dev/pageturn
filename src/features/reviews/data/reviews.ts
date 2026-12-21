import type { Review } from "../types/review";

/**
 * Mock reviews. They are generated deterministically from the book's id and
 * rating (no randomness), so server and client agree and the list is stable
 * between builds. All reviewers and text are fictional.
 */

const REVIEWS_PER_BOOK = 5;
/** Newest review date; the rest are spread backwards from here. */
const NEWEST = Date.UTC(2026, 10, 30);
const DAY_MS = 86_400_000;

const REVIEWERS = [
  "Priya N.",
  "Tomás R.",
  "Hannah L.",
  "Marcus O.",
  "Yuki T.",
  "Elena V.",
  "Samuel A.",
  "Grace M.",
  "Omar K.",
  "Ingrid S.",
  "Dev P.",
  "Chloe B.",
];

const COPY: Record<3 | 4 | 5, { title: string; body: string }[]> = {
  5: [
    {
      title: "Couldn't put it down",
      body: "I read this in two sittings and immediately wanted to start again. Beautifully paced.",
    },
    {
      title: "A new favourite",
      body: "Thoughtful, warm and genuinely surprising. I've already recommended it to three friends.",
    },
    {
      title: "Worth every page",
      body: "The writing is sharp and the ending lands perfectly. Easily one of my reads of the year.",
    },
    {
      title: "Stays with you",
      body: "Weeks later I'm still thinking about it. A confident, memorable book.",
    },
  ],
  4: [
    {
      title: "Really enjoyable",
      body: "Strong from start to finish, with a couple of slower stretches in the middle. Well worth reading.",
    },
    {
      title: "Smart and readable",
      body: "Clear, engaging and well researched or well plotted, depending on the chapter. I'd happily read more from this author.",
    },
    {
      title: "Great gift",
      body: "Bought it for a friend and ended up borrowing it back. Solid pick.",
    },
    {
      title: "Good company",
      body: "Easy to dip in and out of. Not flawless, but I finished it with a smile.",
    },
  ],
  3: [
    {
      title: "Decent, not dazzling",
      body: "Some lovely moments, though it didn't quite live up to the praise. Still glad I read it.",
    },
    {
      title: "Uneven but interesting",
      body: "The first half pulled me in; the second felt rushed. Worth a look if the premise appeals.",
    },
    {
      title: "Fine for a weekend",
      body: "Pleasant and quick to read, though I expected a bit more depth.",
    },
  ],
};

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Whole-star ratings whose mean is the book's rating rounded to the nearest
 * 0.2, then shuffled in pairs (+1/-1) so the list isn't uniform. Stays 3 to 5.
 */
export function ratingsFor(rating: number, next: () => number): number[] {
  const n = REVIEWS_PER_BOOK;
  const sum = Math.round(Math.min(5, Math.max(3, rating)) * n);
  const base = Math.floor(sum / n);
  const ratings = Array.from(
    { length: n },
    (_, i) => base + (i < sum - base * n ? 1 : 0),
  );
  for (let i = 0; i < 4; i++) {
    const up = Math.floor(next() * n);
    const down = Math.floor(next() * n);
    if (up !== down && ratings[up] < 5 && ratings[down] > 3) {
      ratings[up]++;
      ratings[down]--;
    }
  }
  return ratings.sort((a, b) => b - a);
}

export function buildReviews(bookId: string, rating: number): Review[] {
  const seed = [...bookId].reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const next = rng(seed);
  const reviewerStart = Math.floor(next() * REVIEWERS.length);
  let age = 6 + Math.floor(next() * 20);

  return ratingsFor(rating, next).map((stars, i) => {
    const pool = COPY[stars as 3 | 4 | 5];
    const copy = pool[Math.floor(next() * pool.length)];
    age += 12 + Math.floor(next() * 50);
    return {
      id: `${bookId}-r${i + 1}`,
      bookId,
      author: REVIEWERS[(reviewerStart + i * 5) % REVIEWERS.length],
      rating: stars,
      title: copy.title,
      body: copy.body,
      date: new Date(NEWEST - age * DAY_MS).toISOString().slice(0, 10),
    };
  });
}
