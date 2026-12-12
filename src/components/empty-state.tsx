import Link from "next/link";

type EmptyStateProps = {
  title: string;
  text: string;
  link?: { href: string; label: string; direction: "nav-forward" | "nav-back" };
};

export function EmptyState({ title, text, link }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-border bg-surface/60 p-card text-center motion-safe:animate-rise">
      <p className="font-display text-2xl font-extrabold tracking-tight">
        {title}
      </p>
      <p className="mt-2 text-sm text-muted">{text}</p>
      {link && (
        <Link
          href={link.href}
          transitionTypes={[link.direction]}
          className="btn btn-primary mt-4"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
