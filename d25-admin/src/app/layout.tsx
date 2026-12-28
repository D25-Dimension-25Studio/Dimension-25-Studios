import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "D25 Admin & CRM",
  description: "Internal workspace for Dimension TwentyFive Studios.",
  robots: { index: false, follow: false },
  icons: { icon: "/logo.png" },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF3E3] text-[#00563E] antialiased selection:bg-[#277F53] selection:text-white">
        {children}
      </body>
    </html>
  );
}
