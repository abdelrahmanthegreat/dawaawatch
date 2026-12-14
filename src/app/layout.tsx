import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "DawaaWatch — National Medicines Shortage Monitor",
  description: "DawaaWatch: Egypt pharmaceutical availability, supply-chain traceability and shortage-risk monitoring. Academic PoC using simulated data.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#082c35" };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" dir="ltr"><body>{children}</body></html>;
}
