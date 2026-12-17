import { NextResponse } from "next/server";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);
const processRegistry = globalThis as typeof globalThis & {
  __esmatBrowserProcesses?: Map<string, ChildProcess>;
};
const runningProcesses =
  processRegistry.__esmatBrowserProcesses ??=
    new Map<string, ChildProcess>();

interface BrowserRequest {
  action?: unknown;
  profile?: {
    id?: unknown;
    resolution?: unknown;
    webRTC?: unknown;
  } | null;
  proxy?: unknown;
}

function findBrowserExecutable(): string | null {
  const localAppData = process.env.LOCALAPPDATA || "";
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(localAppData, "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    path.join(localAppData, "Microsoft\\Edge\\Application\\msedge.exe"),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate)) ?? null;
}

function validProfileId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(value);
}

function parseResolution(value: unknown): [number, number] {
  if (typeof value !== "string") return [1280, 800];
  const match = /^(\d{3,4})x(\d{3,4})$/.exec(value);
  if (!match) return [1280, 800];

  const width = Number(match[1]);
  const height = Number(match[2]);
  return width >= 640 && width <= 7680 && height >= 480 && height <= 4320
    ? [width, height]
    : [1280, 800];
}

function parseProxy(proxy: unknown): string | null {
  if (!proxy || typeof proxy !== "object") return null;

  const value = proxy as { host?: unknown; port?: unknown; type?: unknown };
  if (
    typeof value.host !== "string" ||
    !Number.isInteger(value.port) ||
    (value.type !== "HTTP" && value.type !== "SOCKS5")
  ) {
    throw new Error("بيانات البروكسي غير صالحة");
  }

  const host = value.host.trim();
  const port = value.port as number;
  const hostname = host.startsWith("[") && host.endsWith("]")
    ? host.slice(1, -1)
    : host;
  if (
    !hostname ||
    /[\s/@?#\\]/.test(hostname) ||
    !/^[A-Za-z0-9.:%-]+$/.test(hostname) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("عنوان البروكسي أو منفذه غير صالح");
  }

  const formattedHost = hostname.includes(":") ? `[${hostname}]` : hostname;
  const protocol = value.type === "SOCKS5" ? "socks5" : "http";
  return `${protocol}://${formattedHost}:${port}`;
}

function launchBrowser(executable: string, args: string[]): Promise<ChildProcess> {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { stdio: "ignore" });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("انتهت مهلة تشغيل المتصفح"));
    }, 10000);

    child.once("spawn", () => {
      clearTimeout(timer);
      resolve(child);
    });
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

export async function POST(request: Request) {
  let body: BrowserRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "بيانات الطلب غير صالحة" },
      { status: 400 },
    );
  }

  try {
    const { action, profile } = body ?? {};
    const profileId = profile?.id;

    if (!validProfileId(profileId)) {
      return NextResponse.json(
        { ok: false, error: "معرّف الملف الشخصي غير صالح" },
        { status: 400 },
      );
    }

    if (action === "stop") {
      const child = runningProcesses.get(profileId);
      if (!child?.pid) {
        return NextResponse.json(
          { ok: false, error: "لا توجد عملية متصفح مسجلة لهذا الملف" },
          { status: 404 },
        );
      }

      if (process.platform !== "win32") {
        return NextResponse.json(
          { ok: false, error: "إيقاف المتصفح بهذه الطريقة متاح على Windows فقط" },
          { status: 501 },
        );
      }

      try {
        await execFileAsync("taskkill", [
          "/PID",
          String(child.pid),
          "/T",
          "/F",
        ]);
      } catch (error) {
        throw new Error(
          `تعذر إغلاق عملية المتصفح: ${
            error instanceof Error ? error.message : "خطأ غير معروف"
          }`,
        );
      }
      runningProcesses.delete(profileId);
      return NextResponse.json({ ok: true, status: "stopped" });
    }

    if (action !== "start") {
      return NextResponse.json(
        { ok: false, error: "الإجراء غير صالح" },
        { status: 400 },
      );
    }

    const existing = runningProcesses.get(profileId);
    if (existing && existing.exitCode === null && existing.signalCode === null) {
      return NextResponse.json(
        { ok: false, error: "هذا الملف لديه متصفح يعمل بالفعل" },
        { status: 409 },
      );
    }

    const executable = findBrowserExecutable();
    if (!executable) {
      return NextResponse.json(
        {
          ok: false,
          error: "لم يتم العثور على Google Chrome أو Microsoft Edge مثبتاً على الجهاز",
        },
        { status: 404 },
      );
    }

    const profilesRoot = path.resolve(process.cwd(), "browser-profiles");
    const userDataDir = path.resolve(profilesRoot, profileId);
    if (!userDataDir.startsWith(`${profilesRoot}${path.sep}`)) {
      return NextResponse.json(
        { ok: false, error: "مسار ملف المتصفح غير صالح" },
        { status: 400 },
      );
    }
    fs.mkdirSync(userDataDir, { recursive: true });

    const args = [
      `--user-data-dir=${userDataDir}`,
      `--window-size=${parseResolution(profile?.resolution).join(",")}`,
      "--no-first-run",
      "--no-default-browser-check",
    ];

    if (profile?.webRTC === "disabled" || profile?.webRTC === "fake") {
      args.push("--force-webrtc-ip-handling-policy=disable_non_proxied_udp");
    }

    let proxyServer: string | null;
    try {
      proxyServer = parseProxy(body.proxy);
    } catch (error) {
      return NextResponse.json(
        {
          ok: false,
          error: error instanceof Error ? error.message : "بيانات البروكسي غير صالحة",
        },
        { status: 400 },
      );
    }
    if (proxyServer) args.push(`--proxy-server=${proxyServer}`);

    const child = await launchBrowser(executable, args);
    runningProcesses.set(profileId, child);
    child.once("exit", () => {
      if (runningProcesses.get(profileId) === child) {
        runningProcesses.delete(profileId);
      }
    });

    return NextResponse.json({
      ok: true,
      status: "running",
      pid: child.pid,
      browser: path.basename(executable),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "حدث خطأ غير متوقع",
      },
      { status: 500 },
    );
  }
}
