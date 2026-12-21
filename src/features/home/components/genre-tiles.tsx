import {
  Feather,
  FlaskConical,
  Heart,
  Landmark,
  Rocket,
  Search,
  UserRound,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { Genre } from "@/features/catalog";

const TILES: {
  genre: Genre;
  label: string;
  blurb: string;
  icon: LucideIcon;
}[] = [
  {
    genre: "fiction",
    label: "Fiction",
    blurb: "Stories that stay",
    icon: Feather,
  },
  {
    genre: "mystery",
    label: "Mystery",
    blurb: "Whodunits & thrillers",
    icon: Search,
  },
  {
    genre: "science-fiction",
    label: "Science Fiction",
    blurb: "Futures and far-off worlds",
    icon: Rocket,
  },
  {
    genre: "fantasy",
    label: "Fantasy",
    blurb: "Magic, myth and quests",
    icon: WandSparkles,
  },
  {
    genre: "romance",
    label: "Romance",
    blurb: "Love, in every shape",
    icon: Heart,
  },
  {
    genre: "history",
    label: "History",
    blurb: "The past, retold",
    icon: Landmark,
  },
  {
    genre: "science",
    label: "Science",
    blurb: "How the world works",
    icon: FlaskConical,
  },
  {
    genre: "biography",
    label: "Biography",
    blurb: "Real lives, vividly told",
    icon: UserRound,
  },
];

export function GenreTiles() {
  return (
    <section
      id="genres"
      aria-labelledby="genres-heading"
      className="mx-auto w-full max-w-page scroll-mt-24 px-gutter pt-section"
    >
      <div className="mb-6 flex flex-col gap-1">
        <h2 id="genres-heading" className="text-headline">
          Browse by genre
        </h2>
        <p className="text-muted-foreground">
          Find your next read by what you&apos;re in the mood for.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-6">
        {TILES.map(({ genre, label, blurb, icon: Icon }) => (
          <li key={genre}>
            <Link
              href={`/catalog?genre=${genre}`}
              className="group flex h-full min-h-28 flex-col justify-between gap-4 rounded-xl border bg-card p-4 text-card-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Icon
                aria-hidden="true"
                className="size-7 text-primary transition-transform motion-safe:group-hover:-translate-y-0.5"
              />
              <span className="flex flex-col">
                <span className="font-heading text-lg leading-tight font-semibold">
                  {label}
                </span>
                <span className="text-sm text-muted-foreground">{blurb}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
