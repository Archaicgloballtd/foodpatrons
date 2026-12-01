"use client";

// The animated illustrations beside the home page's big sections. They are drawn
// as SVG in the page, so there is no picture file that can fail to load, and they
// move with CSS alone (see "Home page scenes" in globals.css). Decorative only:
// no restaurant names, prices or ratings that could be mistaken for real ones.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const INK = "#33196b";

function Scene({ id, from, to, children }: { id: string; from: string; to: string; children: ReactNode }) {
  const ref = useRef<SVGSVGElement>(null);

  // A picture moves only while most of it is on screen. Several redrawing at
  // once made the page stutter.
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const observer = new IntersectionObserver(
      ([entry]) => svg.toggleAttribute("data-paused", entry.intersectionRatio < 0.55),
      { threshold: [0, 0.55] },
    );
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <svg ref={ref} viewBox="0 0 400 400" aria-hidden="true" focusable="false" className="block h-full w-full">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${id}-bg)`} />
      {children}
    </svg>
  );
}

/** Places a group, then animates it. The two need separate elements: a CSS
 * animation would otherwise overwrite the position. */
function Move({
  x = 0,
  y = 0,
  anim,
  delay = 0,
  vars,
  children,
}: {
  x?: number;
  y?: number;
  anim: string;
  delay?: number;
  vars?: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`sc ${anim}`} style={{ animationDelay: `${delay}s`, ...vars } as CSSProperties}>
        {children}
      </g>
    </g>
  );
}

function Emoji({ size, children }: { size: number; children: string }) {
  return (
    <text textAnchor="middle" dominantBaseline="central" fontSize={size}>
      {children}
    </text>
  );
}

/** A round sticker with a food or party emoji in it. */
function Sticker({ emoji, ring, r = 30 }: { emoji: string; ring: string; r?: number }) {
  return (
    <>
      <circle r={r + 5} fill={ring} />
      <circle r={r} fill="#fff" />
      <Emoji size={r * 1.15}>{emoji}</Emoji>
    </>
  );
}

function Rays({ opacity = 0.22, turning = true }: { opacity?: number; turning?: boolean }) {
  return (
    <Move x={200} y={200} anim={turning ? "sc-turn" : "sc-still"}>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M0 0 L-38 -300 L38 -300 Z" fill="#fff" opacity={opacity} transform={`rotate(${i * 30})`} />
      ))}
    </Move>
  );
}

const CONFETTI = ["#ff3d71", "#ffc42e", "#7c3aed", "#0d9f94", "#ee4b12", "#2563eb"];

function Pin({ color, children }: { color: string; children: ReactNode }) {
  return (
    <>
      <path d="M0 0C-8 -16 -30 -30 -30 -52a30 30 0 1 1 60 0C30 -30 8 -16 0 0Z" fill={color} stroke="#fff" strokeWidth="4" />
      <circle cy="-52" r="19" fill="#fff" />
      <g transform="translate(0 -52)">{children}</g>
    </>
  );
}

// ───────────────────────── find deals and book tables ─────────────────────────

export function FindScene() {
  return (
    <Scene id="find" from="#ffe45c" to="#ff8a3d">
      <Rays />

      {/* A plate of biryani */}
      <ellipse cx="200" cy="304" rx="140" ry="26" fill="#a83e0a" opacity="0.28" />
      <ellipse cx="200" cy="262" rx="142" ry="62" fill="#fff" />
      <ellipse cx="200" cy="259" rx="112" ry="46" fill="#ffe3cc" />
      <path d="M104 262c8-52 52-80 98-80s86 28 94 80c-34 28-158 28-192 0Z" fill="#f59f00" />
      <path d="M130 244c18-38 48-50 74-48-26 8-46 28-52 56Z" fill="#ffd43b" />
      {[
        [150, 232], [176, 214], [206, 238], [232, 210], [256, 246], [138, 262], [190, 266], [226, 270], [268, 266], [165, 252],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="7" ry="2.6" fill="#fff9db" transform={`rotate(${i * 47} ${x} ${y})`} />
      ))}
      {/* drumstick, egg, greens and chillies */}
      <path d="M212 232c10-30 52-32 60-8s-22 38-44 30l-18 16-12-12Z" fill="#a8430f" />
      <circle cx="196" cy="276" r="7" fill="#fff" />
      <ellipse cx="156" cy="250" rx="24" ry="19" fill="#fff" />
      <circle cx="158" cy="250" r="10" fill="#fab005" />
      <path d="M180 208c-4-22 12-32 28-30-2 18-10 28-28 30Z" fill="#2f9e44" />
      <path d="M190 212c14-16 34-14 42-4-14 10-28 12-42 4Z" fill="#40c057" />
      <path d="M244 268q22 4 34-12" stroke="#e03131" strokeWidth="8" fill="none" strokeLinecap="round" />

      {[150, 200, 250].map((x, i) => (
        <Move key={x} x={x} y={164} anim="sc-steam" delay={i * 0.7}>
          <path d="M0 0c-14-14 14-24 0-40s10-24 2-34" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
        </Move>
      ))}

      {/* A magnifying glass looking the food over */}
      <Move x={150} y={214} anim="sc-search">
        <rect x="30" y="38" width="70" height="20" rx="10" fill={INK} transform="rotate(45 30 38)" />
        <circle r="52" fill="#a5d8ff" fillOpacity="0.28" stroke={INK} strokeWidth="12" />
        <path d="M-32 -14a36 36 0 0 1 22-22" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
      </Move>

      <Move x={322} y={160} anim="sc-ripple">
        <ellipse rx="30" ry="9" fill="none" stroke="#fff" strokeWidth="5" />
      </Move>
      <Move x={322} y={158} anim="sc-hop">
        <Pin color="#e8200c">
          <Emoji size={22}>🍽️</Emoji>
        </Pin>
      </Move>

      <Move x={66} y={96} anim="sc-float">
        <Sticker emoji="🍕" ring="#ff3d71" />
      </Move>
      <Move x={178} y={68} anim="sc-float" delay={-1.1}>
        <Sticker emoji="🍔" ring="#7c3aed" r={27} />
      </Move>
      <Move x={348} y={226} anim="sc-float" delay={-0.5}>
        <Sticker emoji="🍜" ring="#0d9f94" r={25} />
      </Move>
      <Move x={58} y={346} anim="sc-float" delay={-1.8}>
        <Sticker emoji="🍰" ring="#c026d3" r={25} />
      </Move>
      <Move x={336} y={342} anim="sc-float" delay={-2.4}>
        <Sticker emoji="🥤" ring="#2563eb" r={27} />
      </Move>

      <Move x={66} y={164} anim="sc-swing">
        <path d="M-30 14h60v52L0 92-30 66Z" fill="#ff3d71" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <circle cy="28" r="5" fill="#fff" />
        <text y="62" textAnchor="middle" fontSize="30" fontWeight="800" fill="#fff">
          %
        </text>
        <path d="M0 28V0" stroke="#fff" strokeWidth="3" />
      </Move>
    </Scene>
  );
}

// ───────────────────────────── make reservations ─────────────────────────────

function Chair({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      <rect x="-34" y="-92" width="22" height="112" rx="11" fill="#5f3dc4" />
      <rect x="-34" y="6" width="66" height="22" rx="10" fill="#7048e8" />
      <path d="M-24 26l-6 62M22 26l6 62" stroke="#5f3dc4" strokeWidth="10" strokeLinecap="round" />
    </g>
  );
}

export function ReserveScene() {
  return (
    <Scene id="reserve" from="#d9ccff" to="#ffc2dd">
      <rect y="338" width="400" height="62" fill="#ffa8c5" />

      {/* A swinging lamp */}
      <Move x={200} y={0} anim="sc-sway">
        <path d="M0 0V74" stroke={INK} strokeWidth="4" />
        <path d="M-42 112c0-28 18-40 42-40s42 12 42 40Z" fill="#ffc42e" />
        <path d="M-40 112h80l52 150H-92Z" fill="#fff3bf" opacity="0.4" />
        <circle cy="116" r="10" fill="#fff9db" />
      </Move>

      <Move x={62} y={274} anim="sc-still">
        <Chair />
      </Move>
      <Move x={338} y={274} anim="sc-still">
        <Chair flip />
      </Move>

      {/* The table */}
      <path d="M190 280h20v76h-20z" fill="#a8430f" />
      <ellipse cx="200" cy="358" rx="52" ry="10" fill="#a8430f" />
      <path d="M92 270c0 0 6 46 30 40s24-4 40 2 22 6 38 0 22-8 40-2 24 6 38 0 30 6 30-40Z" fill="#ff5c7c" />
      <ellipse cx="200" cy="270" rx="110" ry="22" fill="#ff8aa1" />

      {[140, 260].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy="268" rx="34" ry="11" fill="#fff" />
          <ellipse cx={x} cy="265" rx="19" ry="7" fill={i ? "#40c057" : "#f59f00"} />
          <circle cx={x - 6} cy="262" r="4" fill="#e03131" />
          <circle cx={x + 8} cy="263" r="3" fill="#ffd43b" />
        </g>
      ))}
      {/* two glasses of juice */}
      {[
        [168, "#ff922b"],
        [226, "#e64980"],
      ].map(([x, juice]) => (
        <g key={x} transform={`translate(${x} 232)`}>
          <path d="M-11 0h22l-4 32h-14Z" fill="#fff" opacity="0.75" />
          <path d="M-9 9h18l-3 21h-12Z" fill={juice as string} />
          <path d="M3 10L13 -16" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <rect x="194" y="226" width="12" height="38" rx="3" fill="#fff" />
      <Move x={200} y={224} anim="sc-flicker">
        <path d="M0 0c-11 0-10-12 0-26 10 14 11 26 0 26Z" fill="#ff922b" />
        <path d="M0 -2c-5 0-5-6 0-13 5 7 5 13 0 13Z" fill="#fff3bf" />
      </Move>
      {[
        [112, "❤️", 0],
        [292, "💜", -2.2],
        [148, "✨", -3.3],
        [256, "💛", -1.1],
      ].map(([x, emoji, delay]) => (
        <Move key={x} x={x as number} y={322} anim="sc-rise" delay={delay as number}>
          <Emoji size={32}>{emoji as string}</Emoji>
        </Move>
      ))}

      {/* Calendar with the chosen day */}
      <Move x={88} y={108} anim="sc-float">
        <rect x="-52" y="-50" width="104" height="104" rx="16" fill="#fff" />
        <path d="M-52 -34a16 16 0 0 1 16-16h72a16 16 0 0 1 16 16v12H-52Z" fill="#ee4b12" />
        <path d="M-26 -58v18M26 -58v18" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        {[0, 1, 2].flatMap((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect key={`${row}-${col}`} x={-40 + col * 22} y={-10 + row * 20} width="14" height="12" rx="3" fill="#e5dbff" />
          )),
        )}
        <circle cx="11" cy="16" r="14" fill="#7c3aed" />
        <path d="M4 16l5 5 9-10" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Move>

      {/* Clock */}
      <Move x={322} y={100} anim="sc-float" delay={-1.4}>
        <circle r="48" fill="#ffc42e" />
        <circle r="38" fill="#fff" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 -33v6" stroke={INK} strokeWidth="3" transform={`rotate(${i * 30})`} />
        ))}
        <g className="sc-hand" style={{ animationDuration: "4s" }}>
          <path d="M0 0V-28" stroke="#ee4b12" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g className="sc-hand" style={{ animationDuration: "48s" }}>
          <path d="M0 0H18" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </g>
        <circle r="5" fill={INK} />
      </Move>

      {/* "Booked" ticket with confetti */}
      {CONFETTI.map((color, i) => {
        const angle = (i / CONFETTI.length) * Math.PI * 2;
        return (
          <Move
            key={color}
            x={200}
            y={166}
            anim="sc-burst"
            delay={0.3}
            vars={{ "--dx": `${Math.round(Math.cos(angle) * 104)}px`, "--dy": `${Math.round(Math.sin(angle) * 56)}px` }}
          >
            <rect x="-6" y="-4" width="12" height="8" rx="2" fill={color} />
          </Move>
        );
      })}
      <Move x={200} y={166} anim="sc-beat">
        <rect x="-82" y="-26" width="164" height="52" rx="26" fill="#fff" stroke="#12b886" strokeWidth="4" />
        <circle cx="-54" r="16" fill="#12b886" />
        <path d="M-62 0l6 6 11-12" stroke="#fff" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="18" y="7" textAnchor="middle" fontSize="20" fontWeight="800" fill={INK}>
          Booked!
        </text>
      </Move>
    </Scene>
  );
}

// ───────────────────────────── offers and deals ──────────────────────────────

const FLYING: [string, number, number, number, string][] = [
  // emoji, across, up, delay, ring colour
  ["🍕", -128, -112, 0, "#ff3d71"],
  ["🍔", -52, -172, 0.45, "#7c3aed"],
  ["🍩", 54, -170, 0.9, "#ee4b12"],
  ["🍗", 128, -106, 1.35, "#2563eb"],
  ["🍦", 2, -112, 1.8, "#0d9f94"],
];

export function OffersScene() {
  return (
    <Scene id="offers" from="#fff08a" to="#63e6be">
      {/* Held still here: this picture already has plenty moving. */}
      <Rays opacity={0.28} turning={false} />

      {Array.from({ length: 9 }, (_, i) => (
        <Move key={i} x={22 + ((i * 97) % 360)} y={0} anim="sc-fall" delay={-(i * 0.67)}>
          <rect x="-5" y="-8" width="10" height="16" rx="3" fill={CONFETTI[i % CONFETTI.length]} />
        </Move>
      ))}

      <ellipse cx="200" cy="356" rx="116" ry="16" fill="#087f5b" opacity="0.25" />

      {FLYING.map(([emoji, dx, dy, delay, ring]) => (
        <Move key={emoji} x={200} y={236} anim="sc-burst" delay={delay} vars={{ "--dx": `${dx}px`, "--dy": `${dy}px` }}>
          <Sticker emoji={emoji} ring={ring} r={27} />
        </Move>
      ))}

      {/* The box */}
      <rect x="112" y="234" width="176" height="118" rx="12" fill="#ff3d71" />
      <rect x="184" y="234" width="32" height="118" fill="#ffc42e" />
      <rect x="112" y="234" width="176" height="14" fill="#c2255c" opacity="0.4" />
      <Move x={200} y={222} anim="sc-lid">
        <rect x="-102" y="-18" width="204" height="36" rx="10" fill="#ff6b95" />
        <rect x="-18" y="-18" width="36" height="36" fill="#ffd43b" />
        <path d="M-4 -18c-14-40-62-36-52-8 6 14 34 12 52 8ZM4 -18c14-40 62-36 52-8-6 14-34 12-52 8Z" fill="#ffc42e" />
        <circle cy="-20" r="13" fill="#fab005" />
      </Move>

      {[
        [66, 296, 0],
        [336, 282, -0.8],
        [344, 70, -1.5],
        [56, 78, -0.4],
      ].map(([x, y, delay]) => (
        <Move key={`${x}-${y}`} x={x} y={y} anim="sc-coin" delay={delay}>
          <circle r="27" fill="#f08c00" />
          <circle r="21" fill="#ffd43b" />
          <text textAnchor="middle" dominantBaseline="central" fontSize="26" fontWeight="800" fill="#a65a00">
            ৳
          </text>
        </Move>
      ))}
    </Scene>
  );
}

// ─────────────────────────── what's happening nearby ──────────────────────────

const BUNTING = ["#ff3d71", "#ffc42e", "#7c3aed", "#0d9f94", "#ee4b12", "#2563eb", "#ff3d71", "#ffc42e", "#7c3aed"];

export function NearbyScene() {
  return (
    <Scene id="nearby" from="#d3f9d8" to="#b2f2bb">
      {/* A little town: parks, blocks, a river and roads */}
      {[
        [26, 108, 86, 64, "#ffd8a8"],
        [286, 96, 92, 56, "#d0bfff"],
        [30, 296, 74, 76, "#fcc2d7"],
        [262, 292, 108, 74, "#ffec99"],
        [152, 120, 72, 48, "#a5d8ff"],
      ].map(([x, y, w, h, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="12" fill={fill as string} />
      ))}
      {[
        [138, 330], [160, 352], [184, 326], [360, 210], [342, 236], [40, 206], [66, 224],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="14" fill="#37b24d" />
      ))}
      <path d="M-20 262C80 214 130 296 220 262S340 180 430 196" stroke="#4dabf7" strokeWidth="34" fill="none" />
      <path d="M-10 186H410M128 80V420M-10 380C120 352 250 392 410 330M256 80c-10 120 40 190 20 340" stroke="#fff" strokeWidth="15" fill="none" />
      <path d="M-10 186H410" stroke="#ffd43b" strokeWidth="5" fill="none" />

      <path className="sc-march" d="M76 344C130 300 96 232 168 222S250 270 306 232" stroke="#7c3aed" strokeWidth="7" strokeDasharray="2 14" strokeLinecap="round" fill="none" />

      {[0, 1].map((i) => (
        <Move key={i} x={76} y={344} anim="sc-ripple" delay={i}>
          <circle r="28" fill="#2563eb" opacity="0.35" />
        </Move>
      ))}
      <circle cx="76" cy="344" r="13" fill="#2563eb" stroke="#fff" strokeWidth="5" />

      {(
        [
          [100, 190, "#ff3d71", "🎉", 0],
          [214, 234, "#ee4b12", "🍜", 0.5],
          [318, 222, "#7c3aed", "🎵", 1],
          [212, 348, "#0d9f94", "🍔", 1.5],
        ] as [number, number, string, string, number][]
      ).map(([x, y, color, emoji, delay]) => (
        <g key={emoji}>
          <Move x={x} y={y + 2} anim="sc-ripple" delay={delay}>
            <ellipse rx="30" ry="9" fill="none" stroke={color} strokeWidth="5" />
          </Move>
          <Move x={x} y={y} anim="sc-hop" delay={delay}>
            <Pin color={color}>
              <Emoji size={22}>{emoji}</Emoji>
            </Pin>
          </Move>
        </g>
      ))}

      {[
        [44, "#ff3d71", 0],
        [172, "#ffc42e", -2.6],
        [352, "#2563eb", -4.4],
      ].map(([x, color, delay]) => (
        <Move key={x} x={x as number} y={420} anim="sc-balloon" delay={delay as number}>
          <ellipse rx="19" ry="23" fill={color as string} />
          <path d="M-5 25h10l-5-5Z" fill={color as string} />
          <path d="M0 25c-9 14 9 22 0 38" stroke={INK} strokeWidth="2" fill="none" />
          <ellipse cx="-7" cy="-8" rx="4" ry="7" fill="#fff" opacity="0.6" />
        </Move>
      ))}

      {/* Festival flags */}
      <Move x={200} y={14} anim="sc-sway">
        <path d="M-212 0Q0 56 212 0" stroke={INK} strokeWidth="3" fill="none" />
        {BUNTING.map((color, i) => {
          const t = (i + 0.5) / BUNTING.length;
          const x = -212 + 424 * t;
          const y = 112 * t * (1 - t);
          return <path key={i} d={`M${x - 17} ${y}h34l-17 38Z`} fill={color} />;
        })}
      </Move>
    </Scene>
  );
}

// ───────────────────────────── community chatter ─────────────────────────────

function Face({ skin, hair, shirt, long = false }: { skin: string; hair: string; shirt: string; long?: boolean }) {
  return (
    <>
      <circle r="45" fill="#fff" />
      {long && <path d="M-28 22C-36 -34 36 -34 28 22Z" fill={hair} />}
      <path d="M-30 33c6-22 54-22 60 0a45 45 0 0 1-60 0Z" fill={shirt} />
      <circle cy="-2" r="22" fill={skin} />
      <path d="M-23 -6c-2-28 48-30 46 0-12-2-24-8-30-14-3 7-9 12-16 14Z" fill={hair} />
      <circle cx="-8" cy="-1" r="2.8" fill={INK} />
      <circle cx="8" cy="-1" r="2.8" fill={INK} />
      <path d="M-9 8q9 9 18 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  );
}

function Bubble({ color, flip = false, children }: { color: string; flip?: boolean; children: ReactNode }) {
  return (
    <>
      <path d={flip ? "M62 20l20 26-42-12Z" : "M-62 20l-20 26 42-12Z"} fill={color} />
      <rect x="-76" y="-34" width="152" height="68" rx="30" fill={color} />
      {children}
    </>
  );
}

export function CommunityScene() {
  return (
    <Scene id="community" from="#fff3a8" to="#ffb0c4">
      <Rays opacity={0.2} />

      {[
        [54, "❤️", 0],
        [122, "👍", -1.9],
        [212, "💛", -0.9],
        [286, "⭐", -3.1],
        [352, "💜", -2.4],
      ].map(([x, emoji, delay]) => (
        <Move key={x} x={x as number} y={396} anim="sc-rise" delay={delay as number}>
          <Emoji size={34}>{emoji as string}</Emoji>
        </Move>
      ))}

      <Move x={70} y={112} anim="sc-bob">
        <Face skin="#c68642" hair="#2b1a10" shirt="#7c3aed" />
      </Move>
      <Move x={226} y={92} anim="sc-chat">
        <Bubble color="#fff">
          <g transform="translate(-34 0)">
            <Emoji size={34}>😋</Emoji>
          </g>
          <g transform="translate(6 0)">
            <Emoji size={34}>🍛</Emoji>
          </g>
          <g transform="translate(45 0)">
            <Emoji size={30}>🔥</Emoji>
          </g>
        </Bubble>
      </Move>

      <Move x={330} y={208} anim="sc-bob" delay={-0.8}>
        <Face skin="#e0ac69" hair="#1b1b2f" shirt="#ee4b12" long />
      </Move>
      <Move x={176} y={202} anim="sc-chat" delay={1}>
        <Bubble color="#7c3aed" flip>
          <g transform="translate(-24 0)">
            <Emoji size={34}>😍</Emoji>
          </g>
          <g transform="translate(26 0)">
            <Emoji size={34}>👏</Emoji>
          </g>
        </Bubble>
      </Move>

      <Move x={72} y={308} anim="sc-bob" delay={-1.6}>
        <Face skin="#8d5524" hair="#120a05" shirt="#0d9f94" long />
      </Move>
      <Move x={226} y={310} anim="sc-chat" delay={2}>
        <Bubble color="#fff">
          {[-28, 0, 28].map((x, i) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <circle className="sc sc-dot" style={{ animationDelay: `${i * 0.18}s` }} r="9" fill="#ff3d71" />
            </g>
          ))}
        </Bubble>
      </Move>
    </Scene>
  );
}
