import type { ReactNode } from "react";

const NIGHT = "#0a0a0f";
const GOLD = "#ffd873";
const GREEN = "#7dffb0";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = {
  fill: "none",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Evenly spread rays around a centre. */
function Rays({
  x,
  y,
  n,
  from,
  to,
  color = "#fff",
  width = 1,
  opacity = 0.6,
}: {
  x: number;
  y: number;
  n: number;
  from: number;
  to: number;
  color?: string;
  width?: number;
  opacity?: number;
}) {
  return (
    <g
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
    >
      {range(n).map((i) => (
        <path
          key={i}
          d={`M${x} ${y - from}V${y - to}`}
          transform={`rotate(${(i * 360) / n} ${x} ${y})`}
        />
      ))}
    </g>
  );
}

/** Blocks of flats along the bottom, with a few lit windows. */
function Skyline({ y = 92, light = GOLD }: { y?: number; light?: string }) {
  const blocks = [
    [0, 18, 26],
    [17, 15, 40],
    [31, 20, 20],
    [50, 16, 34],
    [65, 14, 24],
    [78, 22, 44],
  ];
  return (
    <g>
      {blocks.map(([x, width, height], b) => (
        <g key={x}>
          <path
            d={`M${x} ${y - height}h${width}V140H${x}z`}
            fill={NIGHT}
            opacity={0.8}
          />
          {range(8).map(
            (i) =>
              (i * 5 + b * 3) % 4 === 0 && (
                <path
                  key={i}
                  d={`M${x + 3 + (i % 2) * 6} ${y - height + 5 + Math.floor(i / 2) * 8}h3v4h-3z`}
                  fill={light}
                />
              ),
          )}
        </g>
      ))}
    </g>
  );
}

function Flake({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      stroke="#fff"
      strokeWidth={1.4}
      {...line}
    >
      {range(6).map((i) => (
        <path
          key={i}
          d="M0 0V-12M0 -7l-3 -3M0 -7l3 -3"
          transform={`rotate(${i * 60})`}
        />
      ))}
    </g>
  );
}

function Star({
  x,
  y,
  size,
  fill = "#fff",
}: {
  x: number;
  y: number;
  size: number;
  fill?: string;
}) {
  return (
    <path
      d="M0 -10L2.6 -3.4L9.5 -3.1L4.1 1.3L5.9 8.1L0 4.2L-5.9 8.1L-4.1 1.3L-9.5 -3.1L-2.6 -3.4z"
      transform={`translate(${x} ${y}) scale(${size})`}
      fill={fill}
    />
  );
}

/** The crowd in front of a stage. */
function Crowd({ y = 100 }: { y?: number }) {
  return (
    <g fill={NIGHT}>
      {range(9).map((i) => (
        <g key={i} transform={`translate(${i * 13 - 2} ${y + (i % 3) * 3})`}>
          <circle r={5} />
          <path d="M-8 40V14q0 -8 8 -8t8 8V40z" />
          {i % 2 === 0 && (
            <path
              d="M6 12L9 -12"
              stroke={NIGHT}
              strokeWidth={3.4}
              strokeLinecap="round"
            />
          )}
        </g>
      ))}
    </g>
  );
}

function Crown({ fill = GOLD }: { fill?: string }) {
  return (
    <g>
      <path d="M22 70L16 34L34 50L50 26L66 50L84 34L78 70z" fill={fill} />
      <path d="M22 74h56v7H22z" fill={fill} />
      <g fill="#fff">
        <circle cx={16} cy={32} r={3.5} />
        <circle cx={50} cy={23} r={4} />
        <circle cx={84} cy={32} r={3.5} />
      </g>
      <path d="M50 54l5 7l-5 7l-5 -7z" fill={NIGHT} opacity={0.6} />
    </g>
  );
}

type Performer = { name: string; skin: string; look: ReactNode };

const PERFORMERS: Performer[] = [
  {
    name: "Nova Rece",
    skin: "#e8c4a8",
    look: (
      <>
        <path
          d="M22 92Q18 16 50 16T78 92L66 84Q72 30 50 30T34 84z"
          fill="#e6edf5"
        />
        <path
          d="M30 80Q24 28 50 26T70 80"
          stroke="#aebccb"
          strokeWidth={2}
          {...line}
        />
        <path
          d="M34 43h14v8q-7 4-14 0zM52 43h14v8q-7 4-14 0zM48 45h4"
          fill={NIGHT}
          stroke={NIGHT}
        />
        <path
          d="M37 45l4 4M55 45l4 4"
          stroke="#7fe0ff"
          strokeWidth={1.6}
          {...line}
        />
      </>
    ),
  },
  {
    name: "Mira Vânt",
    skin: "#f1cdb4",
    look: (
      <>
        <path
          d="M34 50Q28 18 52 18Q74 18 72 46Q84 44 96 54Q84 54 80 62Q90 64 94 74Q76 70 68 80Q70 56 62 38Q46 42 38 36z"
          fill="#c81e3a"
        />
        <path
          d="M66 34Q78 46 90 52M66 44Q74 60 86 68"
          stroke="#ff6b81"
          strokeWidth={1.6}
          {...line}
        />
        <path
          d="M39 47q3-3 6 0M55 47q3-3 6 0"
          stroke={NIGHT}
          strokeWidth={1.8}
          {...line}
        />
        <circle cx={35} cy={58} r={2.6} fill={GOLD} />
      </>
    ),
  },
  {
    name: "Dax Bloc",
    skin: "#8d5a3b",
    look: (
      <>
        <path d="M33 38Q32 18 50 18T67 38z" fill={NIGHT} />
        <path d="M30 36h34q16 0 20 6q-20 2-54 0z" fill="#26262f" />
        <path d="M44 26h12v7H44z" fill={GOLD} />
        <path d="M39 49h7M54 49h7" stroke={NIGHT} strokeWidth={2} {...line} />
        <path d="M38 58Q40 70 50 70T62 58Q56 62 50 61T38 58z" fill={NIGHT} />
        <path
          d="M34 80Q50 104 66 80"
          stroke={GOLD}
          strokeWidth={3.4}
          {...line}
        />
      </>
    ),
  },
  {
    name: "Lumi",
    skin: "#f3d6c4",
    look: (
      <>
        <path
          d="M30 66V40Q30 18 50 18T70 40V66H63V40Q50 44 37 38V66z"
          fill="#f5f0ff"
        />
        <path d="M34 43h32v8H34z" fill={NIGHT} />
        <path d="M36 47h28" stroke={GREEN} strokeWidth={2.6} {...line} />
        <path
          d="M29 48V38Q29 13 50 13T71 38V48"
          stroke={NIGHT}
          strokeWidth={3.4}
          {...line}
        />
        <path d="M24 42h8v16h-8zM68 42h8v16h-8z" fill={NIGHT} />
      </>
    ),
  },
];

/** The artist from the shoulders up, at the studio microphone or under the stage lights. */
function Portrait({
  skin,
  look,
  isLive,
}: Omit<Performer, "name"> & { isLive: boolean }) {
  return (
    <>
      {isLive ? (
        <>
          <path
            d="M8 0L-14 110H34zM92 0L66 110H114z"
            fill="#fff"
            opacity={0.28}
          />
          <Rays
            x={50}
            y={46}
            n={24}
            from={44}
            to={66}
            width={1.6}
            opacity={0.55}
          />
        </>
      ) : (
        <g fill={NIGHT} opacity={0.2}>
          {range(20).map((i) => (
            <path
              key={i}
              d={`M${(i % 4) * 25 + 2} ${Math.floor(i / 4) * 22 + 2}h21l-10.5 18z`}
            />
          ))}
        </g>
      )}
      <path d="M8 140Q8 88 36 80L50 86L64 80Q92 88 92 140z" fill={NIGHT} />
      <path d="M43 60h14v20q-7 8-14 0z" fill={skin} />
      <path d="M43 68q7 6 14 0v5q-7 5-14 0z" fill={NIGHT} opacity={0.25} />
      <ellipse cx={50} cy={47} rx={15} ry={19} fill={skin} />
      <path d="M46 59q4 2.5 8 0" stroke={NIGHT} strokeWidth={1.8} {...line} />
      {look}
      {isLive ? (
        <g transform="rotate(38 66 74)">
          <path d="M63 74h6l-1 26h-4z" fill="#26262f" />
          <circle cx={66} cy={70} r={6} fill="#d7dbe2" />
          <path
            d="M60 70h12M66 64v12"
            stroke={NIGHT}
            strokeWidth={0.8}
            opacity={0.5}
          />
        </g>
      ) : (
        <g>
          <path d="M20 140V76" stroke={NIGHT} strokeWidth={3} />
          <path d="M13 50q0-8 7-8t7 8v16q0 8-7 8t-7-8z" fill="#d7dbe2" />
          <path
            d="M13 54h14M13 59h14M13 64h14"
            stroke={NIGHT}
            strokeWidth={1.2}
            opacity={0.5}
          />
        </g>
      )}
      {isLive && <Crowd y={122} />}
    </>
  );
}

/**
 * One original drawing per card, by title. They are drawn on a 100×140 canvas; the
 * title covers everything below about 95. currentColor is the artist's colour.
 */
const ART: Record<string, ReactNode> = {
  // Special cards, with the artist
  ...Object.fromEntries(
    PERFORMERS.flatMap(({ name, ...performer }) => [
      [
        `${name} în studio`,
        <Portrait key="studio" {...performer} isLive={false} />,
      ],
      [`${name} live`, <Portrait key="live" {...performer} isLive />],
    ]),
  ),

  // Nova Rece
  "Prima Ninsoare": (
    <>
      <Skyline />
      <Flake x={50} y={44} size={1.9} />
      <Flake x={18} y={32} size={0.6} />
      <Flake x={84} y={28} size={0.7} />
      <Flake x={86} y={66} size={0.45} />
      <Flake x={13} y={60} size={0.5} />
    </>
  ),
  "Stație Goală": (
    <>
      <path d="M62 26L96 96H40z" fill="#fff" opacity={0.16} />
      <path d="M14 36h56v5H14z" fill={NIGHT} />
      <path d="M18 41h3v54h-3zM62 41h3v54h-3z" fill={NIGHT} />
      <path d="M21 44h41v34H21z" fill="#fff" opacity={0.18} />
      <path d="M26 76h32v4H26zM30 80h3v15h-3zM52 80h3v15h-3z" fill={NIGHT} />
      <path d="M82 95V26H66" stroke={NIGHT} strokeWidth={3} {...line} />
      <path d="M60 26h10l-2 5h-6z" fill={GOLD} />
      <path d="M0 95q30 -5 55 -1t45 -2V140H0z" fill="#fff" opacity={0.75} />
      {range(12).map((i) => (
        <circle
          key={i}
          cx={(i * 31 + 6) % 100}
          cy={(i * 17 + 22) % 70}
          r={1.2}
          fill="#fff"
        />
      ))}
    </>
  ),
  "Garaj 3 AM": (
    <>
      <path d="M8 30L50 16L92 30V100H8z" fill={NIGHT} opacity={0.75} />
      <path d="M18 38h64v60H18z" fill="#fff" opacity={0.2} />
      {range(5).map((i) => (
        <path
          key={i}
          d={`M18 ${44 + i * 6}h64`}
          stroke={NIGHT}
          strokeWidth={1.4}
        />
      ))}
      <path d="M26 92V80l7 -13h34l7 13v12z" fill={NIGHT} />
      <path d="M35 70h30l4 9H31z" fill="currentColor" opacity={0.8} />
      <circle cx={34} cy={85} r={4} fill={GOLD} />
      <circle cx={66} cy={85} r={4} fill={GOLD} />
      <path d="M34 85L4 118h44zM66 85L52 118h44z" fill={GOLD} opacity={0.35} />
      <text
        x={50}
        y={33}
        textAnchor="middle"
        fontSize={8}
        fontWeight={800}
        fill={GOLD}
      >
        03:00
      </text>
    </>
  ),
  "Hanorac Gri": (
    <>
      <path
        d="M12 120V74q0 -14 18 -20l8 -4h24l8 4q18 6 18 20V120z"
        fill="#8d93a3"
      />
      <path
        d="M28 52q-4 -32 22 -32t22 32q-8 16 -22 16t-22 -16z"
        fill="#a9afbd"
      />
      <path d="M35 51q-2 -22 15 -22t15 22q-5 10 -15 10t-15 -10z" fill={NIGHT} />
      <path d="M43 62v22M57 62v18" stroke="#fff" strokeWidth={2} {...line} />
      <path d="M32 92h36l6 22H26z" fill="#757b8b" />
      <path
        d="M42 44h5M53 44h5"
        stroke="currentColor"
        strokeWidth={2.4}
        {...line}
      />
    </>
  ),
  "Neon Înghețat": (
    <>
      <g stroke="currentColor" {...line}>
        <path d="M50 24L82 78H18z" strokeWidth={9} opacity={0.35} />
        <path d="M50 24L82 78H18z" strokeWidth={4} />
        <path d="M50 24L82 78H18z" stroke="#fff" strokeWidth={1.4} />
      </g>
      <path d="M50 40L67 69H33z" stroke="#ff9ec4" strokeWidth={2.4} {...line} />
      <g fill="#fff" opacity={0.85}>
        {range(8).map((i) => (
          <path key={i} d={`M${20 + i * 8} 81h6l-3 ${8 + ((i * 5) % 12)}z`} />
        ))}
      </g>
    </>
  ),
  "Backstage Polar": (
    <>
      <path d="M26 22h48v76H26z" fill={NIGHT} />
      <path d="M31 27h38v71H31z" fill="#fff" opacity={0.16} />
      <path d="M69 27l14 8v70l-14 -7z" fill="currentColor" opacity={0.7} />
      <path d="M31 98h38l22 24H8z" fill="#fff" opacity={0.3} />
      <Star x={50} y={50} size={1.1} fill={GOLD} />
      <path d="M39 68h22M42 74h16" stroke="#fff" strokeWidth={2} {...line} />
      <g fill="#fff">
        {range(6).map((i) => (
          <path key={i} d={`M${26 + i * 8} 22h8l-4 ${7 + ((i * 7) % 9)}z`} />
        ))}
      </g>
    </>
  ),
  "Supernova pe Scenă": (
    <>
      <Rays x={50} y={48} n={28} from={20} to={62} width={1.6} opacity={0.55} />
      <circle cx={50} cy={48} r={24} fill="currentColor" opacity={0.5} />
      <circle cx={50} cy={48} r={16} fill="#fff" opacity={0.6} />
      <circle cx={50} cy={48} r={9} fill="#fff" />
      <path
        d="M50 60a4 4 0 1 0 -.1 0M45 88V72q0 -6 5 -6t5 6V88zM54 70l8 -8"
        fill={NIGHT}
        stroke={NIGHT}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path d="M14 88h72v4H14z" fill={NIGHT} />
      <Crowd y={102} />
    </>
  ),
  "Zero Absolut": (
    <>
      <Rays x={50} y={55} n={18} from={40} to={58} opacity={0.5} />
      <path d="M50 16L76 38V74L50 96L24 74V38z" fill="#fff" opacity={0.35} />
      <path d="M50 16L76 38L50 48L24 38z" fill="#fff" opacity={0.65} />
      <path d="M24 38L50 48V96L24 74z" fill="#fff" opacity={0.25} />
      <path
        d="M50 16L76 38V74L50 96L24 74V38zM24 38L50 48L76 38M50 48V96"
        stroke="#fff"
        strokeWidth={1.2}
        {...line}
      />
      <ellipse
        cx={50}
        cy={60}
        rx={10}
        ry={15}
        fill="none"
        stroke={NIGHT}
        strokeWidth={5}
      />
      <path d="M43 70L57 50" stroke={NIGHT} strokeWidth={3} />
      <Flake x={14} y={28} size={0.5} />
      <Flake x={88} y={84} size={0.5} />
    </>
  ),

  // Mira Vânt
  "Zmeu Roșu": (
    <>
      <g fill="#fff" opacity={0.35}>
        <ellipse cx={20} cy={76} rx={20} ry={6} />
        <ellipse cx={82} cy={30} rx={18} ry={5} />
      </g>
      <path d="M56 18L80 42L52 76L34 38z" fill="#e8223a" />
      <path d="M56 18L52 76L34 38z" fill="#ff6b7a" />
      <path d="M56 18L52 76M34 38L80 42" stroke="#fff" strokeWidth={1.2} />
      <path
        d="M52 76q-14 6 -8 16t-12 14t-10 22"
        stroke="#fff"
        strokeWidth={1.4}
        {...line}
      />
      <g fill={GOLD}>
        <path d="M44 84l-7 -2l3 7zM44 84l6 3l-6 4zM36 102l-7 -3l2 7zM36 102l6 3l-6 4z" />
      </g>
    </>
  ),
  "Geam Deschis": (
    <>
      <path d="M24 20h52v74H24z" fill="#fff" opacity={0.85} />
      <path d="M28 24h44v66H28z" fill="#3b2a6b" />
      <circle cx={58} cy={40} r={8} fill={GOLD} />
      <path d="M28 90V76q10 -10 22 -2t22 -4v20z" fill={NIGHT} opacity={0.7} />
      <path
        d="M28 24L10 32V98l18 -8zM72 24l18 8V98l-18 -8z"
        fill="currentColor"
        opacity={0.75}
        stroke="#fff"
        strokeWidth={1.6}
      />
      <path
        d="M28 22q22 22 10 46t-18 34q-8 -40 8 -80zM72 22q-16 22 -4 44t20 30q4 -40 -16 -74z"
        fill="#fff"
        opacity={0.6}
      />
    </>
  ),
  "Vară Târzie": (
    <>
      <circle cx={50} cy={58} r={28} fill={GOLD} />
      <circle cx={50} cy={58} r={36} fill={GOLD} opacity={0.25} />
      <path d="M0 66h100V140H0z" fill="#5a1248" opacity={0.85} />
      {range(6).map((i) => (
        <path
          key={i}
          d={`M${28 + i * 3} ${71 + i * 5}h${44 - i * 6}`}
          stroke={GOLD}
          strokeWidth={2.2}
          {...line}
        />
      ))}
      <path
        d="M18 34q5 -6 9 0q4 -6 9 0M66 24q4 -5 7 0q3 -5 7 0"
        stroke={NIGHT}
        strokeWidth={1.8}
        {...line}
      />
    </>
  ),
  Polaroid: (
    <>
      <g transform="rotate(-9 50 58)">
        <path d="M22 22h56v68H22z" fill="#fff" />
        <path d="M27 27h46v44H27z" fill="currentColor" />
        <circle cx={60} cy={40} r={6} fill={GOLD} />
        <path
          d="M27 71V60l12 -12l12 13l8 -7l14 13v4z"
          fill={NIGHT}
          opacity={0.65}
        />
        <path
          d="M36 81q6 -5 11 0t11 0"
          stroke={NIGHT}
          strokeWidth={1.8}
          {...line}
        />
      </g>
      <path
        d="M38 14h24v9H38z"
        fill={GOLD}
        opacity={0.75}
        transform="rotate(-5 50 18)"
      />
    </>
  ),
  "Rochie de Furtună": (
    <>
      <g fill={NIGHT} opacity={0.55}>
        <circle cx={18} cy={28} r={13} />
        <circle cx={36} cy={22} r={15} />
        <circle cx={60} cy={22} r={16} />
        <circle cx={82} cy={28} r={14} />
      </g>
      <path
        d="M42 36l4 12l-4 10q-26 22 -32 50q20 -8 40 0t40 0q-6 -28 -32 -50l-4 -10l4 -12l-8 5z"
        fill="#fff"
        opacity={0.9}
      />
      <path
        d="M44 60q-14 22 -20 44M50 60v44M56 60q14 22 20 44"
        stroke="currentColor"
        strokeWidth={2}
        {...line}
      />
      <path d="M41 56h18v4H41z" fill="currentColor" />
      <path
        d="M80 36l-8 16h7l-6 16l16 -20h-8l6 -12zM18 40l-6 12h6l-5 13l13 -16h-7l5 -9z"
        fill={GOLD}
      />
    </>
  ),
  "Refren în Ploaie": (
    <>
      <g stroke="#fff" strokeWidth={1.4} opacity={0.6} {...line}>
        {range(20).map((i) => (
          <path
            key={i}
            d={`M${(i * 23 + 5) % 100} ${((i * 13) % 84) + 10}l-3 9`}
          />
        ))}
      </g>
      <path
        d="M50 26q30 2 36 32q-6 -6 -12 0q-6 -6 -12 0q-6 -6 -12 0q-6 -6 -12 0q-6 -6 -12 0q-6 -6 -12 0q6 -30 36 -32z"
        fill={NIGHT}
      />
      <path
        d="M50 26v-5M50 56v34q0 7 -6 7t-6 -6"
        stroke={NIGHT}
        strokeWidth={3}
        {...line}
      />
      <g fill={GOLD} stroke={GOLD} strokeWidth={2}>
        <path d="M66 84V68l14 -3v15" fill="none" />
        <ellipse cx={63} cy={84} rx={4} ry={3} />
        <ellipse cx={77} cy={80} rx={4} ry={3} />
      </g>
    </>
  ),
  "Ochiul Furtunii": (
    <>
      <g stroke="#fff" {...line}>
        {range(5).map((i) => (
          <ellipse
            key={i}
            cx={50}
            cy={56}
            rx={18 + i * 8}
            ry={12 + i * 6}
            strokeWidth={3.4 - i * 0.4}
            opacity={0.9 - i * 0.15}
            strokeDasharray={`${40 + i * 16} ${9 + i * 3}`}
            transform={`rotate(${i * 24} 50 56)`}
          />
        ))}
      </g>
      <path d="M26 56q24 -24 48 0q-24 24 -48 0z" fill="#fff" />
      <circle cx={50} cy={56} r={11} fill="currentColor" />
      <circle cx={50} cy={56} r={5.5} fill={NIGHT} />
      <circle cx={54} cy={52} r={2.4} fill="#fff" />
      <path d="M84 70l-7 14h7l-5 14l14 -18h-7l5 -10z" fill={GOLD} />
    </>
  ),
  "Vântul Meu": (
    <>
      <Rays x={50} y={52} n={24} from={30} to={56} color={GOLD} opacity={0.7} />
      <circle cx={50} cy={38} r={7} fill="#fff" />
      <path d="M50 46l-7 6l4 12l-8 32h22l-8 -32l4 -12z" fill="#fff" />
      <path
        d="M44 52Q22 24 4 34q8 4 8 10q-8 0 -8 6q8 2 10 8q-6 2 -6 6q18 6 36 -2zM56 52Q78 24 96 34q-8 4 -8 10q8 0 8 6q-8 2 -10 8q6 2 6 6q-18 6 -36 -2z"
        fill="#fff"
        opacity={0.75}
      />
      <path
        d="M8 82h40q10 0 10 -8M94 90H58q-12 0 -12 8M20 94h22"
        stroke={GOLD}
        strokeWidth={2.4}
        {...line}
      />
    </>
  ),

  // Dax Bloc
  "Scara B": (
    <>
      <path d="M10 18h80V110H10z" fill={NIGHT} opacity={0.5} />
      <path d="M30 42h40v60H30z" fill={NIGHT} />
      <path
        d="M33 45h16v57H33zM51 45h16v57H51z"
        fill="currentColor"
        opacity={0.55}
      />
      <path d="M36 50h10v22H36zM54 50h10v22H54z" fill={GOLD} opacity={0.8} />
      <path d="M22 34h56l4 7H18z" fill="#fff" opacity={0.85} />
      <text
        x={50}
        y={32}
        textAnchor="middle"
        fontSize={17}
        fontWeight={800}
        fill="#fff"
      >
        B
      </text>
      <path d="M76 54h8v18h-8z" fill="#fff" opacity={0.8} />
      {range(6).map((i) => (
        <circle
          key={i}
          cx={78.5 + (i % 2) * 3}
          cy={58 + Math.floor(i / 2) * 5}
          r={1}
          fill={NIGHT}
        />
      ))}
    </>
  ),
  "Cypher în Curte": (
    <>
      <path d="M0 22h14v60H0zM86 22h14v60H86z" fill={NIGHT} opacity={0.6} />
      <ellipse cx={50} cy={86} rx={46} ry={15} fill="#fff" opacity={0.25} />
      {range(5).map((i) => (
        <g
          key={i}
          transform={`translate(${14 + i * 18} ${[58, 48, 45, 48, 58][i]})`}
          fill={NIGHT}
        >
          <circle r={5.5} />
          <path d="M-8 34V15q0 -8 8 -8t8 8v19z" />
        </g>
      ))}
      <path d="M28 78h44v20H28z" fill="#fff" />
      <path d="M36 78v-6h28v6" stroke="#fff" strokeWidth={3} {...line} />
      <g fill={NIGHT}>
        <circle cx={38} cy={88} r={7} />
        <circle cx={62} cy={88} r={7} />
      </g>
      <g fill="currentColor">
        <circle cx={38} cy={88} r={3} />
        <circle cx={62} cy={88} r={3} />
      </g>
      <path d="M47 82h6v5h-6z" fill={GOLD} />
    </>
  ),
  "Lift Defect": (
    <>
      <path d="M20 24h60v78H20z" fill="#fff" opacity={0.75} />
      <path d="M26 34h48v68H26z" fill={NIGHT} />
      <path d="M26 34h17l-5 68H26zM74 34H60l5 68h9z" fill="#9aa0ad" />
      <path d="M50 44v12" stroke={GOLD} strokeWidth={1.4} />
      <circle cx={50} cy={59} r={4} fill={GOLD} />
      <path d="M50 60L38 102h24z" fill={GOLD} opacity={0.25} />
      <text
        x={50}
        y={32}
        textAnchor="middle"
        fontSize={7}
        fontWeight={800}
        fill="#e8223a"
      >
        E R R
      </text>
      <g transform="rotate(-8 50 78)">
        <path d="M14 72h72v12H14z" fill={GOLD} />
        {range(7).map((i) => (
          <path key={i} d={`M${16 + i * 11} 84l6 -12h4l-6 12z`} fill={NIGHT} />
        ))}
      </g>
    </>
  ),
  "Microfon Vechi": (
    <>
      <path d="M50 74v26M32 102h36" stroke={NIGHT} strokeWidth={5} {...line} />
      <path
        d="M28 44v10q0 20 22 20t22 -20V44"
        stroke={NIGHT}
        strokeWidth={4}
        {...line}
      />
      <rect x={34} y={18} width={32} height={48} rx={16} fill="#e6e8ee" />
      {range(6).map((i) => (
        <path
          key={i}
          d={`M37 ${26 + i * 6}h26`}
          stroke={NIGHT}
          strokeWidth={2}
          opacity={0.7}
        />
      ))}
      <path d="M47 18h6v48h-6z" fill="#fff" />
      <path d="M34 42h32v5H34z" fill={GOLD} />
      <path
        d="M18 30q-8 14 0 28M82 30q8 14 0 28"
        stroke="#fff"
        strokeWidth={2}
        opacity={0.7}
        {...line}
      />
    </>
  ),
  "Graffiti Auriu": (
    <>
      <g stroke={NIGHT} strokeWidth={1} opacity={0.45}>
        {range(10).map((r) => (
          <path
            key={r}
            d={`M0 ${20 + r * 9}h100${range(6)
              .map((c) => `M${c * 20 + (r % 2) * 10} ${20 + r * 9}v9`)
              .join("")}`}
            fill="none"
          />
        ))}
      </g>
      <g transform="translate(6 0) scale(.82)">
        <Crown />
      </g>
      <path
        d="M26 60v18M44 64v26M62 60v14"
        stroke={GOLD}
        strokeWidth={2.6}
        {...line}
      />
      <g transform="rotate(14 82 78)">
        <path d="M74 66h16v34H74z" fill="#fff" />
        <path d="M74 76h16v12H74z" fill="currentColor" />
        <path d="M77 60h10v6H77z" fill={NIGHT} />
        <path d="M80 55h4v5h-4z" fill={GOLD} />
      </g>
    </>
  ),
  "Ultimul Etaj": (
    <>
      <circle cx={70} cy={36} r={16} fill="#fff" opacity={0.9} />
      <circle cx={64} cy={32} r={3} fill="currentColor" opacity={0.3} />
      <circle cx={75} cy={42} r={4} fill="currentColor" opacity={0.3} />
      <Skyline y={104} />
      <path d="M8 72h64V140H8z" fill={NIGHT} />
      <path d="M4 68h72v5H4z" fill={NIGHT} />
      <path
        d="M18 68V38M11 44h14M13 50h10"
        stroke={NIGHT}
        strokeWidth={2}
        {...line}
      />
      <circle cx={46} cy={45} r={5} fill={NIGHT} />
      <path d="M39 68V58q0 -7 7 -7t7 7v10z" fill={NIGHT} />
      <g fill={GOLD}>
        <path d="M16 80h8v9h-8zM34 80h8v9h-8zM52 80h8v9h-8zM25 94h8v9h-8z" />
      </g>
    </>
  ),
  "Regele Cartierului": (
    <>
      <Rays
        x={50}
        y={50}
        n={20}
        from={34}
        to={60}
        color={GOLD}
        width={2}
        opacity={0.5}
      />
      <g transform="translate(0 -4)">
        <Crown />
      </g>
      <Skyline y={118} />
    </>
  ),
  "Blocul de Aur": (
    <>
      <Rays
        x={50}
        y={50}
        n={30}
        from={14}
        to={74}
        color={GOLD}
        width={2}
        opacity={0.5}
      />
      <path d="M32 22h36V130H32z" fill={GOLD} />
      <path d="M68 22l12 8V130H68z" fill="#b97a0a" />
      <path d="M32 22l12 -7h36l-12 7zM80 15v15L68 22z" fill="#fff3c4" />
      {range(18).map((i) => (
        <path
          key={i}
          d={`M${36 + (i % 3) * 10.5} ${29 + Math.floor(i / 3) * 12}h7v7h-7z`}
          fill={i % 5 === 1 ? "#fff" : "#7a4a00"}
        />
      ))}
      <Star x={17} y={42} size={0.5} fill="#fff" />
      <Star x={90} y={70} size={0.4} fill="#fff" />
    </>
  ),

  // Lumi
  "Bec Pâlpâind": (
    <>
      <path d="M50 0v22" stroke={NIGHT} strokeWidth={2.4} />
      <path d="M42 20h16v13H42z" fill={NIGHT} />
      <circle cx={50} cy={58} r={36} fill={GOLD} opacity={0.22} />
      <path
        d="M43 33h14q0 7 6 12a19 19 0 1 1 -26 0q6 -5 6 -12z"
        fill="#fff"
        opacity={0.9}
      />
      <path
        d="M45 62l3 -10l4 8l4 -8l-1 12"
        stroke="#e08a00"
        strokeWidth={2.2}
        {...line}
      />
      <g stroke={GOLD} strokeWidth={2.4} {...line}>
        <path
          d="M18 44l-8 -4M16 62H6M82 44l8 -4M84 62h10M24 80l-6 6M76 80l6 6"
          strokeDasharray="5 3"
        />
      </g>
    </>
  ),
  "Primul Sintetizator": (
    <>
      <path
        d="M0 46q12 -18 25 0t25 0t25 0t25 0"
        stroke="#fff"
        strokeWidth={2}
        opacity={0.7}
        {...line}
        transform="translate(0 -14)"
      />
      <path d="M8 46h84v50H8z" fill={NIGHT} />
      {range(6).map((i) => (
        <g key={i}>
          <circle cx={18 + i * 10} cy={55} r={3.4} fill="currentColor" />
          <path
            d={`M${18 + i * 10} 55l${[2, -2, 0, 2.4, -1, 1][i]} -3`}
            stroke="#fff"
            strokeWidth={1.2}
          />
        </g>
      ))}
      <path d="M76 51h11v8H76z" fill={GREEN} />
      {range(10).map((i) => (
        <path key={i} d={`M${12 + i * 7.7} 65h7v28h-7z`} fill="#fff" />
      ))}
      {[0, 1, 3, 4, 5, 7, 8].map((i) => (
        <path key={i} d={`M${17 + i * 7.7} 65h4.4v17h-4.4z`} fill={NIGHT} />
      ))}
    </>
  ),
  "Linie Violet": (
    <>
      <path
        d="M50 46L-10 112M50 46L110 112M50 46L24 112M50 46L76 112"
        stroke="#fff"
        strokeWidth={1.4}
        opacity={0.6}
      />
      <path
        d="M8 112V56q0 -34 42 -34t42 34v56"
        stroke={NIGHT}
        strokeWidth={6}
        opacity={0.7}
        {...line}
      />
      <rect x={30} y={34} width={40} height={54} rx={9} fill="#fff" />
      <path d="M34 44h32v19H34z" fill={NIGHT} />
      <path d="M30 69h40v6H30z" fill="currentColor" />
      <circle cx={38} cy={81} r={3.2} fill={GOLD} />
      <circle cx={62} cy={81} r={3.2} fill={GOLD} />
      <path d="M38 81L14 112h26zM62 81L60 112h26z" fill={GOLD} opacity={0.35} />
    </>
  ),
  "Cablu Jack": (
    <>
      <path
        d="M-4 92q26 8 34 -14t-8 -32t-4 -22t34 8t-2 40t26 18"
        stroke={NIGHT}
        strokeWidth={6}
        {...line}
      />
      <path
        d="M-4 92q26 8 34 -14t-8 -32t-4 -22t34 8t-2 40t26 18"
        stroke="#fff"
        strokeWidth={1.6}
        opacity={0.6}
        {...line}
      />
      <g transform="rotate(-38 78 88)">
        <path d="M70 82h20v14H70z" fill={NIGHT} />
        <path d="M90 85h16v8H90z" fill={GOLD} />
        <path d="M106 86h7l3 3l-3 3h-7z" fill="#fff" />
      </g>
      <path
        d="M78 46l4 -9M86 52l9 -4M84 62l9 4"
        stroke={GOLD}
        strokeWidth={2.4}
        {...line}
      />
    </>
  ),
  "Laser Verde": (
    <>
      <path d="M0 18h100v7H0z" fill={NIGHT} />
      {range(5).map((i) => (
        <g key={i}>
          <path
            d={`M${12 + i * 19} 24L${100 - i * 25} 112`}
            stroke={GREEN}
            strokeWidth={5}
            opacity={0.3}
          />
          <path
            d={`M${12 + i * 19} 24L${100 - i * 25} 112`}
            stroke={GREEN}
            strokeWidth={1.6}
          />
          <path d={`M${8 + i * 19} 23h8v6h-8z`} fill={NIGHT} />
        </g>
      ))}
      <Crowd y={92} />
    </>
  ),
  "Puls 128": (
    <>
      {range(11).map((i) => (
        <path
          key={i}
          d={`M${7 + i * 8} 96v-${[14, 26, 20, 40, 30, 52, 34, 44, 22, 30, 16][i]}`}
          stroke="#fff"
          strokeWidth={5}
          opacity={0.35}
          strokeLinecap="round"
        />
      ))}
      <text
        x={50}
        y={46}
        textAnchor="middle"
        fontSize={30}
        fontWeight={800}
        fill="#fff"
      >
        128
      </text>
      <path
        d="M0 74h26l6 -14l8 30l9 -40l8 34l5 -10h38"
        stroke={NIGHT}
        strokeWidth={6}
        opacity={0.5}
        {...line}
      />
      <path
        d="M0 74h26l6 -14l8 30l9 -40l8 34l5 -10h38"
        stroke={GOLD}
        strokeWidth={2.6}
        {...line}
      />
    </>
  ),
  "Aurora Digitală": (
    <>
      {[GREEN, "#9ed8ff", "#ff9ec4"].map((color, i) => (
        <path
          key={color}
          d={`M-5 ${34 + i * 12}q20 -22 42 -4t36 -6t34 -2v26q-18 -8 -34 4t-36 2t-42 8z`}
          fill={color}
          opacity={0.5}
        />
      ))}
      {range(14).map((i) => (
        <path
          key={i}
          d={`M${(i * 29 + 4) % 98} ${(i * 11 + 16) % 46}h1.8v1.8h-1.8z`}
          fill="#fff"
        />
      ))}
      <path
        d="M0 96h8v-8h8v-8h8v-8h8v8h8v8h8v-8h8v-8h8v-8h8v-8h6v8h8v8h8v8h6V140H0z"
        fill={NIGHT}
      />
      <path d="M24 72h8v5h-8zM72 56h6v5h-6z" fill="#fff" />
    </>
  ),
  "Lumină Totală": (
    <>
      <Rays x={50} y={54} n={36} from={22} to={78} width={2} opacity={0.6} />
      <Rays
        x={50}
        y={54}
        n={12}
        from={24}
        to={50}
        color={GOLD}
        width={3.4}
        opacity={0.9}
      />
      {["#ff9ec4", GOLD, GREEN, "#9ed8ff"].map((color, i) => (
        <circle
          key={color}
          cx={50}
          cy={54}
          r={33 - i * 3}
          fill="none"
          stroke={color}
          strokeWidth={2.4}
        />
      ))}
      <circle cx={50} cy={54} r={20} fill="#fff" />
      <path d="M50 40L63 63H37z" fill="currentColor" opacity={0.75} />
      <path d="M50 40L50 63H37z" fill={NIGHT} opacity={0.25} />
    </>
  ),
};

export const hasArt = (title: string) => title in ART;

/** The drawing of a card, or nothing for a title without one. */
export function CardArt({ title, color }: { title: string; color: string }) {
  if (!hasArt(title)) return null;
  return (
    <svg
      data-card-art={title}
      aria-hidden
      viewBox="0 0 100 140"
      preserveAspectRatio="xMidYMin slice"
      className="absolute inset-0 -z-10 size-full font-display"
      style={{ color }}
    >
      {ART[title]}
    </svg>
  );
}
