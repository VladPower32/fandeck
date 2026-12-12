"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Home", icon: "M3 11l9-8 9 8v10h-6v-6H9v6H3z" },
  { href: "/quests", label: "Quests", icon: "M5 21V4h13l-3 4.5 3 4.5H5" },
  {
    href: "/colectie",
    label: "Colecție",
    icon: "M4 7h11v14H4zM8 7V3h12v14h-5",
  },
  {
    href: "/recompense",
    label: "Recompense",
    icon: "M3 8h18v4H3zM5 12h14v9H5zM12 8v13M12 8C8 8 6 3 9 3c2 0 3 5 3 5s1-5 3-5c3 0 1 5-3 5z",
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const activeIndex = ITEMS.findIndex(({ href }) => href === pathname);

  return (
    <motion.nav
      layoutRoot
      aria-label="Meniu principal"
      className="fixed inset-x-0 bottom-0 z-40 bg-foreground pb-[env(safe-area-inset-bottom)]"
    >
      {/* The active tab is a block of colour that slides along the bar. */}
      <ul
        style={{ viewTransitionName: "app-menu" }}
        className="mx-auto grid max-w-lg grid-cols-4 "
      >
        {ITEMS.map(({ href, label, icon }, i) => {
          const isActive = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                transitionTypes={[i < activeIndex ? "nav-back" : "nav-forward"]}
                aria-current={isActive ? "page" : undefined}
                className={`relative isolate flex h-17 flex-col items-center gap-1 justify-center text-xs font-medium transition-colors ${
                  isActive ? "text-white" : "text-background/70"
                }`}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icon} />
                </svg>
                {label}
                {isActive && (
                  <motion.span
                    layoutId="nav-dot"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 bg-accent"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.nav>
  );
}
