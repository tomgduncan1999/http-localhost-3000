import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Go Smart Job Importer",
  description: "Review insurance repair emails before BigChange import.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
