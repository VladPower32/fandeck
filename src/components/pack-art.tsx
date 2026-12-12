/** A sealed pack, drawn from code. Its size comes from the parent's width. */
export function PackArt({ name, color }: { name: string; color: string }) {
  return (
    <div
      aria-hidden
      className="@container relative flex aspect-5/7 w-full flex-col items-center justify-center overflow-hidden rounded-[6%] text-center text-white"
      style={{
        backgroundImage: `linear-gradient(115deg, #fff0 35%, #fff5 48%, #fff0 60%), linear-gradient(160deg, ${color}, #1b1d35 115%)`,
      }}
    >
      {/* The crimped edges of the foil */}
      <div className="absolute inset-x-0 top-0 h-[9%] bg-[repeating-linear-gradient(90deg,#0004_0_2px,#fff3_2px_5px)]" />
      <div className="absolute inset-x-0 bottom-0 h-[9%] bg-[repeating-linear-gradient(90deg,#0004_0_2px,#fff3_2px_5px)]" />
      <p className="text-[18cqw] leading-none font-black drop-shadow-md">
        FanDeck
      </p>
      <p className="mt-[6cqw] px-[8cqw] text-[9cqw] leading-tight font-semibold drop-shadow-md">
        {name}
      </p>
    </div>
  );
}
