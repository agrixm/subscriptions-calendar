import type { Metadata } from "next";
import "@fontsource-variable/inter/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Subscriptions",
  description: "A spiral-bound renewal calendar. Turn the page or tap a date to get started.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
