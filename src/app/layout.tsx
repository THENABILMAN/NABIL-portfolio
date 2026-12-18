import type { Metadata, Viewport } from "next";
import { Instrument_Sans, STIX_Two_Text, Zalando_Sans_Expanded } from "next/font/google";
import Navbar from "@/components/Navbar";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const display = Zalando_Sans_Expanded({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  // next/font has no metrics for this face; globals.css defines a widened Arial instead.
  adjustFontFallback: false,
  fallback: ["Display Fallback"],
});
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
/** Only the case studies use it, so it is not preloaded everywhere. */
const paper = STIX_Two_Text({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-paper", display: "swap", preload: false });

const title = "Mohammad Ali Nabil, AI engineer in Dhaka";
const description =
  "Talisman Agent, a voice assistant for Windows that runs on your PC, and two more systems written up as case studies: Chikitsync and TEXTtoSQL. Voice agents, local models, retrieval and Python backends.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  keywords: [
    "AI Engineer",
    "LLM",
    "RAG Systems",
    "LangGraph",
    "FastAPI",
    "Mohammad Ali Nabil",
    "Python",
    "Dhaka Bangladesh",
  ],
  authors: [{ name: "Mohammad Ali Nabil", url: "https://github.com/THENABILMAN" }],
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    type: "website",
    locale: "en_US",
    siteName: "Mohammad Ali Nabil Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mohammad Ali Nabil | AI Engineer",
    description: "RAG systems, FastAPI backends, LLM agents and voice systems.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#d5d9df",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} ${paper.variable}`}>
      <body className="min-h-screen font-sans text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-6 focus:py-3 focus:text-white"
        >
          Skip to content
        </a>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
