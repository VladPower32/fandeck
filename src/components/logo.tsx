export function Logo({ className = "text-xl" }: { className?: string }) {
  return (
    <span
      className={`font-display font-extrabold tracking-tighter text-foreground ${className}`}
    >
      Fan<span className="text-accent">Deck</span>
    </span>
  );
}
