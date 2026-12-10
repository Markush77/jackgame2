// Cloudflare Pages: vista previa por producto (/producto/:slug). Lógica en edge/shared.ts.
import { productHtml } from "../../edge/shared";

export const onRequestGet = async (context: any) => {
  const res: Response = await context.next(); // index.html de la web
  try {
    if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
    const html = await productHtml(await res.clone().text(), context.request.url, context.env || {});
    if (!html) return res;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("etag");
    headers.set("content-type", "text/html; charset=utf-8");
    headers.set("cache-control", "public, max-age=0, must-revalidate");
    return new Response(html, { status: 200, headers });
  } catch (e) {
    console.error("product-og", e);
    return res;
  }
};
