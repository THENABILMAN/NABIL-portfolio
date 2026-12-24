"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LOOKS = [
  { name: "Mask", href: "/" },
  { name: "Axon", href: "/axon" },
];

/** The site has two front pages. This moves between them, from the same spot on both. */
export default function LookSwitch() {
  const path = usePathname();
  if (!LOOKS.some((look) => look.href === path)) return null;
  return (
    <nav aria-label="Look of the site" className={`look no-print ${path === "/axon" ? "on-dark look-dark" : ""}`}>
      {LOOKS.map((look) => (
        <Link key={look.href} href={look.href} aria-current={look.href === path ? "page" : undefined}>
          {look.name}
        </Link>
      ))}
    </nav>
  );
}
