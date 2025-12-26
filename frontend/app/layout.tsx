import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CC Web - AI Web Development",
  description: "v0-like AI Web Development Tool powered by Claude Code",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
