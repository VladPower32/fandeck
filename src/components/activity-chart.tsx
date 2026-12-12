import type { DayActivity } from "@/lib/artist-dashboard";

// White stays apart from every artist's colour, also for colour-blind readers.
const SERIES = [
  { key: "checkins", label: "Check-in-uri", color: "var(--color-foreground)" },
  { key: "cards", label: "Carduri obținute", color: "var(--glow)" },
] as const;

const dayFormat = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const formatDay = (day: string) => dayFormat.format(new Date(day));

/** A round step (1, 2 or 5 times a power of ten) that gives at most five ticks. */
function tickStep(max: number) {
  const rough = Math.max(max, 1) / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((n) => n * power >= rough)! * power;
  return Math.max(1, step);
}

/** Cards obtained and concert check-ins per day, as stacked columns with a tooltip for each day. */
export function ActivityChart({ activity }: { activity: DayActivity[] }) {
  const totals = activity.map(({ cards, checkins }) => cards + checkins);
  const max = Math.max(...totals);
  const peak = totals.indexOf(max);
  const step = tickStep(max);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  return (
    <>
      <ul className="flex gap-5 text-sm text-muted">
        {SERIES.toReversed().map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
            {label}
          </li>
        ))}
      </ul>

      <div className="relative mt-8 mb-7 ml-9 h-64">
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute inset-x-0 border-t border-border"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-muted tabular-nums">
              {tick}
            </span>
          </div>
        ))}

        <div className="absolute inset-0 flex">
          {activity.map((entry, i) => (
            <div
              key={entry.day}
              tabIndex={0}
              role="img"
              aria-label={`${formatDay(entry.day)}: ${entry.cards} carduri obținute, ${entry.checkins} check-in-uri`}
              className="group relative flex h-full flex-1 flex-col items-center justify-end outline-none hover:bg-foreground/5 focus-visible:bg-foreground/10"
            >
              {i === peak && max > 0 && (
                <span
                  className="absolute mb-1 text-xs font-semibold tabular-nums"
                  style={{ bottom: `${(max / top) * 100}%` }}
                >
                  {max}
                </span>
              )}
              <div
                className="flex w-[70%] max-w-6 flex-col gap-0.5 overflow-hidden rounded-t group-hover:brightness-125"
                style={{ height: `${(totals[i] / top) * 100}%` }}
              >
                {SERIES.map(
                  ({ key, color }) =>
                    entry[key] > 0 && (
                      <div
                        key={key}
                        className="min-h-px basis-0"
                        style={{ backgroundColor: color, flexGrow: entry[key] }}
                      />
                    ),
                )}
              </div>
              {(activity.length - 1 - i) % 7 === 0 && (
                <span
                  aria-hidden
                  className="absolute top-full mt-2 text-xs whitespace-nowrap text-muted"
                >
                  {formatDay(entry.day)}
                </span>
              )}
              <div
                aria-hidden
                className={`pointer-events-none absolute top-0 z-10 hidden w-44 glow-soft rounded-inner border border-border bg-background p-3 text-sm group-hover:block group-focus-visible:block ${
                  i < activity.length / 2 ? "left-full" : "right-full"
                }`}
              >
                <p className="mb-1 text-muted">{formatDay(entry.day)}</p>
                {SERIES.toReversed().map(({ key, label, color }) => (
                  <p key={key} className="flex items-center gap-2">
                    <span
                      className="h-0.5 w-3"
                      style={{ backgroundColor: color }}
                    />
                    <strong>{entry[key]}</strong>
                    <span className="text-muted">{label}</span>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer py-1 text-muted">
          Vezi datele ca tabel
        </summary>
        <table className="mt-2 w-full max-w-md text-right tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-1 text-left font-medium">Ziua</th>
              <th className="font-medium">Carduri obținute</th>
              <th className="font-medium">Check-in-uri</th>
            </tr>
          </thead>
          <tbody>
            {activity.toReversed().map((entry) => (
              <tr key={entry.day} className="border-t border-border">
                <td className="py-1 text-left">{formatDay(entry.day)}</td>
                <td>{entry.cards}</td>
                <td>{entry.checkins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
