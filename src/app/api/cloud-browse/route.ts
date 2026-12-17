import { NextResponse } from "next/server";

export const runtime = "nodejs";

function resolveTarget(url?: string) {
  let input = (url || "https://ipify.org").trim();
  if (!/^https?:\/\//i.test(input) && (!input.includes(".") || input.includes(" "))) {
    return ["https://duckduckgo", ".com/?q="].join("") + encodeURIComponent(input);
  }
  if (!/^https?:\/\//i.test(input)) {
    return "https://" + input;
  }
  return input;
}

async function navigateExistingSession(wsEndpoint: string, targetUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const ws = new WebSocket(wsEndpoint);
      const timer = setTimeout(() => {
        try { ws.close(); } catch {}
        resolve(false);
      }, 6000);

      ws.onopen = () => {
        ws.send(JSON.stringify({ id: 1, method: "Target.getTargets" }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.id === 1 && msg.result?.targetInfos) {
            const pageTarget = msg.result.targetInfos.find((t: any) => t.type === "page");
            if (!pageTarget) {
              clearTimeout(timer);
              ws.close();
              resolve(false);
              return;
            }
            ws.send(JSON.stringify({
              id: 2,
              method: "Target.attachToTarget",
              params: { targetId: pageTarget.targetId, flatten: true },
            }));
          } else if (msg.id === 2 && msg.result?.sessionId) {
            ws.send(JSON.stringify({
              id: 3,
              sessionId: msg.result.sessionId,
              method: "Page.navigate",
              params: { url: targetUrl },
            }));
          } else if (msg.id === 3) {
            clearTimeout(timer);
            setTimeout(() => {
              try { ws.close(); } catch {}
              resolve(true);
            }, 300);
          }
        } catch {
          clearTimeout(timer);
          try { ws.close(); } catch {}
          resolve(false);
        }
      };

      ws.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
    } catch {
      resolve(false);
    }
  });
}

export async function POST(req: Request) {
  try {
    const { url, resolution, proxy, wsEndpoint, forceNew } = await req.json();
    const token = process.env.BROWSERLESS_API_KEY;
    if (!token) {
      throw new Error("BROWSERLESS_API_KEY is missing in environment variables");
    }

    const target = resolveTarget(url);

    // 1. إذا كانت هناك جلسة نشطة حالياً، وجّهها للرابط الجديد فوراً دون فتح جلسة جديدة
    if (wsEndpoint && !forceNew) {
      const navigated = await navigateExistingSession(wsEndpoint, target);
      if (navigated) {
        return NextResponse.json({
          ok: true,
          reused: true,
          wsEndpoint,
        });
      }
    }

    // 2. فتح جلسة جديدة فقط عند التشغيل الأول أو عند انتهاء الوقت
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
      if (msg.includes("concurrency limit")) {
        throw new Error("الجلسة السابقة ما زالت تغلق في السحابة، انتظر 15 ثانية ثم اضغط Reconnect");
      }
      throw new Error(`BrowserQL Error: ${msg}`);
    }

    const liveUrl = json.data?.liveURL?.liveURL;
    const newWsEndpoint = json.data?.reconnect?.browserWSEndpoint || "";

    if (!liveUrl) {
      throw new Error("No liveURL returned from BrowserQL");
    }

    return NextResponse.json({
      ok: true,
      reused: false,
      liveUrl,
      wsEndpoint: newWsEndpoint,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
