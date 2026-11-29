"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut, useSession } from "@/lib/auth";
import { LogoMark } from "./Logo";
import AdminSummaryCards from "./AdminSummaryCards";
import AdminApplications from "./AdminApplications";
import AdminRestaurants from "./AdminRestaurants";
import AdminOffers from "./AdminOffers";
import AdminAds from "./AdminAds";
import AdminReservations from "./AdminReservations";
import AdminCoupons from "./AdminCoupons";
import AdminReviews from "./AdminReviews";
import AdminAnalytics from "./AdminAnalytics";
import AdminCommunity from "./AdminCommunity";
import AdminEvents from "./AdminEvents";
import AdminUsers from "./AdminUsers";
import AdminAgents from "./AdminAgents";
import AdminCommissions from "./AdminCommissions";
import AdminSpreadsheet from "./AdminSpreadsheet";

// The everyday tabs. Everything else sits behind "More" to keep this simple.
const MAIN_TABS = ["spreadsheets", "applications", "restaurants", "reservations"] as const;
const MORE_TABS = [
  "users",
  "offers",
  "events",
  "ads",
  "coupons",
  "reviews",
  "community",
  "agents",
  "commissions",
  "analytics",
] as const;
const TAB_LABELS: Partial<Record<Tab, string>> = { reservations: "bookings" };

type Tab =
  | "spreadsheets"
  | "applications"
  | "users"
  | "restaurants"
  | "offers"
  | "events"
  | "ads"
  | "reservations"
  | "coupons"
  | "reviews"
  | "community"
  | "agents"
  | "commissions"
  | "analytics";

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useSession();
  const [tab, setTab] = useState<Tab>("spreadsheets");
  const [showMore, setShowMore] = useState(false);
  const visibleTabs: Tab[] = showMore ? [...MAIN_TABS, ...MORE_TABS] : [...MAIN_TABS];

  async function handleLogout() {
    await signOut();
    router.push("/login");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin dashboard</h1>
            {user?.email && <p className="text-sm text-muted-foreground">Signed in as {user.email}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/70 hover:bg-muted"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>

      <div className="mt-6">
        <AdminSummaryCards />
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-border">
        {visibleTabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-semibold capitalize ${
              tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground"
            }`}
          >
            {TAB_LABELS[t] ?? t}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            // Closing "More" while on a hidden tab goes back to the first one.
            if (showMore && !(MAIN_TABS as readonly string[]).includes(tab)) setTab("spreadsheets");
            setShowMore(!showMore);
          }}
          aria-expanded={showMore}
          className="px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-primary"
        >
          {showMore ? "Less" : "More…"}
        </button>
      </div>

      <div className="mt-6">
        {tab === "spreadsheets" && <AdminSpreadsheet />}
        {tab === "applications" && <AdminApplications />}
        {tab === "users" && <AdminUsers />}
        {tab === "restaurants" && <AdminRestaurants />}
        {tab === "offers" && <AdminOffers />}
        {tab === "events" && <AdminEvents />}
        {tab === "ads" && <AdminAds />}
        {tab === "reservations" && <AdminReservations />}
        {tab === "coupons" && <AdminCoupons />}
        {tab === "reviews" && <AdminReviews />}
        {tab === "community" && <AdminCommunity />}
        {tab === "agents" && <AdminAgents />}
        {tab === "commissions" && <AdminCommissions />}
        {tab === "analytics" && <AdminAnalytics />}
      </div>
    </div>
  );
}
