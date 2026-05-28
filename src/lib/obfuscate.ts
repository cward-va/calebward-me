// Email-obfuscation helpers.
//
// The plaintext email address is never present in the rendered HTML or in the
// client JS bundle as a plain string. Instead we store a reversed+base64
// representation (see `site.contactEmailEncoded`), and decode it in the
// browser at hydration time. This defeats the overwhelming majority of email
// harvesters, which scan static HTML/JS for `mailto:` links and `@` patterns.
// Determined attackers running JS can still extract the address; this is a
// volume defense, not a secrecy mechanism.

export function decodeEmail(encoded: string): string {
  if (typeof window === "undefined") return "";
  try {
    const reversed = window.atob(encoded);
    return reversed.split("").reverse().join("");
  } catch {
    return "";
  }
}
