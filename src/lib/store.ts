export type PlanId = "starter" | "pro" | "team";
export type OSId = "windows" | "macos" | "linux";
export type ProxyType = "HTTP" | "SOCKS5";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  plan: PlanId;
  createdAt: string;
}

export interface Fingerprint {
  cpu: number;
  ram: number;
  gpu: string;
  language: string;
  canvasSeed: string;
  audioSeed: string;
  screenDepth: number;
  platform: string;
  battery: number;
  touchPoints: number;
}

export interface Profile {
  id: string;
  userId: string;
  name: string;
  os: OSId;
  userAgent: string;
  resolution: string;
  webRTC: "real" | "fake" | "disabled";
  canvasNoise: boolean;
  webGLNoise: boolean;
  timezone: string;
  proxyId: string | null;
  fingerprint: Fingerprint;
  cookies: number;
  status: "stopped" | "running";
  lastActive: string;
  createdAt: string;
  sessionSeconds: number;
}

export interface ProxyItem {
  id: string;
  userId: string;
  host: string;
  port: number;
  type: ProxyType;
  username: string;
  password: string;
  status: "unchecked" | "online" | "offline" | "checking";
  ping: number | null;
  lastChecked: string | null;
  createdAt: string;
}

export const PLANS: Record<PlanId, { name: string; en: string; limit: number; desc: string; features: string[] }> = {
  starter: {
    name: "البداية", en: "Starter", limit: 10,
    desc: "مثالي للتجربة وإدارة حساباتك الأولى",
    features: ["10 ملفات متصفح", "بصمة رقمية أساسية", "5 بروكسيات", "روبوت كوكيز أساسي", "دعم عربي"],
  },
  pro: {
    name: "المحترفين", en: "Pro", limit: 100,
    desc: "للمسوقين ومديري الحسابات المحترفين",
    features: ["100 ملف متصفح", "بصمات متقدمة Canvas/WebGL", "50 بروكسي", "روبوت كوكيز متقدم", "مزامنة سحابية", "أولوية الدعم"],
  },
  team: {
    name: "الفرق", en: "Team", limit: 500,
    desc: "للفرق والوكالات الكبيرة",
    features: ["500 ملف متصفح", "كل مميزات المحترفين", "بروكسيات غير محدودة", "إدارة فريق 10 أعضاء", "API كامل", "مدير حساب خاص"],
  },
};

export const TIMEZONES = ["Asia/Riyadh", "Asia/Dubai", "Africa/Cairo", "Asia/Jerusalem", "Europe/London", "America/New_York", "Asia/Karachi", "Asia/Amman"];
export const RESOLUTIONS = ["1920x1080", "1366x768", "1536x864", "1440x900", "2560x1440", "1280x720", "1680x1050", "3840x2160"];
export const GPUS = ["NVIDIA GeForce RTX 4060", "NVIDIA GeForce GTX 1660 Ti", "AMD Radeon RX 6600", "Intel Iris Xe Graphics", "Apple M1 Pro", "Apple M2", "NVIDIA GeForce RTX 3060", "AMD Radeon RX 580"];
export const LANGUAGES = ["ar-SA", "ar-EG", "ar-AE", "en-US", "en-GB", "fr-FR"];

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export function hashPw(pw: string) { return btoa(unescape(encodeURIComponent("ea::" + pw + "::2026"))); }

export function generateFingerprint(os: OSId): Fingerprint {
  return {
    cpu: pick([4, 6, 8, 12, 16]),
    ram: pick([8, 16, 32]),
    gpu: pick(GPUS),
    language: pick(LANGUAGES),
    canvasSeed: Math.random().toString(16).slice(2, 10),
    audioSeed: Math.random().toString(16).slice(2, 10),
    screenDepth: pick([24, 32]),
    platform: os === "windows" ? "Win32" : os === "macos" ? "MacIntel" : "Linux x86_64",
    battery: rand(55, 100),
    touchPoints: pick([0, 0, 5, 10]),
  };
}

