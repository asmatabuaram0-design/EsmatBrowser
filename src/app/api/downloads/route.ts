import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function GET() {
  const dir = path.join(process.cwd(), "public", "downloads");
  let files: { name: string; size: number; sizeHuman: string; sha256: string; url: string }[] = [];
  try {
    const names = fs.readdirSync(dir).sort();
    files = names.map((name) => {
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      const buf = fs.readFileSync(full);
      const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      const sizeHuman = stat.size < 1024 ? `${stat.size} B` : `${(stat.size / 1024).toFixed(1)} KB`;
      return { name, size: stat.size, sizeHuman, sha256, url: `/downloads/${encodeURIComponent(name)}` };
    });
  } catch (e) {
    return NextResponse.json({ error: "downloads folder not found", files: [] }, { status: 500 });
  }
  const totalSize = files.reduce((a, f) => a + f.size, 0);
  return NextResponse.json({
    version: "v2026.1.4",
    files,
    totalFiles: files.length,
    totalSize,
    zipContents: {
      "EsmatAbuAram-Windows-64bit-v2026.1.4.zip": ["EsmatAbuAram-Windows-Installer.bat", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"],
      "EsmatAbuAram-macOS-Intel-v2026.1.4.zip": ["EsmatAbuAram-macOS-Installer.sh", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"],
      "EsmatAbuAram-macOS-ARM-v2026.1.4.zip": ["EsmatAbuAram-macOS-Installer.sh", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"],
    },
  });
}
