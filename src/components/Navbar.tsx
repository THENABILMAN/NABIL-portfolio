"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LINKS = [
  { name: "Work", href: "/#work" },
  { name: "Skills", href: "/#skills" },
  { name: "Experience", href: "/#experience" },
  { name: "Agent", href: "/#agent" },
  { name: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const wide = matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      document.body.style.overflow = "";
    };
  }, [open]);

  // Axon has its own header.
  if (path === "/axon") return null;

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-50">
      <Link href="/" aria-label="Mohammad Ali Nabil, home" className="pointer-events-auto absolute left-2 top-2 flex items-center p-2 lg:left-[30px] lg:top-[14px]">
        <span className="logo">
          <i />
          <i />
          <i />
        </span>
      </Link>
      <nav aria-label="Primary" className="nav-pill pointer-events-auto absolute left-1/2 top-[18px] hidden h-9 -translate-x-1/2 items-center gap-1 rounded-b-lg px-3 lg:flex">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="px-4 py-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em]">
            {link.name}
          </Link>
        ))}
        <a href="/resume.pdf" className="px-4 py-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em]">
          Resume
        </a>
      </nav>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`pointer-events-auto absolute right-3 top-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg lg:hidden ${open ? "on-dark text-pale" : "nav-pill"}`}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-nav"
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>
      {open && (
        <nav id="mobile-nav" aria-label="Primary" className="on-dark pointer-events-auto fixed inset-0 overflow-y-auto bg-panel text-pale lg:hidden">
          <div className="wrap pb-6 pt-20">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="display flex min-h-[60px] items-center text-[32px]">
                {link.name}
              </Link>
            ))}
            <a href="/resume.pdf" onClick={() => setOpen(false)} className="display flex min-h-[60px] items-center text-[32px]">
              Resume
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