export function generateUA(os: OSId): string {
  const chromeVer = `${rand(120, 131)}.0.${rand(6000, 7000)}.${rand(10, 180)}`;
  if (os === "windows") return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36`;
  if (os === "macos") return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36`;
  return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36`;
}

export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function save(key: string, val: unknown) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

export const KEYS = { users: "ea_users_v2", session: "ea_session_v2", profiles: "ea_profiles_v2", proxies: "ea_proxies_v2" };

export function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
  if (h > 0) return `${h}س ${m}د ${s}ث`;
  if (m > 0) return `${m}د ${s}ث`;
  return `${s}ث`;
}
export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `قبل ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `قبل ${hrs} ساعة`;
  return new Date(iso).toLocaleDateString("ar-EG");
}
export function downloadFile(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
export function checksum(str: string) {
  let h = 0; for (let i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; }
  return Math.abs(h).toString(16).padStart(8, "0") + "-" + Math.random().toString(16).slice(2, 10);
}

// Real files that physically exist in public/downloads/ - served as static files
export const DOWNLOAD_FILES = [
  { id: "windows", os: "Windows", sub: "64-bit • Windows 10/11", file: "EsmatAbuAram-Windows-64bit-v2026.1.4.zip", url: "/downloads/EsmatAbuAram-Windows-64bit-v2026.1.4.zip", size: "4.7 KB", sha256: "930edc2c487ab670dfa5c894e75472d2b61c669a2dd48edb8e55d07939c564b1", inside: ["EsmatAbuAram-Windows-Installer.bat", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"] },
  { id: "mac-intel", os: "macOS Intel", sub: "Intel Mac • macOS 12+", file: "EsmatAbuAram-macOS-Intel-v2026.1.4.zip", url: "/downloads/EsmatAbuAram-macOS-Intel-v2026.1.4.zip", size: "4.7 KB", sha256: "5ef3f3b2f70e392560c518b40546757804defd88878ead3abd9e2a8e2e82e9de", inside: ["EsmatAbuAram-macOS-Installer.sh", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"] },
  { id: "mac-arm", os: "macOS Apple Silicon", sub: "M1 / M2 / M3 / M4", file: "EsmatAbuAram-macOS-ARM-v2026.1.4.zip", url: "/downloads/EsmatAbuAram-macOS-ARM-v2026.1.4.zip", size: "4.7 KB", sha256: "5ef3f3b2f70e392560c518b40546757804defd88878ead3abd9e2a8e2e82e9de", inside: ["EsmatAbuAram-macOS-Installer.sh", "EsmatAbuAram-Config-v2026.1.4.json", "EsmatAbuAram-README-v2026.1.4.txt", "EsmatAbuAram-Launcher.html"] },
] as const;

export const SINGLE_FILES = [
  { file: "EsmatAbuAram-Windows-Installer.bat", url: "/downloads/EsmatAbuAram-Windows-Installer.bat", size: "1.8 KB", desc: "مثبت ويندوز المستقل" },
  { file: "EsmatAbuAram-macOS-Installer.sh", url: "/downloads/EsmatAbuAram-macOS-Installer.sh", size: "2.0 KB", desc: "مثبت ماك المستقل" },
  { file: "EsmatAbuAram-Config-v2026.1.4.json", url: "/downloads/EsmatAbuAram-Config-v2026.1.4.json", size: "1.5 KB", desc: "ملف الإعدادات والبصمة" },
  { file: "EsmatAbuAram-Launcher.html", url: "/downloads/EsmatAbuAram-Launcher.html", size: "2.5 KB", desc: "مشغل يعمل بدون إنترنت" },
  { file: "EsmatAbuAram-README-v2026.1.4.txt", url: "/downloads/EsmatAbuAram-README-v2026.1.4.txt", size: "3.6 KB", desc: "دليل التثبيت الكامل" },
  { file: "EsmatAbuAram-Website-README.txt", url: "/downloads/EsmatAbuAram-Website-README.txt", size: "4.8 KB", desc: "دليل العمل في Visual Studio Code" },
  { file: "Run-EsmatAbuAram.bat", url: "/downloads/Run-EsmatAbuAram.bat", size: "0.8 KB", desc: "تشغيل الموقع على ويندوز" },
  { file: "Run-EsmatAbuAram.sh", url: "/downloads/Run-EsmatAbuAram.sh", size: "0.9 KB", desc: "تشغيل الموقع على ماك" },
  { file: "checksums.txt", url: "/downloads/checksums.txt", size: "1.0 KB", desc: "بصمات SHA-256 للتحقق" },
] as const;

// Full website source code for Visual Studio Code - real ZIP in public/downloads/
export const SOURCE_DOWNLOAD = {
  file: "EsmatAbuAram-Website-Source-v2026.1.4.zip",
  url: "/downloads/EsmatAbuAram-Website-Source-v2026.1.4.zip",
  size: "127 KB",
  sha256: "a17d099cd959487ff308632c1670b4b4d3d457ff4d276b698bc5ab72ee5f6286",
  inside: ["src/ (كود الموقع كاملاً)", "public/downloads/ (ملفات التحميل)", "package.json + package-lock.json", "README-VISUAL-STUDIO.txt (دليل عربي)", "Run-EsmatAbuAram.bat / .sh (تشغيل سريع)"],
} as const;
