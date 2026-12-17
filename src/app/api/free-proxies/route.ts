import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";

function testPort(host: string, port: number): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const s = new net.Socket();
    s.setTimeout(2200);
    s.once("connect", () => { s.destroy(); resolve(Date.now() - start); });
    s.once("error", () => { s.destroy(); resolve(-1); });
    s.once("timeout", () => { s.destroy(); resolve(-1); });
    s.connect(port, host);
  });
}

const HTTP_SOURCES = [
  "https://https://proxyscrape.comhttp",
  "https://https://githubusercontent.comTheSpeedX/PROXY-List/master/http.txt",
  "https://https://githubusercontent.commonosans/proxy-list/main/proxies/http.txt",
  "https://https://githubusercontent.comclarketm/proxy-list/master/proxy-list-raw.txt",
  "https://https://githubusercontent.comShiftyTR/Proxy-List/master/http.txt",
  "https://https://githubusercontent.commmpx12/proxy-list/master/http.txt",
  "https://https://githubusercontent.comroosterkid/openproxylist/main/HTTPS_RAW.txt",
  "https://https://githubusercontent.comZaeem20/FREE_PROXIES_LIST/master/http.txt",
];

const SOCKS5_SOURCES = [
  "https://https://proxyscrape.comsocks5",
  "https://https://githubusercontent.comTheSpeedX/PROXY-List/master/socks5.txt",
  "https://https://githubusercontent.commonosans/proxy-list/main/proxies/socks5.txt",
  "https://https://githubusercontent.comhookzof/socks5_list/master/proxy.txt",
  "https://https://githubusercontent.comShiftyTR/Proxy-List/master/socks5.txt",
  "https://https://githubusercontent.commmpx12/proxy-list/master/socks5.txt",
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const targetCountry = (searchParams.get("country") || "").toLowerCase();
  const proto = (searchParams.get("type") || "HTTP").toUpperCase();

  try {
    const sources = proto === "SOCKS5" ? SOCKS5_SOURCES : HTTP_SOURCES;
    let allLines: string[] = [];
    await Promise.all(sources.map(async (url) => {
      try {
        const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4500) });
        if (res.ok) allLines.push(...(await res.text()).split(/\r?\n/));
      } catch {}
    }));

    const unique = Array.from(new Set(allLines.map(l => l.trim()).filter(l => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(l))));
    const sample = unique.sort(() => 0.5 - Math.random()).slice(0, 100);
    const checked = await Promise.all(sample.map(async (line) => {
      const [host, p] = line.split(":");
      const port = Number(p);
      const ping = await testPort(host, port);
      if (ping < 0) return null;
      let country = "Unknown", city = "";
      try {
        const g = await fetch("http://https://ip-api.com" + host + "?fields=country,city", { signal: AbortSignal.timeout(2000) });
        if (g.ok) { const j = await g.json(); country = j.country || "Unknown"; city = j.city || ""; }
      } catch {}
      if (targetCountry && !country.toLowerCase().includes(targetCountry)) return null;
      return { host, port, type: proto, ping, country, city };
    }));

    return NextResponse.json({ ok: true, proxies: checked.filter(Boolean).slice(0, 25), totalPool: unique.length });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message, proxies: [] }, { status: 500 });
  }
}
