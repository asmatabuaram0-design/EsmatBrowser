import { NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";

export const runtime = "nodejs";

function connect(address: string, family: number, port: number): Promise<number> {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = new net.Socket();
    socket.setTimeout(5000);
    socket.once("connect", () => { socket.destroy(); resolve(Date.now() - start); });
    socket.once("error", () => { socket.destroy(); resolve(-1); });
    socket.once("timeout", () => { socket.destroy(); resolve(-1); });
    socket.connect({ host: address, family, port });
  });
}

export async function POST(request: Request) {
  try {
    const { host, port } = await request.json();
    if (!host || !port) return NextResponse.json({ online: false, ping: null }, { status: 400 });

    const cleanHost = String(host).trim();
    const addresses = net.isIP(cleanHost)
      ? [{ address: cleanHost, family: net.isIP(cleanHost) }]
      : await dns.lookup(cleanHost, { all: true });

    const results = await Promise.all(addresses.map((a) => connect(a.address, a.family, Number(port))));
    const valid = results.filter((p) => p >= 0);
    if (!valid.length) return NextResponse.json({ online: false, ping: null });

    let geo = {};
    try {
      const res = await fetch(`http://ip-api.com{addresses[0].address}?fields=country,city,isp`);
      if (res.ok) geo = await res.json();
    } catch {}

    return NextResponse.json({ online: true, ping: Math.min(...valid), ...geo });
  } catch {
    return NextResponse.json({ online: false, ping: null });
  }
}
