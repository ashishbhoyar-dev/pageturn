import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">
        {siteConfig.name}
      </h1>
      <p className="max-w-md text-lg text-muted-foreground">
        {siteConfig.description}
      </p>
      <Button>Browse books</Button>
    </main>
  );
}
