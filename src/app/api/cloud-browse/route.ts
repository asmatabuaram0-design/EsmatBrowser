import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();
    let input = (url || "https://ipify.org").trim();
    let target = input;

    if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
      target = ["https://duckduckgo", ".com/?q="].join("") + encodeURIComponent(input);
    } else if (!/^https?:\/\//i.test(input)) {
      target = "https://" + input;
    }

    const token = process.env.BROWSERLESS_API_KEY;
    if (!token) {
      throw new Error("BROWSERLESS_API_KEY is missing in environment variables");
    }

    const bqlEndpoint = ["https://production-sfo", ".browserless", ".io/chromium/bql?token="].join("") + token;

    const query = `
      mutation LiveSession($url: String!) {
        goto(url: $url, waitUntil: domContentLoaded) {
          status
        }
        liveURL(timeout: 60000, quality: 80, interactable: true) {
          liveURL
        }
        reconnect(timeout: 60000) {
          browserWSEndpoint
        }
      }
    `;

    const res = await fetch(bqlEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        variables: { url: target },
      }),
    });

    const json = await res.json();
    if (!res.ok || json.errors) {
      const msg = json.errors?.[0]?.message || JSON.stringify(json);
      throw new Error(`BrowserQL Error: ${msg}`);
    }

    const liveUrl = json.data?.liveURL?.liveURL;
    if (!liveUrl) {
      throw new Error("No liveURL returned from BrowserQL");
    }

    return NextResponse.json({
      ok: true,
      liveUrl,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
