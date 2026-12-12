"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// A fan who came through an artist's link carries ?artist=…&s=… through login and sign-up.

/** Sends the artist along with the form. */
export function InviteFields() {
  return (
    <Suspense>
      <Fields />
    </Suspense>
  );
}

function Fields() {
  const params = useSearchParams();
  return ["artist", "s"].map((name) => (
    <input
      key={name}
      type="hidden"
      name={name}
      value={params.get(name) ?? ""}
    />
  ));
}

type AuthLinkProps = { href: "/login" | "/signup"; children: string };

/** Goes to the other form without losing the artist. */
export function AuthLink(props: AuthLinkProps) {
  return (
    <Suspense fallback={<AuthAnchor {...props} query="" />}>
      <AuthLinkWithQuery {...props} />
    </Suspense>
  );
}

function AuthLinkWithQuery(props: AuthLinkProps) {
  const artist = useSearchParams().get("artist");
  const source = useSearchParams().get("s");
  return (
    <AuthAnchor
      {...props}
      query={
        artist ? `?${new URLSearchParams({ artist, s: source ?? "" })}` : ""
      }
    />
  );
}

function AuthAnchor({
  href,
  query,
  children,
}: AuthLinkProps & { query: string }) {
  return (
    <Link href={`${href}${query}`} className="font-semibold text-accent">
      {children}
    </Link>
  );
}
