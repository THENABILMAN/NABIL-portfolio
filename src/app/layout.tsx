import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Silkscreen, Sora } from "next/font/google";
import LookSwitch from "@/components/LookSwitch";
import Navbar from "@/components/Navbar";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import "./hero.css";
import "./axon.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "block" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });
const silk = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silk", display: "block" });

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
  themeColor: "#e6e8ea",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} ${sora.variable} ${jetbrains.variable} ${silk.variable}`}>
      <body className="min-h-screen bg-fog font-sans text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-panel focus:px-6 focus:py-3 focus:text-pale"
        >
          Skip to content
        </a>
        <Navbar />
        <LookSwitch />
        {children}
      </body>
    </html>
  );
}
