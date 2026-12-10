// Vista previa (Open Graph) por producto para WhatsApp / Instagram / Facebook.
// Inyecta título, descripción e imagen del producto en el HTML de /producto/:slug.
import type { Config, Context } from "https://edge.netlify.com";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const money = (n: number) => "$U " + Math.round(n).toLocaleString("es-UY");

export default async (req: Request, context: Context) => {
  const res = await context.next();
  try {
    const url = new URL(req.url);
    const slug = decodeURIComponent(url.pathname.split("/")[2] || "");
    const base = Netlify.env.get("VITE_SUPABASE_URL");
    const key = Netlify.env.get("VITE_SUPABASE_ANON_KEY");
    if (!slug || !base || !key) return res;

    const api = `${base}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&active=eq.true&select=name,description,price,offer_active,offer_price,images,variants&limit=1`;
    const r = await fetch(api, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    const [p] = r.ok ? await r.json() : [];
    if (!p) return res;

    const variants = Array.isArray(p.variants) ? p.variants : [];
    const prices = variants.length ? variants.map((v: any) => Number(v.price)) : [Number(p.price)];
    let price = Math.min(...prices);
    if (!variants.length && p.offer_active && p.offer_price != null && Number(p.offer_price) < price) price = Number(p.offer_price);
    const title = `${p.name} · ${variants.length ? "desde " : ""}${money(price)} | Jack Game 2`;
    const desc = (p.description || "").replace(/\s+/g, " ").slice(0, 180) || "Comprá online en Jack Game 2, Paso de los Toros.";
    const img0 = p.images?.[0] || "/og-image.jpg";
    const image = img0.startsWith("http") ? img0 : `${url.origin}${img0}`;
    const pageUrl = `${url.origin}/producto/${slug}`;

    let html = await res.text();
    const set = (attr: string, name: string, value: string) => {
      const re = new RegExp(`<meta ${attr}="${name}" content="[^"]*"\\s*/?>`);
      const tag = `<meta ${attr}="${name}" content="${esc(value)}" />`;
      html = re.test(html) ? html.replace(re, tag) : html.replace("</head>", `${tag}\n</head>`);
    };
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
    set("name", "description", desc);
    set("property", "og:type", "product");
    set("property", "og:title", title);
    set("property", "og:description", desc);
    set("property", "og:image", image);
    set("property", "og:url", pageUrl);
    set("name", "twitter:title", title);
    set("name", "twitter:description", desc);
    set("name", "twitter:image", image);
    // las imágenes de producto son cuadradas: quitamos el tamaño 1200x630 del OG por defecto
    html = html.replace(/<meta property="og:image:(width|height)" content="[^"]*"\s*\/?>\n?/g, "");

    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(html, { status: 200, headers });
  } catch (e) {
    console.error("product-og", e);
    return res;
  }
};

export const config: Config = { path: "/producto/*" };
