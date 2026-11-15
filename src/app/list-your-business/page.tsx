import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CalendarCheck, Tag, Star, UtensilsCrossed, MapPin, MessageCircle, Mail } from "lucide-react";
import { CONTACT_EMAIL, whatsappLink } from "@/lib/siteConfig";

export const metadata = {
  title: "List your restaurant — foodpatrons",
  description: "Get your restaurant listed on foodpatrons for free: reservations, offers, reviews and a menu page.",
};

const benefits = [
  { icon: MapPin, title: "A public listing page", text: "Your name, cuisine, address, opening hours, phone and a map pin, found through search, area and food-type pages." },
  { icon: CalendarCheck, title: "Table requests", text: "Diners request a table online. You confirm or decline each one from your dashboard." },
  { icon: Tag, title: "Offers", text: "Publish a discount or deal and diners can claim it. You set the terms and the end date." },
  { icon: UtensilsCrossed, title: "Menu", text: "Add your dishes and prices so people know what to expect." },
  { icon: Star, title: "Reviews you can reply to", text: "Diners can review your place, and you can reply publicly." },
];

const steps = [
  { title: "Check if you're already listed", text: "Many restaurants are already on foodpatrons. Search for yours first." },
  { title: "Create a restaurant account", text: "Choose “Restaurant owner”, then claim your existing listing, or add it if it's not there. You'll need your restaurant's name and a contact phone number." },
  { title: "We verify you", text: "We check that you run the restaurant before giving you access." },
  { title: "Manage it yourself", text: "Once approved, you can fix your details and add offers and menu items from your dashboard." },
];

export default function ListYourBusinessPage() {
  const whatsapp = whatsappLink("Hi, I'd like to list my restaurant on foodpatrons.");

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">For restaurant owners</p>
        <h1 className="mt-1 text-3xl font-extrabold text-foreground">List your restaurant on foodpatrons</h1>
        <p className="mt-3 text-muted-foreground">
          Get found by people looking for somewhere to eat, and let them request a table online.
        </p>

        <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <p className="text-lg font-bold text-foreground">Free for now</p>
          <p className="mt-1 text-sm text-foreground/80">
            Listing your restaurant, taking table requests and publishing offers cost nothing today. Paid promotion
            spots are a separate, optional extra — see{" "}
            <Link href="/advertise" className="font-semibold text-primary underline">
              Advertise with us
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/login?mode=signup&type=restaurant"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Create a restaurant account
            </Link>
            <Link
              href="/explore"
              className="rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Check if you&apos;re listed
            </Link>
          </div>
        </div>

        <h2 className="mt-10 text-xl font-bold text-foreground">What you get</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-4">
              <Icon className="h-5 w-5 text-primary" />
              <p className="mt-2 text-sm font-bold text-foreground">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-bold text-foreground">How it works</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">{step.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-xl font-bold text-foreground">Requirements</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-foreground/80">
          <li>You own or manage the restaurant.</li>
          <li>A working email address and a contact phone number.</li>
          <li>For a restaurant that isn&apos;t listed yet: its name, address and cuisine.</li>
        </ul>

        <h2 className="mt-10 text-xl font-bold text-foreground">Questions? Talk to us</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Message us on WhatsApp
            </a>
          )}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex items-center gap-2 rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
          >
            <Mail className="h-4 w-4 text-primary" />
            {CONTACT_EMAIL}
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
