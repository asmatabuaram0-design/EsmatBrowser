import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, userAgent, language, resolution, proxy } = await req.json();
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

    const [wStr, hStr] = (resolution || "1280x800").split("x");
    const width = parseInt(wStr, 10) || 1280;
    const height = parseInt(hStr, 10) || 800;

    let endpoint = ["https://production-sfo", ".browserless", ".io/function?stealth=true&token="].join("") + token;
    if (proxy && proxy.host && proxy.port) {
      endpoint += `&--proxy-server=${encodeURIComponent(`${proxy.type || "http"}://${proxy.host}:${proxy.port}`)}`;
    }

    const puppeteerCode = `
      export default async function ({ page, context }) {
        const { target, userAgent, language, width, height } = context;
        await page.setViewport({ width, height });
        if (userAgent) await page.setUserAgent(userAgent);
        if (language) {
          await page.setExtraHTTPHeaders({ "Accept-Language": language });
        }
        
        const cdp = await page.createCDPSession();
        const { liveURL } = await cdp.send("Browserless.liveURL", {
          timeout: 60000,
          quality: 80,
          interactable: true,
        });

        page.goto(target, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => {});

        return {
          data: { liveURL },
          type: "application/json"
        };
      }
    `;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: puppeteerCode,
        context: { target, userAgent, language, width, height },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Browserless Error (${res.status}): ${errText}`);
    }

    const raw = await res.json();
    const result = raw.data || raw;
    if (!result.liveURL) {
      throw new Error("Could not create live stream session");
    }

    return NextResponse.json({
      ok: true,
      liveUrl: result.liveURL,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
