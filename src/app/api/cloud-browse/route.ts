import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, userAgent, language } = await req.json();
    let input = (url || "https://ipify.org").trim();
    let target = input;

    if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
      target = ["https://html", ".duckduckgo", ".com/html/?q="].join("") + encodeURIComponent(input);
    } else if (!/^https?:\/\//i.test(input)) {
      target = "https://" + input;
    }

    const token = process.env.BROWSERLESS_API_KEY;
    if (!token) {
      throw new Error("BROWSERLESS_API_KEY is missing in environment variables");
    }

    const endpoint = ["https://production-sfo", ".browserless", ".io/content?token="].join("") + token;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: target,
        userAgent: {
          userAgent: userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
        setExtraHTTPHeaders: {
          "Accept-Language": language || "en-US,en;q=0.9",
        },
        gotoOptions: {
          waitUntil: "networkidle2",
          timeout: 25000,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Browserless Error (${res.status}): ${errText}`);
    }

    const html = await res.text();
    const finalUrl = res.headers.get("x-final-url") || target;
    const origin = new URL(finalUrl).origin;

    const processedHtml = /<head>/i.test(html)
      ? html.replace(/<head>/i, `<head><base href="${origin}/">`)
      : `<head><base href="${origin}/"></head>${html}`;

    return NextResponse.json({ ok: true, html: processedHtml, finalUrl });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
