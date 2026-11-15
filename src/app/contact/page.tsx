import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Mail, MessageCircle } from "lucide-react";
import { CONTACT_EMAIL, whatsappLink } from "@/lib/siteConfig";

export const metadata = {
  title: "Contact — foodpatrons",
  description: "Get in touch with foodpatrons: report a wrong listing, ask about listing your restaurant, or advertise.",
};

export default function ContactPage() {
  const whatsapp = whatsappLink("Hi foodpatrons, ");

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold text-foreground">Contact us</h1>
        <p className="mt-3 text-muted-foreground">The quickest way to reach us is by email{whatsapp ? " or WhatsApp" : ""}.</p>

        <div className="mt-6 flex flex-col gap-3">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary"
          >
            <Mail className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-bold text-foreground">Email</p>
              <p className="text-sm text-muted-foreground">{CONTACT_EMAIL}</p>
            </div>
          </a>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary"
            >
              <MessageCircle className="h-5 w-5 text-[#25D366]" />
              <div>
                <p className="text-sm font-bold text-foreground">WhatsApp</p>
                <p className="text-sm text-muted-foreground">Start a chat</p>
              </div>
            </a>
          )}
        </div>

        <h2 className="mt-10 text-lg font-bold text-foreground">What to contact us about</h2>
        <ul className="mt-3 flex flex-col gap-3 text-sm text-foreground/80">
          <li className="rounded-2xl border border-border bg-card p-4">
            <p className="font-bold text-foreground">A listing is wrong or a place has closed</p>
            <p className="mt-0.5 text-muted-foreground">
              Email us the restaurant&apos;s name and what&apos;s wrong, and we&apos;ll check it.
            </p>
          </li>
          <li className="rounded-2xl border border-border bg-card p-4">
            <p className="font-bold text-foreground">You run a restaurant</p>
            <p className="mt-0.5 text-muted-foreground">
              See{" "}
              <Link href="/list-your-business" className="font-semibold text-primary underline">
                how to list or claim your restaurant
              </Link>{" "}
              — it&apos;s free for now.
            </p>
          </li>
          <li className="rounded-2xl border border-border bg-card p-4">
            <p className="font-bold text-foreground">Advertising</p>
            <p className="mt-0.5 text-muted-foreground">
              Placements and prices are on the{" "}
              <Link href="/advertise" className="font-semibold text-primary underline">
                advertise page
              </Link>
              .
            </p>
          </li>
        </ul>
      </main>
      <Footer />
    </div>
  );
}
