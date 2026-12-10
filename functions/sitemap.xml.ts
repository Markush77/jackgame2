// Cloudflare Pages: mapa del sitio para Google. Lógica en edge/shared.ts.
import { sitemapXml } from "../edge/shared";

export const onRequestGet = async (context: any) => {
  const xml = await sitemapXml(new URL(context.request.url).origin, context.env || {});
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
};
