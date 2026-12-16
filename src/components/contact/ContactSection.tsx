import CopyButton from "@/components/contact/CopyButton";
import { personalInfo } from "@/lib/canonical";

const handle = (url: string) => url.replace(/\/$/, "").split("/").pop();

const PROFILES = [
  { name: "GitHub", text: handle(personalInfo.github), href: personalInfo.github },
  { name: "LinkedIn", text: handle(personalInfo.linkedin), href: personalInfo.linkedin },
  { name: "Instagram", text: handle(personalInfo.instagram), href: personalInfo.instagram },
  { name: "Phone and WhatsApp", text: personalInfo.phone, href: `tel:${personalInfo.phone}` },
];

export default function ContactSection() {
  return (
    <footer id="contact" className="on-dark mt-28 bg-red pb-8 pt-24 text-white selection:bg-ink sm:mt-40 sm:pt-32">
      <div className="wrap">
        <h2 className="h2 text-white">{personalInfo.availability}</h2>
        <a
          href={`mailto:${personalInfo.email}`}
          className="mt-10 inline-block font-display text-[clamp(1.35rem,5.6vw,5.6rem)] font-extrabold leading-[1.1] tracking-[-0.04em] underline decoration-white/40 decoration-[0.05em] underline-offset-[0.14em] transition-colors duration-200 hover:decoration-white"
        >
          {personalInfo.email}
        </a>
        <div className="mt-10 flex flex-wrap gap-3">
          <CopyButton value={personalInfo.email} label="Copy the email" className="btn-dark hover:!bg-black" />
          <a href={personalInfo.resumeUrl} download="Mohammad_Ali_Nabil_Resume.pdf" className="btn-light">
            Download the resume
          </a>
        </div>
        <dl className="mt-24 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROFILES.map((profile) => (
            <div key={profile.name}>
              <dt className="text-[16px] font-medium">{profile.name}</dt>
              <dd>
                <a
                  href={profile.href}
                  {...(profile.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="inline-block py-1.5 text-[19px] font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white"
                >
                  {profile.text}
                </a>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-1 text-[15px] font-medium">
          <span>{personalInfo.name}</span>
          <span>{personalInfo.location}</span>
        </p>
      </div>
    </footer>
  );
}
