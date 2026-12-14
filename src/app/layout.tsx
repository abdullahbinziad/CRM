import type { Metadata } from "next";
import "./globals.css";

// Every page reads live data from the database.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Flexi CRM", template: "%s · Flexi CRM" },
  description: "Agency CRM: clients, quotations, invoices, maintenance and client portal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
