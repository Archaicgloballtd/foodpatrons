import Image from "next/image";
import { CalendarCheck, Heart, Tag } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";

const PERKS = [
  { icon: CalendarCheck, text: "Book a table in a couple of taps" },
  { icon: Tag, text: "Claim restaurant offers and earn points" },
  { icon: Heart, text: "Make food friends in the community" },
];

// The sign-in pages: a colourful picture panel beside the form. The photo is
// shown at well under its real width, so it stays sharp on high-density screens.
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:py-12">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-primary/10 lg:grid lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col justify-between bg-gradient-to-br from-secondary via-brand-purple to-primary text-white">
            <Image
              src="/brand/hero-people-hd.webp"
              alt="Friends from the foodpatrons community"
              width={2560}
              height={1356}
              sizes="(min-width: 1024px) 560px, 100vw"
              quality={90}
              priority
              className="h-auto w-full"
            />
            <div className="px-6 py-4 lg:px-8 lg:pb-8">
              <p className="text-xl font-extrabold leading-snug lg:text-3xl">
                Good food is better <span className="text-brand-sunny">with friends.</span>
              </p>
              <ul className="mt-4 hidden flex-col gap-2.5 lg:flex">
                {PERKS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 text-sm font-medium">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                      <Icon className="h-4 w-4" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col justify-center px-6 py-8 lg:px-10">
            <div className="mx-auto w-full max-w-sm">{children}</div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
