"use client";

import { useEffect, useState, type ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LINKS = [
  { name: "Work", href: "/#work" },
  { name: "Experience", href: "/#experience" },
  { name: "Skills", href: "/#skills" },
  { name: "Ask the agent", href: "/#agent" },
  { name: "Contact", href: "/#contact" },
  { name: "Resume", href: "/resume.pdf" },
];

/** The resume is a file, so it opens in its own tab instead of going through the router. */
function NavLink({ href, ...rest }: ComponentProps<"a"> & { href: string }) {
  return href.endsWith(".pdf") ? <a href={href} target="_blank" rel="noopener noreferrer" {...rest} /> : <Link href={href} {...rest} />;
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  // The home page opens at night; the bar turns silver with the page below.
  const night = usePathname() === "/" && !pastHero && !open;

  useEffect(() => {
    // Where the hero ends is measured on load and resize, not on every scroll event, which would make the
    // browser work out the layout again mid-scroll.
    let heroBottom = -Infinity;
    const measure = () => {
      const hero = document.getElementById("top");
      heroBottom = hero ? hero.getBoundingClientRect().bottom + window.scrollY : -Infinity;
      onScroll();
    };
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setPastHero(heroBottom - window.scrollY < 260);
    };
    measure();
    const resizer = new ResizeObserver(measure);
    resizer.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resizer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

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

  return (
    <header
      className={`no-print fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        night ? `on-dark text-white ${scrolled ? "bg-night" : ""}` : open || scrolled ? "bg-silver" : ""
      }`}
    >
      <div className="wrap flex h-16 items-center justify-between lg:h-[72px]">
        <Link
          href="/"
          aria-label="Mohammad Ali Nabil, home"
          className="-mx-2 whitespace-nowrap px-2 py-3 font-display text-[17px] font-bold tracking-[-0.02em] sm:text-[19px]"
        >
          Mohammad Ali Nabil
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              className={`rounded-full px-4 py-2.5 text-[16px] font-medium transition-colors duration-150 last:-mr-4 ${
                night ? "hover:bg-white hover:text-ink" : "hover:bg-ink hover:text-white"
              }`}
            >
              {link.name}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="-mr-3 inline-flex h-12 w-12 items-center justify-center lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Primary" className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto bg-silver lg:hidden">
          <div className="wrap py-6">
            {LINKS.map((link) => (
              <NavLink
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[68px] items-center font-display text-[30px] font-bold tracking-[-0.03em]"
              >
                {link.name}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
