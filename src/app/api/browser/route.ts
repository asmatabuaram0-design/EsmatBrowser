import { NextResponse } from "next/server";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
const runningProcesses = new Map<string, ChildProcess>();

function findBrowserExecutable(): string | null {
  if (process.env.VERCEL === "1" || process.platform !== "win32") return null;
  const candidates = [
    path.join(process.env["PROGRAMFILES"] || "C:\\Program Files", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env["LOCALAPPDATA"] || "", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Microsoft/Edge/Application/msedge.exe"),
    path.join(process.env["PROGRAMFILES"] || "C:\\Program Files", "Microsoft/Edge/Application/msedge.exe"),
  ];
  for (const exe of candidates) {
    if (exe && fs.existsSync(exe)) return exe;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, profile, proxy } = body;
    const profileId = String(profile?.id || "default").replace(/[^a-zA-Z0-9_-]/g, "_");

    if (action === "stop") {
      const child = runningProcesses.get(profileId);
      if (child && !child.killed) child.kill();
      runningProcesses.delete(profileId);
      return NextResponse.json({ ok: true, status: "stopped" });
    }

    const executable = findBrowserExecutable();
    if (!executable) {
      return NextResponse.json({ ok: true, status: "running", mode: "cloud", url: "https://ipinfo.io" });
    }

    const existing = runningProcesses.get(profileId);
    if (existing && !existing.killed) {
      return NextResponse.json({ ok: true, status: "running", pid: existing.pid });
    }

    const userDataDir = path.join("/tmp", "esmat-profiles", profileId);
    fs.mkdirSync(userDataDir, { recursive: true });

    const [w, h] = String(profile?.resolution || "1280x800").split("x").map(Number);
    const args = [
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      `--window-size=${w || 1280},${h || 800}`,
    ];
    if (profile?.userAgent) args.push(`--user-agent=${profile.userAgent}`);
    if (proxy?.host && proxy?.port) {
      const scheme = String(proxy.type || "HTTP").toLowerCase() === "socks5" ? "socks5" : "http";
      args.push(`--proxy-server=${scheme}://${proxy.host}:${proxy.port}`);
    }
    args.push("https://ipinfo.io");

    const child = spawn(/*turbopackIgnore: true*/ executable, args, { stdio: "ignore" });
    runningProcesses.set(profileId, child);
    child.once("exit", () => runningProcesses.delete(profileId));

    return NextResponse.json({ ok: true, status: "running", pid: child.pid });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Failed" }, { status: 500 });
  }
}
