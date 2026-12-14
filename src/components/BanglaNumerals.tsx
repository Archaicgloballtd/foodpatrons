// Colourful Bangla numerals that decorate the two ends of the home page banner.

const COLOURS = [
  "bg-brand-sunny text-secondary",
  "bg-brand-coral text-white",
  "bg-brand-turquoise text-white",
  "bg-brand-purple text-white",
  "bg-white text-primary",
];

// Where each one sits down its side: height, how far in (grows on wider screens) and tilt.
const PLACES = [
  { top: "7%", inset: 0.04, tilt: -12 },
  { top: "25%", inset: 0.17, tilt: 10 },
  { top: "44%", inset: 0.06, tilt: -8 },
  { top: "63%", inset: 0.2, tilt: 14 },
  { top: "81%", inset: 0.05, tilt: -10 },
];

const tile =
  "flex items-center justify-center rounded-full font-extrabold leading-none shadow-lg ring-2 ring-white";

function Side({ digits, side }: { digits: string; side: "left" | "right" }) {
  return [...digits].map((digit, i) => {
    const { top, inset, tilt } = PLACES[i];
    const colour = COLOURS[(i + (side === "right" ? 2 : 0)) % COLOURS.length];
    return (
      <span
        key={digit}
        className="sc sc-bob absolute hidden md:block"
        style={{ top, [side]: `max(6px, calc((100vw - 1200px) * ${inset}))`, animationDelay: `${i * 0.35}s` }}
      >
        <span
          className={`${tile} h-[clamp(2.5rem,3.8vw,4.5rem)] w-[clamp(2.5rem,3.8vw,4.5rem)] text-[clamp(1.4rem,2.2vw,2.6rem)] ${colour}`}
          style={{ transform: `rotate(${side === "left" ? tilt : -tilt}deg)` }}
        >
          {digit}
        </span>
      </span>
    );
  });
}

/** Down both sides on tablets and computers. */
export function NumeralSides() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <Side digits="০১২৩৪" side="left" />
      <Side digits="৫৬৭৮৯" side="right" />
    </div>
  );
}

/** Phones have no room at the sides, so they get a single row underneath. */
export function NumeralRow() {
  return (
    <div aria-hidden="true" className="flex justify-center gap-1.5 md:hidden">
      {[..."০১২৩৪৫৬৭৮৯"].map((digit, i) => (
        <span key={digit} className="sc sc-bob block" style={{ animationDelay: `${i * 0.2}s` }}>
          <span className={`${tile} h-7 w-7 text-base ${COLOURS[i % COLOURS.length]}`}>{digit}</span>
        </span>
      ))}
    </div>
  );
}
