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
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {/* The transition name must sit on the blurred element: on a parent it stops the blur. */}
      <ul
        style={{ viewTransitionName: "app-menu" }}
        className="mx-auto grid max-w-lg grid-cols-4 rounded-card border border-white/10 bg-surface/60 backdrop-blur-xl backdrop-saturate-150"
      >
        {ITEMS.map(({ href, label, icon }, i) => {
          const isActive = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                transitionTypes={[i < activeIndex ? "nav-back" : "nav-forward"]}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex h-17 flex-col items-center gap-1 rounded-card pt-2.5 text-[0.6875rem] font-medium transition-colors ${
                  isActive ? "text-foreground" : "text-muted"
                }`}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className={`size-6 ${isActive ? "text-accent drop-shadow-[0_0_10px_var(--color-accent)]" : ""}`}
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
                    className="absolute bottom-1.5 size-1.5 rounded-full bg-accent shadow-[0_0_12px_3px_var(--color-accent)]"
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
