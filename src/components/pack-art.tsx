/** A sealed pack, drawn from code. Its size comes from the parent's width. */
export function PackArt({ name, color }: { name: string; color: string }) {
  return (
    <div
      aria-hidden
      className="night @container relative flex aspect-5/7 w-full flex-col items-center justify-center overflow-hidden rounded-[6%] text-center text-white"
      style={{
        backgroundImage: `linear-gradient(115deg, #fff0 35%, #fff6 48%, #fff0 60%), conic-gradient(from 150deg at 50% -10%, transparent 12deg, #fff3 22deg, transparent 34deg, #fff3 44deg, transparent 56deg), linear-gradient(170deg, ${color}, color-mix(in oklab, ${color} 25%, var(--color-background)))`,
      }}
    >
      {/* The crimped edges of the foil */}
      <div className="absolute inset-x-0 top-0 h-[9%] bg-[repeating-linear-gradient(90deg,#0004_0_2px,#fff3_2px_5px)]" />
      <div className="absolute inset-x-0 bottom-0 h-[9%] bg-[repeating-linear-gradient(90deg,#0004_0_2px,#fff3_2px_5px)]" />
      <p className="font-display text-[21cqw] leading-none font-extrabold tracking-tighter drop-shadow-md">
        FanDeck
      </p>
      <p className="mt-[6cqw] px-[8cqw] text-[9cqw] leading-tight font-semibold drop-shadow-md">
        {name}
      </p>
    </div>
  );
}
