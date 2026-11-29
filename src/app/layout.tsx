import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import MobileBottomNav from "@/components/MobileBottomNav";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import SignupNudge from "@/components/SignupNudge";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "foodpatrons — Restaurant deals and table booking in Dhaka",
  description: "Find restaurant deals and book tables in Dhaka.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col pb-16 sm:pb-0">
        {children}
        <MobileBottomNav />
        <AnalyticsTracker />
        <SignupNudge />
      </body>
    </html>
  );
}
