import { writeFileSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://ayehome.app";

const paths = [
  "/",
  "/calculator",
  "/lbtt-calculator",
  "/stamp-duty-calculator-scotland",
  "/guides",
  "/guides/lbtt-explained",
  "/guides/first-time-buyer-scotland",
  "/guides/home-movers-scotland",
  "/guides/joint-mortgage-scotland",
  "/guides/overbidding-scotland",
  "/guides/home-report-explained",
  "/guides/mortgage-affordability-mistakes",
  "/guides/mortgage-broker-vs-direct",
  "/guides/deposit-strategies-scotland",
  "/guides/best-time-to-buy-scotland",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

const xml = [
  `<?xml version="1.0" encoding="UTF-8"?>`,
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ...paths.map(
    (p) =>
      `  <url><loc>${BASE_URL}${p}</loc><changefreq>weekly</changefreq><priority>${p === "/" ? "1.0" : "0.7"}</priority></url>`
  ),
  `</urlset>`,
].join("\n");

writeFileSync(resolve("public/sitemap.xml"), xml);
console.log(`sitemap.xml written (${paths.length} entries)`);
