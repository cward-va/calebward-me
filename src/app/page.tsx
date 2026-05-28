import { Container } from "@/components/container";
import { AvatarPlaceholder } from "@/components/photo-placeholder";
import { CtaButton } from "@/components/cta-button";
import { home } from "@/content/home";

export default function HomePage() {
  return (
    <Container className="py-16 sm:py-24">
      <section className="flex flex-col items-start gap-10">
        <AvatarPlaceholder initials={home.initials} size={128} />

        <div className="flex flex-col gap-6">
          <h1 className="text-4xl sm:text-5xl font-medium tracking-tight">
            {home.headline}
          </h1>
          <p className="text-lg text-brand-text-muted max-w-prose">
            {home.subheadline}
          </p>
        </div>

        <div className="flex flex-col gap-4 max-w-prose">
          {home.intro.map((para, idx) => (
            <p key={idx} className="text-brand-text">
              {para}
            </p>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          {home.ctas.map((cta) => (
            <CtaButton key={cta.href} href={cta.href} variant={cta.variant}>
              {cta.label}
            </CtaButton>
          ))}
        </div>
      </section>
    </Container>
  );
}
