import { robotsTxt } from "../edge/shared";

export const onRequestGet = (context: any) =>
  new Response(robotsTxt(new URL(context.request.url).origin), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
