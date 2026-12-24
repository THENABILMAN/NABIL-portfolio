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
    <footer id="contact" className="on-dark mt-24 bg-red pb-8 pt-20 text-white selection:bg-ink sm:mt-32 sm:pt-24">
      <div className="wrap">
        <h2 className="h2 text-white">{personalInfo.availability}</h2>
        <a
          href={`mailto:${personalInfo.email}`}
          className="mt-10 inline-block font-display text-[clamp(1.35rem,4vw,3.75rem)] font-extrabold leading-[1.1] tracking-[-0.04em] underline decoration-white/40 decoration-[0.05em] underline-offset-[0.14em] transition-colors duration-200 hover:decoration-white"
        >
          {personalInfo.email}
        </a>
        <div className="mt-10 flex flex-wrap gap-3">
          <CopyButton value={personalInfo.email} label="Copy the email" className="btn-dark hover:!bg-black" />
          <a href={personalInfo.resumeUrl} download="Mohammad_Ali_Nabil_Resume.pdf" className="btn-light">
            Download the resume
          </a>
        </div>
        <dl className="mt-16 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <p className="mt-14 flex flex-wrap justify-between gap-x-8 gap-y-2 text-[15px] font-medium">
          <span>{personalInfo.name}</span>
          <a
            href="https://thenabilman-3d.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="-my-2 py-2 underline decoration-white/50 underline-offset-4 hover:decoration-white"
          >
            3D version of this site
          </a>
          <span>{personalInfo.location}</span>
        </p>
      </div>
    </footer>
  );
}
