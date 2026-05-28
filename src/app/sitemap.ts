import type { MetadataRoute } from "next";

const BASE_URL = "https://calebward.me";

const routes = [
  "/",
  "/about",
  "/resume",
  "/hobbies",
  "/hobbies/active",
  "/hobbies/builds",
  "/hobbies/maker",
  "/hobbies/games",
  "/now",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return routes.map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === "/now" ? "monthly" : "yearly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
