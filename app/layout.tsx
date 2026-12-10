import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOBI AI — Command Center",
  description: "Your personal AI operating system for business, content, and projects.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
