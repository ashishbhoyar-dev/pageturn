import { BookSection, GenreTiles, Hero } from "@/features/home";

export default function Home() {
  return (
    <>
      <Hero />
      <BookSection
        id="featured"
        title="Featured books"
        description="Our editors' picks this month."
        params={{ collection: "featured", pageSize: 4 }}
      />
      <BookSection
        id="new-arrivals"
        title="New arrivals"
        description="Fresh on the shelves."
        params={{ collection: "new-arrivals", pageSize: 4 }}
      />
      <BookSection
        id="bestsellers"
        title="Bestsellers"
        description="What everyone is reading right now."
        params={{ collection: "bestsellers", pageSize: 4 }}
      />
      <GenreTiles />
    </>
  );
}
