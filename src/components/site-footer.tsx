import { Container } from "@/components/container";
import { ObfuscatedEmail } from "@/components/obfuscated-email";
import { site } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-brand-border py-8 text-sm text-brand-text-muted">
      <Container className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>Built by Caleb Ward · Next.js + Vercel · AI-assisted</p>
        <ObfuscatedEmail
          encoded={site.contactEmailEncoded}
          className="text-brand-accent hover:opacity-75"
        >
          Get in touch
        </ObfuscatedEmail>
      </Container>
    </footer>
  );
}
