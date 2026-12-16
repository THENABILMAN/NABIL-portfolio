import Chrome from "@/components/chrome/Chrome";
import { personalInfo } from "@/lib/canonical";

/** The name fills the width; the chrome letter ন (the first letter of Nabil in Bangla) hangs over it. */
export default function Hero() {
  return (
    <section className="relative flex min-h-[max(100svh,36rem)] flex-col overflow-x-clip">
      <h1
        aria-label={personalInfo.name}
        className="select-none whitespace-nowrap pl-[1.4vw] pt-[calc(4rem+1vw)] font-display text-[34.25vw] font-extrabold leading-[0.96] tracking-[-0.05em] text-red lg:pt-12"
      >
        <span aria-hidden="true">Nabil</span>
      </h1>

      <div className="absolute left-1/2 top-[9vw] w-[200vw] -translate-x-[59%] sm:top-[9vw] sm:w-[125vw] lg:left-auto lg:right-0 lg:top-0 lg:w-[min(100vw,166svh)] lg:translate-x-0 lg:pt-0">
        <Chrome object="glyph" priority sizes="(min-width: 1024px) 100vw, (min-width: 640px) 125vw, 200vw" />
      </div>

      <div className="wrap relative mt-auto pb-10 pt-[98vw] sm:pt-[48vw] lg:pb-[min(6svh,3.5rem)] lg:pt-5">
        <p className="max-w-[27rem] lg:max-w-[min(34rem,37vw)] text-[19px] font-medium leading-[1.4] text-ink sm:text-[21px]">
          AI engineer in Dhaka. I build retrieval systems, voice agents and the Python that runs them.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#work" className="btn-dark">
            See the work
          </a>
          <a href={`mailto:${personalInfo.email}`} className="btn-light">
            Email Nabil
          </a>
        </div>
      </div>
    </section>
  );
}
