import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";

const CODES: Record<string, string> = {
  "united states": "US", "germany": "DE", "united kingdom": "GB", "france": "FR",
  "netherlands": "NL", "singapore": "SG", "brazil": "BR", "turkey": "TR",
  "saudi arabia": "SA", "united arab emirates": "AE", "egypt": "EG", "jordan": "JO",
  "canada": "CA", "russia": "RU", "japan": "JP", "india": "IN",
};

function testHttpsTunnel(host: string, port: number, proto: string): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const s = new net.Socket();
    s.setTimeout(1800);

    s.once("connect", () => {
      if (proto === "socks5") {
        // ?????? SOCKS5 ?????? ?????? ?? ????
        s.write(Buffer.from([0x05, 0x01, 0x00]));
      } else {
        // ?????? ??? HTTPS ????? ?????? ?? ??? ???? ERR_CONNECTION_CLOSED
        s.write("CONNECT api.ipify.org:443 HTTP/1.1\r\nHost: api.ipify.org:443\r\n\r\n");
      }
    });

    s.once("data", (buf) => {
      s.destroy();
      if (proto === "socks5") {
        if (buf[0] === 0x05 && buf[1] === 0x00) return resolve(Date.now() - start);
      } else {
        const text = buf.toString();
        if (text.includes("200")) return resolve(Date.now() - start);
      }
      resolve(-1);
    });

    s.once("error", () => { s.destroy(); resolve(-1); });
    s.once("timeout", () => { s.destroy(); resolve(-1); });
    s.connect(port, host);
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const targetCountry = (searchParams.get("country") || "").toLowerCase();
  const proto = (searchParams.get("type") || "SOCKS5").toLowerCase();
  const code = CODES[targetCountry] || "all";

  try {
    const file = proto === "socks5" ? "socks5.txt" : "http.txt";
    const fetchUrls = [
      `https://api.proxyscrape.com/v2/?request=displayproxies&timeout=1500&ssl=yes&anonymity=elite&protocol=${proto}&country=${code}`,
      ...(code === "all" ? [`https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/${file}`, `https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/${file}`] : []),
    ];

    let allLines: string[] = [];
    await Promise.all(fetchUrls.map(async (u) => {
      try {
        const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(3500) });
        if (res.ok) allLines.push(...(await res.text()).split(/\r?\n/));
      } catch {}
    }));

    const unique = Array.from(new Set(allLines.map(l => l.trim()).filter(l => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(l))));
    const sample = unique.sort(() => 0.5 - Math.random()).slice(0, 120);

    const winners: any[] = [];
    await new Promise<void>((done) => {
      let finished = 0;
      if (!sample.length) return done();
      sample.forEach(async (line) => {
        const [host, p] = line.split(":");
        const port = Number(p);
        const ping = await testHttpsTunnel(host, port, proto);
        if (ping > 0 && winners.length < 8) {
          winners.push({ host, port, type: proto.toUpperCase(), ping });
          if (winners.length >= 8) return done();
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
