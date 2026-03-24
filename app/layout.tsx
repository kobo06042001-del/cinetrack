import type { Metadata } from "next";
import { Bebas_Neue, Geist_Mono, Space_Grotesk } from "next/font/google";

import AppShell from "@/components/AppShell";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  subsets: ["latin"],
  weight: "400",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CineTrack | 영화 정보 통합 플랫폼",
  description: "TMDB, OMDb 기반의 영화 통합 정보 서비스",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@300;400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${bebasNeue.variable} ${geistMono.variable} antialiased`}
      >
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute -right-[100px] -top-[100px] h-[360px] w-[360px] rounded-full border border-[rgba(225,191,84,0.12)]" />
          <div
            className="absolute bottom-10 -left-[30px] h-0 w-0 border-b-[220px] border-l-[160px] border-r-[160px] border-b-[rgba(204,76,62,0.08)] border-l-transparent border-r-transparent"
          />
          <div className="absolute bottom-[100px] right-[60px] h-[160px] w-[160px] rotate-[10deg] border border-[rgba(79,130,217,0.18)]" />
        </div>
        <div className="relative z-10">
          <AppShell>{children}</AppShell>
        </div>
      </body>
    </html>
  );
}
