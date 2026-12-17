import { NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";

export const runtime = "nodejs";

function isPublicIpv4(address: string): boolean {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((part) => part < 0 || part > 255)) {
    return false;
  }

  const [a, b, c] = octets;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function isPublicIpv6(address: string): boolean {
  const normalized = address.toLowerCase().split("%")[0];
  if (normalized.startsWith("::ffff:")) {
    const mappedIpv4 = normalized.slice("::ffff:".length);
    return net.isIPv4(mappedIpv4) && isPublicIpv4(mappedIpv4);
  }

  const firstGroup = parseInt(normalized.split(":")[0] || "0", 16);
  return (
    firstGroup >= 0x2000 &&
    firstGroup <= 0x3fff &&
    !normalized.startsWith("2001:db8:")
  );
}

function isPublicAddress(address: string): boolean {
  if (net.isIPv4(address)) return isPublicIpv4(address);
  if (net.isIPv6(address)) return isPublicIpv6(address);
  return false;
}

function connect(address: string, family: number, port: number): Promise<number> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const socket = new net.Socket();
    let settled = false;

    const finish = (online: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(online ? Date.now() - startedAt : -1);
    };

    socket.setTimeout(5000);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.once("timeout", () => finish(false));
    socket.connect({ host: address, family, port });
  });
}

export async function POST(request: Request) {
  let host: unknown;
  let port: unknown;

  try {
    ({ host, port } = await request.json());
  } catch {
    return NextResponse.json(
      { online: false, ping: null, error: "بيانات الطلب غير صالحة" },
      { status: 400 },
    );
  }

  if (
    typeof host !== "string" ||
    !host.trim() ||
    /[\s/@?#\\]/.test(host) ||
    !Number.isInteger(port) ||
    Number(port) < 1 ||
    Number(port) > 65535
  ) {
    return NextResponse.json(
      { online: false, ping: null, error: "عنوان البروكسي أو منفذه غير صالح" },
      { status: 400 },
    );
  }

  const normalizedHost = host.trim().replace(/^\[|\]$/g, "");
  try {
    const addresses = net.isIP(normalizedHost)
      ? [{ address: normalizedHost, family: net.isIP(normalizedHost) }]
      : await dns.lookup(normalizedHost, { all: true, verbatim: true });

    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
      return NextResponse.json(
        {
          online: false,
          ping: null,
          error: "يُسمح بفحص البروكسيات ذات العناوين العامة فقط",
        },
        { status: 400 },
      );
    }

    const results = await Promise.all(
      addresses.map(({ address, family }) =>
        connect(address, family, Number(port)),
      ),
    );
    const successfulPings = results.filter((ping) => ping >= 0);
    if (!successfulPings.length) {
      return NextResponse.json({ online: false, ping: null });
    }

    return NextResponse.json({
      online: true,
      ping: Math.min(...successfulPings),
    });
  } catch {
    return NextResponse.json({ online: false, ping: null });
  }
}
