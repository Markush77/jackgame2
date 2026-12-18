// Lógica común del "borde" (servidor) que usan Cloudflare Pages (functions/)
// Sin dependencias: solo fetch y strings.
//
// Datos públicos de Supabase (la anon key es pública: ya viaja dentro de la web).
// Si la plataforma define variables con el mismo nombre, se usan esas.
export const DEFAULT_SUPABASE_URL = "https://uggazalokzrkpbrauqml.supabase.co";
export const DEFAULT_SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnZ2F6YWxva3pya3BicmF1cW1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzU0MTUsImV4cCI6MjExMTA1MTQxNX0.an3RGBO24wX2jLuyL5l9HWP-AY6k2Z5H3albOzvklFM";

export type Env = { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string };
const conn = (env: Env) => ({
  base: env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL,
  key: env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY,
});

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const money = (n: number) => "$U " + Math.round(n).toLocaleString("es-UY");

// ---------- Vista previa por producto (WhatsApp / Instagram / Facebook / Google) ----------
// Recibe el index.html y devuelve el mismo HTML con título, imagen, precio y datos para Google.
// Devuelve null si el producto no existe (se sirve el HTML sin cambios).
export async function productHtml(html: string, reqUrl: string, env: Env): Promise<string | null> {
  const url = new URL(reqUrl);
  const slug = decodeURIComponent(url.pathname.split("/")[2] || "");
  if (!slug) return null;
  const { base, key } = conn(env);
  const api = `${base}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&active=eq.true&select=name,description,price,offer_active,offer_price,images,variants,stock&limit=1`;
  const r = await fetch(api, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  const [p] = r.ok ? await r.json() : [];
  if (!p) return null;

  const variants = Array.isArray(p.variants) ? p.variants : [];
  const prices = variants.length ? variants.map((v: any) => Number(v.price)) : [Number(p.price)];
  let price = Math.min(...prices);
  if (!variants.length && p.offer_active && p.offer_price != null && Number(p.offer_price) < price) price = Number(p.offer_price);
  const title = `${p.name} · ${variants.length ? "desde " : ""}${money(price)} | Jack Game 2`;
  const desc = (p.description || "").replace(/\s+/g, " ").slice(0, 180) || "Comprá online en Jack Game 2, Paso de los Toros.";
  const img0 = p.images?.[0] || "/og-image.jpg";
  const image = img0.startsWith("http") ? img0 : `${url.origin}${img0}`;
  const pageUrl = `${url.origin}/producto/${slug}`;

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
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(pageUrl)}" />`);
  // Datos estructurados para Google (precio, stock, imágenes)
  const avail = Number(p.stock) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const offer = (name: string | null, amount: number) => ({
    "@type": "Offer", ...(name ? { name } : {}), price: amount.toFixed(2), priceCurrency: "UYU", availability: avail, url: pageUrl,
    itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${url.origin}/#tienda` },
  });
  const finalOf = (v: any) => (p.offer_active && v.offer_price != null && v.offer_price !== "" ? Number(v.offer_price) : Number(v.price));
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: desc,
    image: (p.images?.length ? p.images : ["/og-image.jpg"]).map((i: string) => (i.startsWith("http") ? i : url.origin + i)),
    offers: variants.length ? variants.map((v: any) => offer(v.name, finalOf(v))) : offer(null, price),
  };
  html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n</head>`);
  // las imágenes de producto son cuadradas: quitamos el tamaño 1200x630 del OG por defecto
  html = html.replace(/<meta property="og:image:(width|height)" content="[^"]*"\s*\/?>\n?/g, "");
  return html;
}

// ---------- Mapa del sitio para Google (se actualiza solo con los productos activos) ----------
const STATIC = ["/", "/terminos", "/privacidad", "/devoluciones", "/arrepentimiento"];

export async function sitemapXml(origin: string, env: Env): Promise<string> {
  const { base, key } = conn(env);
  let products: { slug: string; updated_at?: string; images?: string[] }[] = [];
  // Supabase devuelve como máximo 1000 filas por pedido: se pide de a 1000 (Google acepta hasta 50.000 por sitemap)
  try {
    for (let off = 0; off < 45000; off += 1000) {
      const r = await fetch(`${base}/rest/v1/products?active=eq.true&select=slug,updated_at,images&order=id&limit=1000&offset=${off}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      if (!r.ok) break;
      const page = await r.json();
      products = products.concat(page);
      if (page.length < 1000) break;
    }
  } catch (e) { console.error("sitemap", e); }
  const abs = (u: string) => (u.startsWith("http") ? u : origin + u);
  const urls = [
    ...STATIC.map((p) => `<url><loc>${origin}${p}</loc>${p === "/" ? "<changefreq>daily</changefreq><priority>1.0</priority>" : "<priority>0.3</priority>"}</url>`),
    ...products.map((p) =>
      `<url><loc>${origin}/producto/${encodeURIComponent(p.slug)}</loc>${p.updated_at ? `<lastmod>${p.updated_at.slice(0, 10)}</lastmod>` : ""}<priority>0.8</priority>` +
      (products.length > 5000 ? [] : (p.images || []).slice(0, 3)).map((i) => `<image:image><image:loc>${esc(abs(i))}</image:loc></image:image>`).join("") +
      `</url>`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`;
}

// ---------- robots.txt (con la dirección del sitio en que se esté sirviendo) ----------
export const robotsTxt = (origin: string) =>
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /pedido/\n\nSitemap: ${origin}/sitemap.xml\n`;

