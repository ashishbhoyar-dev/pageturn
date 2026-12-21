"use client";

import { Package, User as UserIcon, LogOut } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "../store/auth-store";

const iconLink =
  "inline-flex size-10 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Header account controls: "Sign in" when signed out; order history and
 * "Sign out" when signed in. Renders the signed-out link until the saved user
 * has been read, so the first client render matches the server HTML.
 */
export function AccountLinks() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  if (!hydrated || !user) {
    return (
      <Link href="/sign-in" aria-label="Sign in" className={iconLink}>
        <UserIcon aria-hidden="true" className="size-4" />
      </Link>
    );
  }

  return (
    <>
      <Link
        href="/orders"
        aria-label={`Order history for ${user.name}`}
        className={iconLink}
      >
        <Package aria-hidden="true" className="size-4" />
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        className="size-10"
        onClick={signOut}
        aria-label={`Sign out ${user.name}`}
      >
        <LogOut aria-hidden="true" />
      </Button>
    </>
  );
}
