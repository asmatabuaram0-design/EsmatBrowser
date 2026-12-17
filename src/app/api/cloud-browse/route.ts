import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, userAgent, language } = await req.json();
    let target = (url || "https://ipinfo.io").trim();
    if (!/^https?:\/\//i.test(target)) target = "https://" + target;

    const res = await fetch(target, {
      headers: {
        "User-Agent": userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": language || "ar-PS,ar;q=0.9,en;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    const html = await res.text();
    const baseTag = `<base href="${new URL(target).origin}/">`;
    const injected = html.includes("<head>") ? html.replace("<head>", `<head>${baseTag}`) : baseTag + html;

    return NextResponse.json({ ok: true, html: injected, finalUrl: res.url });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
