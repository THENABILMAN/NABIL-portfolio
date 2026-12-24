import CopyButton from "@/components/contact/CopyButton";
import { personalInfo } from "@/lib/canonical";

const handle = (url: string) => url.replace(/\/$/, "").split("/").pop();

const PROFILES = [
  { name: "GitHub", text: handle(personalInfo.github), href: personalInfo.github },
  { name: "LinkedIn", text: handle(personalInfo.linkedin), href: personalInfo.linkedin },
  { name: "Phone and WhatsApp", text: personalInfo.phone, href: `tel:${personalInfo.phone}` },
];

export default function ContactSection() {
  return (
    <footer id="contact" className="no-print on-dark sheet mt-28 bg-panel text-pale sm:mt-40">
      <svg className="slash right-0 opacity-100" viewBox="0 0 700 900" preserveAspectRatio="xMaxYMin meet" aria-hidden="true">
        <polygon points="330,0 500,0 700,170 700,340" />
      </svg>
      <div className="wrap relative pb-10 pt-28 lg:pb-14 lg:pt-44">
        <h2 className="text-[19px] font-semibold leading-tight tracking-[-0.02em] sm:text-[23px]">{personalInfo.availability}</h2>
        <a href={`mailto:${personalInfo.email}`} className="display mt-3 inline-block py-2 text-[clamp(1.02rem,5.55vw,5.4rem)] transition-colors duration-150 hover:text-[#ff7580]">
          {personalInfo.email}
        </a>
        <div className="mt-10 flex flex-col gap-x-10 gap-y-6 lg:mt-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2.5">
            <CopyButton value={personalInfo.email} label="Copy the email" className="btn-red" />
            <a href={personalInfo.resumeUrl} download="Mohammad_Ali_Nabil_Resume.pdf" className="btn-quiet !bg-pale hover:!bg-white hover:!text-ink">
              Download the resume
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-1">
            {PROFILES.map((profile) => (
              <li key={profile.name}>
                <a
                  href={profile.href}
                  {...(profile.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="link label inline-flex min-h-[44px] items-center"
                >
                  {profile.name}
                  <span className="sr-only">: {profile.text}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
