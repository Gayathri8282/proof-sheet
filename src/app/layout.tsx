import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PROOF//SHEET — Professional Project Closure System",
  description:
    "Generate signed project closure certificates and viral social proof cards for agencies and freelancers.",
  openGraph: {
    title: "PROOF//SHEET",
    description: "Close projects professionally. Generate certificates. Ship social proof.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#F9F9F6" }}>{children}</body>
    </html>
  );
}
