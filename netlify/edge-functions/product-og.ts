// Netlify: vista previa por producto. La lógica está en edge/shared.ts (la comparte Cloudflare).
import type { Config, Context } from "https://edge.netlify.com";
import { productHtml } from "../../edge/shared.ts";

export default async (req: Request, context: Context) => {
  const res = await context.next();
  try {
    const env = { VITE_SUPABASE_URL: Netlify.env.get("VITE_SUPABASE_URL"), VITE_SUPABASE_ANON_KEY: Netlify.env.get("VITE_SUPABASE_ANON_KEY") };
    const html = await productHtml(await res.clone().text(), req.url, env);
    if (!html) return res;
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
