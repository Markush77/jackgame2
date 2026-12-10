// Netlify: mapa del sitio. La lógica está en edge/shared.ts (la comparte Cloudflare).
import type { Config } from "https://edge.netlify.com";
import { sitemapXml } from "../../edge/shared.ts";

export default async (req: Request) => {
  const env = { VITE_SUPABASE_URL: Netlify.env.get("VITE_SUPABASE_URL"), VITE_SUPABASE_ANON_KEY: Netlify.env.get("VITE_SUPABASE_ANON_KEY") };
  const xml = await sitemapXml(new URL(req.url).origin, env);
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
};

export const config: Config = { path: "/sitemap.xml" };
