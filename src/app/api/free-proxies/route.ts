import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";

const COUNTRY_CODES: Record<string, string> = {
  "united states": "US",
  "germany": "DE",
  "united kingdom": "GB",
  "france": "FR",
  "netherlands": "NL",
  "singapore": "SG",
  "brazil": "BR",
  "turkey": "TR",
  "saudi arabia": "SA",
  "united arab emirates": "AE",
  "egypt": "EG",
  "jordan": "JO",
  "canada": "CA",
  "russia": "RU",
  "japan": "JP",
  "india": "IN",
};

function testPort(host: string, port: number): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const s = new net.Socket();
    s.setTimeout(3000);
    s.once("connect", () => { s.destroy(); resolve(Date.now() - start); });
    s.once("error", () => { s.destroy(); resolve(-1); });
    s.once("timeout", () => { s.destroy(); resolve(-1); });
    s.connect(port, host);
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const targetCountry = (searchParams.get("country") || "").toLowerCase();
  const proto = (searchParams.get("type") || "HTTP").toLowerCase();
  const code = COUNTRY_CODES[targetCountry] || "all";

  try {
    const urls = [
      ["https://api.", "https://proxyscrape.com", proto, "&country=", code].join(""),
      ...(code === "all" ? [["https://raw.", "https://githubusercontent.com", proto === "socks5" ? "socks5.txt" : "http.txt"].join("")] : []),
    ];

    let allLines: string[] = [];
    for (const u of urls) {
      try {
        const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(5000) });
        if (res.ok) allLines.push(...(await res.text()).split(/\r?\n/));
      } catch {}
    }

    const unique = Array.from(new Set(allLines.map(l => l.trim()).filter(l => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(l))));
    const sample = unique.sort(() => 0.5 - Math.random()).slice(0, 100);

    const checked = await Promise.all(sample.map(async (line) => {
      const [host, p] = line.split(":");
      const port = Number(p);
      const ping = await testPort(host, port);
      if (ping < 0) return null;
      return { host, port, type: proto.toUpperCase(), ping, country: code === "all" ? "Global" : code };
    }));

    const working = checked.filter(Boolean).sort((a: any, b: any) => a.ping - b.ping).slice(0, 20);
    return NextResponse.json({ ok: true, proxies: working, totalPool: unique.length });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message, proxies: [] }, { status: 500 });
  }
}
