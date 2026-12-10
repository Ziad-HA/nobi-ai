import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOBI AI — مساحة عمل مستقلة",
  description: "مساحة شخصية بسيطة لإدارة المشاريع والمهام والذاكرة لرواد الأعمال المستقلين.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
