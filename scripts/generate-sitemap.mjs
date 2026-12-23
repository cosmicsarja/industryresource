#!/usr/bin/env node
/**
 * Generates public/sitemap.xml from real active Supabase records (read-only).
 * Usage: node scripts/generate-sitemap.mjs
 */
import fs from "node:fs";
import path from "node:path";

const SITE_URL = "https://www.industryresource.in";
const BELAGAVI_ZONES = [
  "Udyambag",
  "Auto Nagar",
  "Machhe KIADB",
  "Gokul Road",
  "Khanapur Road",
  "Bogarves",
  "Shahapur",
];

function loadEnv() {
  const envPath = path.resolve(".env");
  const env = {};
  if (!fs.existsSync(envPath)) return env;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const i = trimmed.indexOf("=");
    env[trimmed.slice(0, i).trim()] = trimmed.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

function escXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchPublic(url, key, tableQuery) {
  const res = await fetch(`${url}/rest/v1/${tableQuery}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) return [];
  return res.json();
}

async function main() {
  const env = loadEnv();
  const supabaseUrl = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const urls = [
    { loc: `${SITE_URL}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_URL}/browse`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/machines`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_URL}/materials`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_URL}/requirements`, changefreq: "daily", priority: "0.8" },
    { loc: `${SITE_URL}/listings`, changefreq: "daily", priority: "0.7" },
    { loc: `${SITE_URL}/register-vendor`, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE_URL}/privacy`, changefreq: "yearly", priority: "0.2" },
    { loc: `${SITE_URL}/terms`, changefreq: "yearly", priority: "0.2" },
    { loc: `${SITE_URL}/refund-policy`, changefreq: "yearly", priority: "0.2" },
  ];

  for (const zone of BELAGAVI_ZONES) {
    urls.push({
      loc: `${SITE_URL}/browse?zone=${encodeURIComponent(zone)}`,
      changefreq: "weekly",
      priority: "0.7",
    });
  }

  if (supabaseUrl && supabaseKey) {
    const [categories, vendors, machines, materials] = await Promise.all([
      fetchPublic(supabaseUrl, supabaseKey, "categories?select=slug&is_active=eq.true&order=sort_order"),
      fetchPublic(supabaseUrl, supabaseKey, "vendors?select=slug,updated_at&is_active=eq.true&order=business_name&limit=1000"),
      fetchPublic(supabaseUrl, supabaseKey, "machine_listings?select=slug,updated_at&is_active=eq.true&is_sold=eq.false&limit=1000"),
      fetchPublic(supabaseUrl, supabaseKey, "material_listings?select=slug,updated_at&is_active=eq.true&limit=1000"),
    ]);

    for (const c of categories) {
      if (c.slug) {
        urls.push({
          loc: `${SITE_URL}/browse?category=${encodeURIComponent(c.slug)}`,
          changefreq: "weekly",
          priority: "0.8",
        });
      }
    }
    for (const v of vendors) {
      if (v.slug) {
        urls.push({
          loc: `${SITE_URL}/vendor/${encodeURIComponent(v.slug)}`,
          lastmod: v.updated_at ? v.updated_at.slice(0, 10) : undefined,
          changefreq: "weekly",
          priority: "0.8",
        });
      }
    }
    for (const m of machines) {
      if (m.slug) {
        urls.push({
          loc: `${SITE_URL}/machines/${encodeURIComponent(m.slug)}`,
          lastmod: m.updated_at ? m.updated_at.slice(0, 10) : undefined,
          changefreq: "weekly",
          priority: "0.7",
        });
      }
    }
    for (const mat of materials) {
      if (mat.slug) {
        urls.push({
          loc: `${SITE_URL}/materials/${encodeURIComponent(mat.slug)}`,
          lastmod: mat.updated_at ? mat.updated_at.slice(0, 10) : undefined,
          changefreq: "weekly",
          priority: "0.7",
        });
      }
    }
    console.log(
      `Included ${categories.length} categories, ${vendors.length} vendors, ${machines.length} machines, ${materials.length} materials.`,
    );
  } else {
    console.warn("No Supabase env vars found — writing static URLs only.");
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => {
      const parts = [`    <loc>${escXml(u.loc)}</loc>`];
      if (u.lastmod) parts.push(`    <lastmod>${escXml(u.lastmod)}</lastmod>`);
      if (u.changefreq) parts.push(`    <changefreq>${escXml(u.changefreq)}</changefreq>`);
      if (u.priority) parts.push(`    <priority>${escXml(u.priority)}</priority>`);
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    }),
    "</urlset>",
    "",
  ].join("\n");

  const outPath = path.resolve("public/sitemap.xml");
  fs.writeFileSync(outPath, xml, "utf8");
  console.log(`Wrote ${urls.length} URLs to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
