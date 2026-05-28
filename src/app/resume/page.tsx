import type { Metadata } from "next";
import { Container } from "@/components/container";
import { ObfuscatedEmail } from "@/components/obfuscated-email";
import { resume } from "@/content/resume";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Resume",
  description: resume.summary,
};

export default function ResumePage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-16">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-medium tracking-tight">{resume.name}</h1>
        <p className="text-brand-text-muted">{resume.location}</p>
        <p>
          <ObfuscatedEmail
            encoded={site.contactEmailEncoded}
            className="text-brand-accent hover:opacity-75"
          >
            Get in touch
          </ObfuscatedEmail>
        </p>
      </header>

      <section className="flex flex-col gap-3 max-w-prose">
        <h2 className="text-xl font-medium">Summary</h2>
        <p className="text-brand-text">{resume.summary}</p>
      </section>

      <section className="flex flex-col gap-10">
        <h2 className="text-xl font-medium">Experience</h2>
        <div className="flex flex-col gap-12">
          {resume.experience.map((company) => (
            <div key={company.company} className="flex flex-col gap-6">
              <div className="flex flex-col gap-1 border-b border-brand-border pb-3">
                <h3 className="text-lg font-medium text-brand-text">
                  {company.company}
                </h3>
                <p className="text-sm text-brand-text-muted">
                  {company.location}
                </p>
              </div>

              <div className="flex flex-col gap-8">
                {company.roles.map((role) => (
                  <article
                    key={role.title}
                    className="flex flex-col gap-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                      <h4 className="font-medium text-brand-text">
                        {role.title}
                      </h4>
                      <p className="text-sm text-brand-text-muted">
                        {role.period}
                      </p>
                    </div>
                    <ul className="flex flex-col gap-2 list-disc pl-5 marker:text-brand-text-muted">
                      {role.bullets.map((b, i) => (
                        <li key={i} className="text-brand-text leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-xl font-medium">Skills</h2>
        <div className="flex flex-col gap-4">
          {resume.skills.map((group) => (
            <div
              key={group.category}
              className="flex flex-col sm:flex-row sm:gap-4 gap-1"
            >
              <p className="font-medium text-brand-text shrink-0 sm:w-40">
                {group.category}
              </p>
              <p className="text-brand-text-muted">
                {group.items.join(", ")}
              </p>
            </div>
          ))}
        </div>
      </section>
    </Container>
  );
}
