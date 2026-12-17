import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";

const CODES: Record<string, string> = {
  "united states": "US", "germany": "DE", "united kingdom": "GB", "france": "FR",
  "netherlands": "NL", "singapore": "SG", "brazil": "BR", "turkey": "TR",
  "saudi arabia": "SA", "united arab emirates": "AE", "egypt": "EG", "jordan": "JO",
  "canada": "CA", "russia": "RU", "japan": "JP", "india": "IN",
};

function testRealSpeed(host: string, port: number): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const s = new net.Socket();
    s.setTimeout(2200);

    s.once("connect", () => {
      s.write("CONNECT example.com:443 HTTP/1.1\r\nHost: example.com:443\r\n\r\n");
    });

    s.once("data", (chunk) => {
      const resp = chunk.toString();
      s.destroy();
      if (resp.includes("200")) {
        resolve(Date.now() - start);
      } else {
        resolve(-1);
      }
    });

    s.once("error", () => { s.destroy(); resolve(-1); });
    s.once("timeout", () => { s.destroy(); resolve(-1); });
    s.connect(port, host);
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const targetCountry = (searchParams.get("country") || "").toLowerCase();
  const proto = (searchParams.get("type") || "HTTP").toLowerCase();
  const code = CODES[targetCountry] || "all";

  try {
    const fetchUrls = [
      `https://api.proxyscrape.com/v2/?request=displayproxies&timeout=2000&ssl=all&anonymity=all&protocol=${proto}&country=${code}`,
      ...(code === "all" ? [`https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/${proto === "socks5" ? "socks5.txt" : "http.txt"}`] : []),
    ];

    let allLines: string[] = [];
    for (const u of fetchUrls) {
      try {
        const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(5000) });
        if (res.ok) allLines.push(...(await res.text()).split(/\r?\n/));
      } catch {}
    }

    const unique = Array.from(new Set(allLines.map(l => l.trim()).filter(l => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(l))));
    const sample = unique.sort(() => 0.5 - Math.random()).slice(0, 150);

    const checked = await Promise.all(sample.map(async (line) => {
      const [host, p] = line.split(":");
      const port = Number(p);
      const ping = await testRealSpeed(host, port);
      if (ping < 0) return null;
      return { host, port, type: proto.toUpperCase(), ping };
    }));

    const working = checked.filter(Boolean).sort((a: any, b: any) => a.ping - b.ping).slice(0, 15);
    return NextResponse.json({ ok: true, proxies: working, totalPool: unique.length });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message, proxies: [], totalPool: 0 }, { status: 500 });
  }
}
