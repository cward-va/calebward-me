export type HobbyEntry = {
  title: string;
  body: string;
  inProgress?: boolean;
  photoLabel: string;
};

export type HobbyOverviewCard = {
  title: string;
  href: string;
  description: string;
};

export const hobbiesOverview: {
  intro: string;
  cards: HobbyOverviewCard[];
} = {
  intro:
    "Outside of work, my interests fall into a few buckets. Pick a thread to pull on.",
  cards: [
    {
      title: "Active Pursuits",
      href: "/hobbies/active",
      description:
        "Running and disc golf. Completed a backyard ultra. Competes in MA1 division.",
    },
    {
      title: "Build Projects",
      href: "/hobbies/builds",
      description:
        "Arcade cabinet, virtual pinball machine (in progress), woodworking shop.",
    },
    {
      title: "Maker & Automation",
      href: "/hobbies/maker",
      description:
        "3D printing, computer vision darts, home lab, smart home automation.",
    },
    {
      title: "Board Games",
      href: "/hobbies/games",
      description:
        "An annotated catalog of my collection, ranked by my own algorithm.",
    },
  ],
};

export const activeHobbies: {
  intro?: string;
  entries: HobbyEntry[];
} = {
  entries: [
    {
      title: "Running",
      body:
        "Running has been a consistent thread through the years — a way to clear the head and push limits. Most notably, I completed a backyard ultra, a format where competitors run a 4.167-mile loop every hour until only one person remains. It's as much a mental challenge as a physical one.",
      photoLabel: "Running",
    },
    {
      title: "Disc Golf",
      body:
        "Competing at the MA1 (amateur advanced) level after about four years of serious play. Disc golf rewards the same kind of systematic improvement that appeals to me in other domains — there's always a more efficient line, a better release angle, a smarter course management decision.",
      photoLabel: "Disc Golf",
    },
  ],
};

export const buildHobbies: { entries: HobbyEntry[] } = {
  entries: [
    {
      title: "Arcade Cabinet",
      body:
        "Built a full-size arcade cabinet from scratch, running on a Raspberry Pi. Handles a full ROM library with a custom front-end interface. The woodworking, wiring, and software configuration were all self-managed.",
      photoLabel: "Arcade Cabinet",
    },
    {
      title: "Virtual Pinball Machine",
      body:
        "Currently building a virtual pinball cabinet — a full-size pinball machine chassis with a display and physics simulation software replacing the traditional playfield. More complex than the arcade build; progress is ongoing.",
      inProgress: true,
      photoLabel: "Virtual Pinball Machine",
    },
    {
      title: "Woodworking Shop",
      body:
        "A dedicated woodworking setup for furniture, shop fixtures, and whatever project needs a physical solution. The shop itself has been a years-long build.",
      photoLabel: "Woodworking Shop",
    },
  ],
};

export const makerHobbies: { entries: HobbyEntry[] } = {
  entries: [
    {
      title: "3D Printing",
      body:
        "Started with an Ender 3 that has since been rebuilt and upgraded to the point where it shares little with the original machine — a classic ship of Theseus problem. At one point, this included compiling custom Klipper/Marlin firmware to support hardware the stock software didn't know about. Currently used regularly for functional parts, project components, and mounts.",
      photoLabel: "3D Printing",
    },
    {
      title: "Autodarts (DIY Computer Vision Darts)",
      body:
        "Built a full autodarts.io setup — 3D printed custom camera mounts, configured computer vision software to automatically score dart throws, and integrated it with the autodarts platform. The result is a fully automated darts scoring system for home use. More at https://autodarts.diy/.",
      photoLabel: "Autodarts Setup",
    },
    {
      title: "Home Lab",
      body:
        "Running a home server on Unraid for media management (Jellyfin), network storage, and self-hosted services. The server lives in a compact Jonsbo N1 case with a custom storage configuration. Managed alongside OPNsense for network routing and DNS.",
      photoLabel: "Home Lab",
    },
    {
      title: "Smart Home",
      body:
        "Ongoing project to automate and integrate home systems. Significant work completed; currently on pause while other projects take priority. More to come.",
      photoLabel: "Smart Home",
    },
  ],
};
