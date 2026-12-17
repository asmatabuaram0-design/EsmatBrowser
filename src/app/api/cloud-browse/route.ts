import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url, resolution, proxy, action, sessionId } = await req.json();
    const token = process.env.BROWSERLESS_API_KEY;
    if (!token) {
      throw new Error("BROWSERLESS_API_KEY is missing in environment variables");
    }

    // إغلاق الجلسة السابقة فوراً لتحرير الحد الأقصى في الخطة المجانية
    if (sessionId) {
      const killUrl = ["https://production-sfo", ".browserless", ".io/kill/"].join("") + `${sessionId}?token=${token}`;
      await fetch(killUrl, { method: "GET" }).catch(() => {});
    }

    if (action === "stop") {
      return NextResponse.json({ ok: true });
    }

    let input = (url || "https://ipify.org").trim();
    let target = input;

    if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
      target = ["https://duckduckgo", ".com/?q="].join("") + encodeURIComponent(input);
    } else if (!/^https?:\/\//i.test(input)) {
      target = "https://" + input;
    }

    let bqlEndpoint = ["https://production-sfo", ".browserless", ".io/chromium/bql?token="].join("") + token;
    if (proxy && proxy.host && proxy.port) {
      bqlEndpoint += `&--proxy-server=${encodeURIComponent(`${proxy.type || "http"}://${proxy.host}:${proxy.port}`)}`;
    }

    const [wStr, hStr] = (resolution || "1280x800").split("x");
    const width = parseInt(wStr, 10) || 1280;
    const height = parseInt(hStr, 10) || 800;

    const query = `
      mutation LiveSession($url: String!, $width: Float!, $height: Float!) {
        viewport(width: $width, height: $height) {
          width
          height
        }
        goto(url: $url, waitUntil: domContentLoaded) {
          status
        }
        liveURL(timeout: 60000, quality: 85, interactable: true) {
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
        variables: { url: target, width, height },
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

    // استخراج معرف الجلسة من الرابط لإمكانية إغلاقها لاحقاً
    const match = liveUrl.match(/\/sessions\/([^/?]+)/);
    const newSessionId = match ? match[1] : "";

    return NextResponse.json({
      ok: true,
      liveUrl,
      sessionId: newSessionId,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
