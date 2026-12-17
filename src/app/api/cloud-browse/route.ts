import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, userAgent, language } = await req.json();
    let input = (url || "https://ipify.org").trim();
    let target = input;

    // إذا كتب المستخدم كلمات بحث وليست رابطاً، حوّلها إلى بحث DuckDuckGo HTML
    if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
      target = "https://duckduckgo.com" + encodeURIComponent(input);
    } else if (!/^https?:\/\//i.test(input)) {
      target = "https://" + input;
    }

    const res = await fetch(target, {
      headers: {
        "User-Agent": userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": language || "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });

    const contentType = res.headers.get("content-type") || "";
    const text = await res.text();
    const origin = new URL(target).origin;

    const html = contentType.includes("text/html")
      ? text.replace(/<head>/i, `<head><base href="${origin}/">`)
      : `<pre style="background:#0B0F19;color:#10B981;padding:24px;font-family:monospace;font-size:16px;">${text}</pre>`;

    return NextResponse.json({ ok: true, html, finalUrl: res.url });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
