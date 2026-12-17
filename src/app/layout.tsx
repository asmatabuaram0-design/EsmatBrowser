import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "عصمت أبو عرام | إدارة ملفات المتصفح",
  description: "إدارة ملفات متصفح محلية مستقلة مع حفظ الجلسات والكوكيز وفحص اتصال البروكسي.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
      </head>
      <head><script dangerouslySetInnerHTML={{ __html: "document.querySelectorAll('[bis_skin_checked]').forEach(e=>e.removeAttribute('bis_skin_checked'))" }} /></head>
      <body className="antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
