export function Logo({ className = "text-3xl" }: { className?: string }) {
  return (
    <span
      className={`font-display font-black tracking-tight text-foreground ${className}`}
    >
      Fan<span className="text-accent">Deck</span>
    </span>
  );
}
