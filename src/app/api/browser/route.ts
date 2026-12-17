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
  processRegistry.__esmatBrowserProcesses ??= new Map<string, ChildProcess>();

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
  return candidates.find((c) => fs.existsSync(c)) ?? null;
}

function parseResolution(value: unknown): [number, number] {
  if (typeof value !== "string") return [1280, 800];
  const parts = value.split("x");
  if (parts.length !== 2) return [1280, 800];
  const w = Number(parts[0]);
  const h = Number(parts[1]);
  return w >= 320 && h >= 480 ? [w, h] : [1280, 800];
}

export async function POST(request: Request) {
  try {
    const { action, profile, proxy } = await request.json();
    const profileId = profile?.id;
    if (typeof profileId !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(profileId)) {
      return NextResponse.json({ ok: false, error: "معرّف الملف غير صالح" }, { status: 400 });
    }

    if (action === "stop") {
      const child = runningProcesses.get(profileId);
      if (child?.pid && process.platform === "win32") {
        await execFileAsync("taskkill", ["/PID", String(child.pid), "/T", "/F"]).catch(() => {});
      }
      runningProcesses.delete(profileId);
      return NextResponse.json({ ok: true, status: "stopped" });
    }

    const executable = findBrowserExecutable();
    if (!executable) {
      return NextResponse.json({ ok: false, error: "لم يتم العثور على Chrome أو Edge" }, { status: 404 });
    }

    const userDataDir = path.resolve(process.cwd(), "browser-profiles", profileId);
    fs.mkdirSync(userDataDir, { recursive: true });

    const args = [
      `--user-data-dir=${userDataDir}`,
      `--window-size=${parseResolution(profile?.resolution).join(",")}`,
      "--no-first-run",
      "--no-default-browser-check",
    ];

    if (typeof profile?.userAgent === "string" && profile.userAgent.trim()) {
      args.push(`--user-agent=${profile.userAgent.trim()}`);
    }
    if (profile?.webRTC === "disabled" || profile?.webRTC === "fake") {
      args.push("--force-webrtc-ip-handling-policy=disable_non_proxied_udp");
    }
    if (proxy && proxy.host && proxy.port) {
      const proto = String(proxy.type).toUpperCase() === "SOCKS5" ? "socks5" : "http";
      args.push(`--proxy-server=${proto}://${proxy.host}:${proxy.port}`);
    }
    args.push("https://ipinfo.io");

    const child = spawn(executable, args, {
      stdio: "ignore",
      env: profile?.timezone ? { ...process.env, TZ: profile.timezone } : process.env,
    });
    runningProcesses.set(profileId, child);
    child.once("exit", () => runningProcesses.delete(profileId));

    return NextResponse.json({ ok: true, status: "running", pid: child.pid });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
