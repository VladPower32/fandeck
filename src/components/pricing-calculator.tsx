"use client";

import { useState } from "react";
import { count } from "@/lib/format";
import { getConcertInvoice, lei, type Plan, PRICING } from "@/lib/pricing";

const PLANS: { plan: Plan; title: string }[] = [
  { plan: "checkin", title: "Planul „Pe check-in”" },
  { plan: "commission", title: "Planul „Comision”" },
];

/** What one concert and the month's sponsored drops cost and bring the artist. */
export function PricingCalculator() {
  const [price, setPrice] = useState(PRICING.ticketPrice);
  const [tickets, setTickets] = useState(300);
  const [fans, setFans] = useState(400);
  const [drops, setDrops] = useState(1);

  const { isFree, costs, cheaper } = getConcertInvoice(fans, tickets, price);
  const income = drops * PRICING.dropPrice * PRICING.artistDropShare;
  const net = income - Math.min(costs.checkin, costs.commission);

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
      <div className="flex flex-col gap-5">
        <Slider
          label="Preț bilet"
          value={price}
          shown={lei(price)}
          min={20}
          max={500}
          step={5}
          onChange={setPrice}
        />
        <Slider
          label="Bilete vândute prin FanDeck"
          value={tickets}
          max={2000}
          step={10}
          onChange={setTickets}
        />
        <Slider
          label="Fani scanați la intrare"
          value={fans}
          max={2000}
          step={10}
          onChange={setFans}
        />
        <Slider
          label="Drop-uri sponsorizate pe lună"
          value={drops}
          max={10}
          step={1}
          onChange={setDrops}
        />
        <p className="text-sm text-muted">
          Calculul e pentru un concert pe lună și {lei(PRICING.dropPrice)} pe
          drop.
        </p>
      </div>

      <div>
        <dl className="grid gap-3 sm:grid-cols-3">
          {PLANS.map(({ plan, title }) => (
            <Result
              key={plan}
              title={title}
              value={lei(costs[plan])}
              note={
                isFree
                  ? "Gratuit, prin garanția FanDeck"
                  : plan === "checkin"
                    ? `${count(fans, "fan", "fani")} × ${lei(PRICING.perCheckin)}`
                    : `${count(tickets, "bilet", "bilete")} × ${lei(price)} × 5%`
              }
              isCheaper={cheaper === plan}
            />
          ))}
          <Result
            title="Încasezi din drop-uri"
            value={lei(income)}
            note={`${count(drops, "drop", "drop-uri")} × ${lei(PRICING.dropPrice)} × 70%`}
          />
        </dl>
        <div className="poster mt-3 rounded-card p-6 sm:p-8">
          <p
            role="status"
            className="font-display text-[clamp(2.25rem,9vw,4.5rem)] leading-none font-black tracking-tight tabular-nums"
          >
            {net < 0
              ? `Plătești ${lei(-net)} luna asta`
              : `Îți rămân ${net > 0 ? "+" : ""}${lei(net)} luna asta`}
          </p>
          <p className="mt-3 text-pretty">
            Încasările din drop-uri, minus{" "}
            {cheaper ? "planul mai ieftin" : "planul ales"}. Banii din bilete
            sunt ai tăi și nu intră aici.
          </p>
        </div>
      </div>
    </div>
  );
}

function Result({
  title,
  value,
  note,
  isCheaper = false,
}: {
  title: string;
  value: string;
  note: string;
  isCheaper?: boolean;
}) {
  return (
    <div
      className={`flex flex-col rounded-card border-2 bg-surface p-5 ${isCheaper ? "border-foreground" : "border-transparent"}`}
    >
      <dt className="text-sm font-medium">{title}</dt>
      <dd className="mt-2 font-display text-4xl leading-none font-black tracking-tight tabular-nums">
        {value}
      </dd>
      <dd className="mt-2 text-sm text-muted tabular-nums">{note}</dd>
      {isCheaper && (
        <dd className="mt-auto pt-3 text-sm font-bold">Mai ieftin</dd>
      )}
    </div>
  );
}

function Slider({
  label,
  value,
  shown = value.toLocaleString("ro-RO"),
  min = 0,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  shown?: string;
  min?: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{label}</span>
        <span className="font-display text-2xl font-black tabular-nums">
          {shown}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="h-11 w-full cursor-pointer accent-foreground"
      />
    </label>
  );
}
