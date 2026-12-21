import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderConfirmation } from "@/features/checkout";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The order id is only known at request time, so it is read inside Suspense
// (a requirement of Cache Components) and the shell streams first.
async function Confirmation({
  params,
}: {
  params: PageProps<"/checkout/confirmation/[orderId]">["params"];
}) {
  const { orderId } = await params;
  if (!UUID.test(orderId)) notFound();
  return <OrderConfirmation orderId={orderId.toLowerCase()} />;
}

export default function ConfirmationPage(
  props: PageProps<"/checkout/confirmation/[orderId]">,
) {
  return (
    <div className="mx-auto w-full max-w-page px-gutter py-8 md:py-10">
      <Suspense
        fallback={
          <div aria-busy="true" className="flex flex-col gap-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        }
      >
        <Confirmation params={props.params} />
      </Suspense>
    </div>
  );
}
