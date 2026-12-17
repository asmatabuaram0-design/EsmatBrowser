import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";

const CODES: Record<string, string> = {
  "united states": "US", "germany": "DE", "united kingdom": "GB", "france": "FR",
  "netherlands": "NL", "singapore": "SG", "brazil": "BR", "turkey": "TR",
  "saudi arabia": "SA", "united arab emirates": "AE", "egypt": "EG", "jordan": "JO",
  "canada": "CA", "russia": "RU", "japan": "JP", "india": "IN",
};

function testFast(host: string, port: number): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const s = new net.Socket();
    s.setTimeout(1200);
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
  const code = CODES[targetCountry] || "all";

  try {
    const fetchUrls = [
      `https://api.proxyscrape.com/v2/?request=displayproxies&timeout=1500&ssl=all&anonymity=all&protocol=${proto}&country=${code}`,
      ...(code === "all" ? [`https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/${proto === "socks5" ? "socks5.txt" : "http.txt"}`] : []),
    ];

    let allLines: string[] = [];
    await Promise.all(fetchUrls.map(async (u) => {
      try {
        const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(3000) });
        if (res.ok) allLines.push(...(await res.text()).split(/\r?\n/));
      } catch {}
    }));

    const unique = Array.from(new Set(allLines.map(l => l.trim()).filter(l => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(l))));
    const sample = unique.sort(() => 0.5 - Math.random()).slice(0, 60);

    const winners: any[] = [];
    await new Promise<void>((done) => {
      let finished = 0;
      if (!sample.length) return done();
      sample.forEach(async (line) => {
        const [host, p] = line.split(":");
        const port = Number(p);
        const ping = await testFast(host, port);
        if (ping > 0 && winners.length < 10) {
          winners.push({ host, port, type: proto.toUpperCase(), ping });
          if (winners.length >= 10) return done();
        }
        finished++;
        if (finished >= sample.length) done();
      });
    });

    const working = winners.sort((a, b) => a.ping - b.ping);
    return NextResponse.json({ ok: true, proxies: working, totalPool: unique.length });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message, proxies: [], totalPool: 0 }, { status: 500 });
  }
}
