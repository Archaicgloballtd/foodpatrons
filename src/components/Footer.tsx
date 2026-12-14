import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "./Logo";
import { BurgerIcon, PizzaIcon, DrinkIcon, DonutIcon, NoodleBowlIcon } from "./FoodIcons";
import NewsletterSignup from "./NewsletterSignup";

export default function Footer({ adSlot }: { adSlot?: ReactNode }) {
  return (
    <footer className="relative bg-gradient-to-b from-white to-accent/50 px-6 py-10 text-center text-sm text-muted-foreground">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-sunny via-primary via-40% to-brand-purple" />
      {adSlot}
      <div className="mb-8">
        <NewsletterSignup />
      </div>
      <div className="mb-4 flex items-center justify-center gap-3 opacity-70" aria-hidden="true">
        <BurgerIcon size={22} />
        <PizzaIcon size={22} />
        <DrinkIcon size={22} />
        <DonutIcon size={22} />
        <NoodleBowlIcon size={22} />
      </div>
      <div className="flex flex-col items-center gap-2">
        <LogoMark size={32} />
        <p className="font-semibold text-foreground">foodpatrons</p>
        <p className="text-primary">Find restaurant deals and book tables in Dhaka.</p>
      </div>
      <p className="mt-4">© {new Date().getFullYear()} foodpatrons. All rights reserved.</p>
      <p className="mt-1 text-xs">
        Some restaurant details ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline hover:text-foreground">
          OpenStreetMap contributors
        </a>
        .
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
        <Link href="/about" className="text-muted-foreground underline hover:text-foreground">
          About
        </Link>
        <Link href="/contact" className="text-muted-foreground underline hover:text-foreground">
          Contact
        </Link>
        <Link href="/list-your-business" className="text-muted-foreground underline hover:text-foreground">
          List your business
        </Link>
        <Link href="/guides" className="text-muted-foreground underline hover:text-foreground">
          Guides
        </Link>
        <Link href="/advertise" className="text-muted-foreground underline hover:text-foreground">
          Advertise with us
        </Link>
        <Link href="/privacy" className="text-muted-foreground underline hover:text-foreground">
          Privacy policy
        </Link>
        <Link href="/terms" className="text-muted-foreground underline hover:text-foreground">
          Terms of service
        </Link>
      </div>
    </footer>
  );
}
