export const site = {
  name: "Caleb Ward",
  url: "https://calebward.me",
  // The plaintext email is intentionally NOT stored here so it cannot leak
  // into the SSR HTML or the client JS bundle. The value below is
  // base64(reverse("caleb@the-wards.net")). Decoded by ObfuscatedEmail at
  // hydration time. To rotate: in PowerShell —
  //   $s = "new@example.com"
  //   $arr = $s.ToCharArray(); [Array]::Reverse($arr)
  //   [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(-join $arr))
  contactEmailEncoded: "dGVuLnNkcmF3LWVodEBiZWxhYw==",
  location: "Charlottesville, VA",
  tagline:
    "Operational leader, builder of things, and resident of Charlottesville, VA.",
} as const;

export type NavLeaf = { href: string; label: string };
// A NavGroup has its own destination href (the overview page) AND a list of
// children. The label navigates to href; the chevron toggles the dropdown.
export type NavGroup = { label: string; href: string; children: NavLeaf[] };
export type NavItem = NavLeaf | NavGroup;

export const nav: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/resume", label: "Resume" },
  {
    label: "Hobbies",
    href: "/hobbies",
    children: [
      { href: "/hobbies/active", label: "Active Pursuits" },
      { href: "/hobbies/builds", label: "Build Projects" },
      { href: "/hobbies/maker", label: "Maker & Automation" },
      { href: "/hobbies/games", label: "Board Games" },
    ],
  },
  { href: "/now", label: "Now" },
];

export function isNavGroup(item: NavItem): item is NavGroup {
  return "children" in item;
}
