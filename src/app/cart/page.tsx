export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <section className="mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center gap-3 px-gutter py-section text-center">
      <h1 className="text-headline">Your cart</h1>
      <p className="text-muted-foreground">Your cart is empty.</p>
    </section>
  );
}
