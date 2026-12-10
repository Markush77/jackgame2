// Mapa del sitio para Google: páginas fijas + todos los productos activos (se actualiza solo).
import type { Config } from "https://edge.netlify.com";

const STATIC = ["/", "/terminos", "/privacidad", "/devoluciones", "/arrepentimiento"];

export default async (req: Request) => {
  const origin = new URL(req.url).origin;
  const base = Netlify.env.get("VITE_SUPABASE_URL");
  const key = Netlify.env.get("VITE_SUPABASE_ANON_KEY");
  let products: { slug: string; updated_at?: string; images?: string[]; name: string }[] = [];
  try {
    const r = await fetch(`${base}/rest/v1/products?active=eq.true&select=slug,name,updated_at,images&order=id`, {
      headers: { apikey: key!, Authorization: `Bearer ${key}` },
    });
    if (r.ok) products = await r.json();
  } catch (e) { console.error("sitemap", e); }
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const abs = (u: string) => (u.startsWith("http") ? u : origin + u);
  const urls = [
    ...STATIC.map((p) => `<url><loc>${origin}${p}</loc>${p === "/" ? "<changefreq>daily</changefreq><priority>1.0</priority>" : "<priority>0.3</priority>"}</url>`),
    ...products.map((p) =>
      `<url><loc>${origin}/producto/${encodeURIComponent(p.slug)}</loc>${p.updated_at ? `<lastmod>${p.updated_at.slice(0, 10)}</lastmod>` : ""}<priority>0.8</priority>` +
      (p.images || []).slice(0, 5).map((i) => `<image:image><image:loc>${esc(abs(i))}</image:loc></image:image>`).join("") +
      `</url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
};

export const config: Config = { path: "/sitemap.xml" };
