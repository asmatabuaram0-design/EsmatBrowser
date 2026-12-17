import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, userAgent, language, resolution, proxy, action } = await req.json();
    let input = (url || "https://ipify.org").trim();
    let target = input;

    if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
      target = ["https://www", ".duckduckgo", ".com/?q="].join("") + encodeURIComponent(input);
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
        const { target, userAgent, language, width, height, action } = context;
        await page.setViewport({ width, height });
        if (userAgent) await page.setUserAgent(userAgent);
        if (language) {
          await page.setExtraHTTPHeaders({ "Accept-Language": language });
        }
        await page.goto(target, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => {});
        await new Promise(r => setTimeout(r, 5000));
        
        if (action) {
          if (action.type === "click") {
            await page.mouse.click(action.x, action.y);
            await new Promise(r => setTimeout(r, 5000));
          } else if (action.type === "type" && action.text) {
            await page.keyboard.type(action.text, { delay: 40 });
            if (action.enter) {
              await page.keyboard.press("Enter");
              await new Promise(r => setTimeout(r, 2000));
            }
          } else if (action.type === "scroll") {
            await page.evaluate((dy) => window.scrollBy(0, dy), action.deltaY || 400);
            await new Promise(r => setTimeout(r, 600));
          }
        }

        const screenshot = await page.screenshot({ encoding: "base64", type: "jpeg", quality: 80 });
        const finalUrl = page.url();
        return {
          data: { screenshot, finalUrl, width, height },
          type: "application/json"
        };
      }
    `;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: puppeteerCode,
        context: { target, userAgent, language, width, height, action },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Browserless Error (${res.status}): ${errText}`);
    }

    const raw = await res.json();
    const result = raw.data || raw;
    if (!result.screenshot) {
      throw new Error("No screenshot returned from Browserless");
    }

    return NextResponse.json({
      ok: true,
      screenshot: result.screenshot,
      finalUrl: result.finalUrl || target,
      width: result.width || width,
      height: result.height || height,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

