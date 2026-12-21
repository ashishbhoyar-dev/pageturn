import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center gap-6 px-gutter py-section text-center">
      <h1 className="text-display">{siteConfig.name}</h1>
      <p className="max-w-md text-lg text-muted-foreground">
        {siteConfig.description}
      </p>
      <Button size="lg" className="h-10 px-4">
        Browse books
      </Button>
    </section>
  );
}
