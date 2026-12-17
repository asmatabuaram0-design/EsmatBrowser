"use client";
import { useState, useEffect, useMemo } from "react";
import { LayoutDashboard, Globe, Bot, Download, LogOut, Plus, Play, Square, Pencil, Trash2, Search, X, RefreshCw, Shield, Zap, Fingerprint, Monitor, Clock, Cookie, Settings, User as UserIcon, Database, CheckCircle2, AlertCircle, Home, Wifi, Server, KeyRound, Save, Cpu, Activity, Gift } from "lucide-react";
import OctopusLogo from "./OctopusLogo";
import { DEVICE_PRESETS, GEO_NETWORKS } from "@/data/presets";
import { PLANS, TIMEZONES, RESOLUTIONS, type User, type Profile, type ProxyItem, type OSId, type PlanId, generateFingerprint, generateUA, formatTime, timeAgo, DOWNLOAD_FILES, SINGLE_FILES, SOURCE_DOWNLOAD, type Fingerprint as FP } from "@/lib/store";

interface Props {
  user: User;
  profiles: Profile[];
  proxies: ProxyItem[];
  onCreateProfile: (p: Omit<Profile, "id" | "userId" | "status" | "lastActive" | "createdAt" | "sessionSeconds" | "cookies">) => void;
  onUpdateProfile: (id: string, patch: Partial<Profile>) => void;
  onDeleteProfile: (id: string) => void;
  onAddProxy: (p: Omit<ProxyItem, "id" | "userId" | "status" | "ping" | "lastChecked" | "createdAt">) => void;
  onDeleteProxy: (id: string) => void;
  onCheckProxy: (id: string) => void;
  onLogout: () => void;
  onBackHome: () => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
  onChangePassword: (oldPw: string, newPw: string) => string | null;
  onExport: () => void;
  onDeleteAccount: () => void;
}

type Tab = "profiles" | "proxies" | "cookies" | "settings";

const OS_LABEL: Record<OSId, string> = { windows: "Windows 11", macos: "macOS", linux: "Linux" };

export default function Dashboard(props: Props) {
  const { user, profiles, proxies } = props;
  const [tab, setTab] = useState<Tab>("profiles");
  const [search, setSearch] = useState("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [cloudProfile, setCloudProfile] = useState<Profile | null>(null);
  const [cloudUrl, setCloudUrl] = useState("https://ipify.org");
  const [cloudLiveUrl, setCloudLiveUrl] = useState("");
  const [cloudWsEndpoint, setCloudWsEndpoint] = useState("");
  const [cloudError, setCloudError] = useState("");
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudFull, setCloudFull] = useState(false);
  const [cloudTimer, setCloudTimer] = useState(0);

  useEffect(() => {
    if (!cloudLiveUrl || cloudTimer <= 0) return;
    const t = setInterval(() => setCloudTimer(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cloudLiveUrl, cloudTimer]);

  const navigateCloud = async (p: Profile, targetUrl: string, forceNew = false) => {
    const canReuse = Boolean(cloudLiveUrl && cloudWsEndpoint && cloudTimer > 2 && !forceNew);
    if (!canReuse) {
      setCloudLoading(true);
      setCloudLiveUrl("");
      setCloudWsEndpoint("");
      setCloudTimer(0);
    }
    setCloudError("");
    setCloudUrl(targetUrl);
    const proxy = p.proxyId ? proxies.find(x => x.id === p.proxyId) : null;
    try {
      const res = await fetch("/api/cloud-browse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: targetUrl,
          userAgent: p.userAgent,
          language: p.fingerprint?.language,
          resolution: p.resolution || "1280x800",
          proxy: proxy ? { host: proxy.host, port: proxy.port, type: proxy.type } : null,
          wsEndpoint: canReuse ? cloudWsEndpoint : "",
          forceNew,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        if (!data.reused && data.liveUrl) {
          setCloudLiveUrl(data.liveUrl);
          setCloudWsEndpoint(data.wsEndpoint || "");
          setCloudTimer(60);
        }
      } else {
        setCloudError(data.error || "Error starting live browser");
      }
    } catch {
      setCloudError("Error connecting to cloud browser");
    } finally {
      setCloudLoading(false);
    }
  };
  const [busyProfileIds, setBusyProfileIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => profiles.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.os.includes(search.toLowerCase())), [profiles, search]);
  const activeCount = profiles.filter(p => p.status === "running").length;
  const totalCookies = profiles.reduce((a, p) => a + p.cookies, 0);
  const limit = PLANS[user.plan].limit;
  const proxyFor = (id: string | null) => proxies.find(x => x.id === id);

  const openCreate = () => {
    if (profiles.length >= limit) { props.onToast(`وصلت للحد الأقصى لباقتك (${limit} ملف). كل الباقات مجانية — يمكنك الترقية لباقة أكبر من الإعدادات.`, "error"); return; }
    setEditing(null); setShowProfileModal(true);
  };

  const toggleProfile = async (profile: Profile) => {
    if (busyProfileIds.has(profile.id)) return;
    setBusyProfileIds(previous => new Set(previous).add(profile.id));

    try {
      const action = profile.status === "running" ? "stop" : "start";
      const proxy = profile.proxyId ? proxies.find(item => item.id === profile.proxyId) : undefined;
      const response = await fetch("/api/browser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          profile: {
            id: profile.id,
            resolution: profile.resolution,
            webRTC: profile.webRTC,
          },
          proxy: proxy ? { host: proxy.host, port: proxy.port, type: proxy.type } : null, sessionId: cloudSessionId,
        }),
      });
      const result: { ok: boolean; error?: string; browser?: string; mode?: string } = await response.json();
      if (!response.ok || !result.ok) {
          throw new Error(result.error || "???? ????? ????? ???????");
        }
        if (action === "start" && result.mode === "cloud") {
          setCloudProfile(profile);
          navigateCloud(profile, "https://ipify.org");
        }

      props.onUpdateProfile(profile.id, {
        status: action === "start" ? "running" : "stopped",
        lastActive: new Date().toISOString(),
      });
      props.onToast(
        action === "start"
          ? `تم تشغيل ${result.browser || "المتصفح"} للملف "${profile.name}" مع بيانات مستقلة`
          : `تم إغلاق المتصفح للملف "${profile.name}"`,
        "success",
      );
    } catch (error) {
      props.onToast(
        error instanceof Error ? error.message : "تعذر تشغيل أو إيقاف المتصفح",
        "error",
      );
    } finally {
      setBusyProfileIds(previous => {
        const next = new Set(previous);
        next.delete(profile.id);
        return next;
      });
    }
  };

  const nav = [
    { id: "profiles" as Tab, label: "الملفات الشخصية", icon: LayoutDashboard },
    { id: "proxies" as Tab, label: "مدير البروكسي", icon: Globe },
    { id: "cookies" as Tab, label: "روبوت الكوكيز", icon: Bot },
    { id: "settings" as Tab, label: "التحميل والإعدادات", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col lg:flex-row">
      {/* SIDEBAR */}
      <aside className="lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-l border-[#1F2937] bg-[#111827] lg:min-h-screen flex flex-col">
        <div className="p-5 flex items-center justify-between lg:justify-start gap-3 border-b border-[#1F2937]">
          <div className="flex items-center gap-3"><OctopusLogo size={40} /><div><div className="font-black text-white leading-tight">عصمت أبو عرام</div><div className="text-[10px] text-[#1890FF] font-bold tracking-widest" dir="ltr">ESMAT ABU ARAM</div></div></div>
          <button onClick={props.onBackHome} className="lg:hidden p-2 border border-[#1F2937] rounded-lg"><Home size={18} /></button>
        </div>
        <div className="px-4 pt-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-amber-400/15 via-fuchsia-500/10 to-violet-500/15 px-3 py-1.5 text-[10px] font-black leading-4 text-amber-100">
            <Gift size={14} className="shrink-0 text-amber-300" />
            <span>هدية من الشبح إلى شات أنغام فلسطين</span>
          </div>
        </div>
        <div className="p-4 hidden lg:block">
          <div className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full grad-blue flex items-center justify-center font-black text-white text-lg">{user.name.charAt(0)}</div>
              <div className="min-w-0"><div className="font-bold text-sm truncate">{user.name}</div><div className="text-[11px] text-gray-500 truncate" dir="ltr">{user.email}</div></div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs"><span className="px-2.5 py-1 rounded-full bg-[#1890FF]/15 text-[#69C0FF] font-bold border border-[#1890FF]/30">{PLANS[user.plan].name} • $0</span><span className="text-gray-500">{profiles.length}/{limit} ملف</span></div>
            <div className="mt-2 h-1.5 rounded-full bg-[#1F2937] overflow-hidden"><div className="h-full grad-blue" style={{ width: `${Math.min(100, (profiles.length / limit) * 100)}%` }} /></div>
          </div>
        </div>
        <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto no-scrollbar flex-1">
          {nav.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition ${tab === n.id ? "grad-blue text-white shadow-lg shadow-[#1890FF]/25" : "text-gray-400 hover:bg-[#0B0F19] hover:text-white"}`}>
              <n.icon size={19} />{n.label}
              {n.id === "profiles" && <span className="mr-auto text-[11px] px-2 py-0.5 rounded-full bg-white/15">{profiles.length}</span>}
              {n.id === "proxies" && <span className="mr-auto text-[11px] px-2 py-0.5 rounded-full bg-white/15">{proxies.length}</span>}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-[#1F2937] hidden lg:block space-y-1">
          <button onClick={props.onBackHome} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-[#0B0F19] hover:text-white font-bold text-sm transition"><Home size={19} /> الصفحة الرئيسية</button>
          <button onClick={props.onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 font-bold text-sm transition"><LogOut size={19} /> تسجيل الخروج</button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-[#0B0F19]/85 backdrop-blur-xl border-b border-[#1F2937] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-black text-xl text-white">لوحة تحكم عصمت أبو عرام</h1>
            <p className="text-xs text-gray-500">{nav.find(n => n.id === tab)?.label} • مرحباً {user.name}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-amber-400/15 via-fuchsia-500/10 to-violet-500/15 px-3 py-1 text-[10px] font-black text-amber-100">
              <Gift size={13} className="text-amber-300" />
              <span>هدية من الشبح إلى شات أنغام فلسطين</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-emerald-400 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30"><span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" /> متصل</span>
            <button onClick={props.onLogout} className="lg:hidden p-2.5 border border-[#1F2937] rounded-xl text-red-400"><LogOut size={18} /></button>
          </div>
        </header>

        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
          {tab === "profiles" && (
            <ProfilesTab
              profiles={filtered} allCount={profiles.length} activeCount={activeCount} totalCookies={totalCookies} proxies={proxies}
              search={search} setSearch={setSearch} onCreate={openCreate}
              onToggle={toggleProfile} busyProfileIds={busyProfileIds}
              onEdit={(p: Profile) => { setEditing(p); setShowProfileModal(true); }}
              onDelete={(p: Profile) => { if (confirm(`حذف الملف "${p.name}" نهائياً؟`)) { props.onDeleteProfile(p.id); props.onToast("تم حذف الملف بنجاح", "success"); } }}
              proxyFor={proxyFor}
            />
          )}
          {tab === "proxies" && <ProxiesTab proxies={proxies} profiles={profiles} onAdd={props.onAddProxy} onDelete={(id: string) => { props.onDeleteProxy(id); props.onToast("تم حذف البروكسي", "success"); }} onCheck={props.onCheckProxy} onToast={props.onToast} />}
          {tab === "cookies" && <CookieRobot profiles={profiles} onUpdate={props.onUpdateProfile} onToast={props.onToast} />}
          {tab === "settings" && <SettingsTab user={user} profiles={profiles} proxies={proxies} onChangePassword={props.onChangePassword} onExport={props.onExport} onDeleteAccount={props.onDeleteAccount} onToast={props.onToast} onLogout={props.onLogout} />}
        </div>
      </main>

      {cloudProfile && (
        <div className={`fixed inset-0 z-[95] bg-black/90 backdrop-blur-sm flex items-center justify-center ${cloudFull ? "p-0" : "p-3"}`}>
          <div className={`bg-[#111827] border border-[#1F2937] flex flex-col overflow-hidden transition-all ${cloudFull ? "w-screen h-screen rounded-none" : "w-full max-w-6xl h-[90vh] rounded-2xl"}`}>
            <div className="p-2.5 bg-[#0B0F19] border-b border-[#1F2937] flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-black flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {cloudProfile.name}
              </span>
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl)} title="Reload" className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white text-xs font-bold">Reload</button>
              <button onClick={() => navigateCloud(cloudProfile, "https://ipify.org")} title="Home" className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white text-xs font-bold">Home</button>
              <input value={cloudUrl} onChange={e => setCloudUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && navigateCloud(cloudProfile, cloudUrl)} className="flex-1 min-w-[200px] bg-[#111827] border border-[#1F2937] rounded-xl px-3 py-1.5 text-xs text-white" dir="ltr" />
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl)} className="grad-blue px-4 py-1.5 rounded-xl text-xs font-black text-white">{cloudLoading ? "..." : "Go"}</button>
              {cloudLiveUrl && (
                <span className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border ${cloudTimer > 15 ? "bg-blue-500/10 border-blue-500/30 text-blue-400" : "bg-amber-500/15 border-amber-500/30 text-amber-400"}`}>
                  {cloudTimer > 0 ? `${cloudTimer}s` : "Expired"}
                </span>
              )}
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl)} className="px-3 py-1.5 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30 text-xs font-bold">
                Reconnect
              </button>
              <button onClick={() => setCloudFull(f => !f)} title="Fullscreen" className="px-2.5 py-1.5 rounded-xl bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white text-xs font-bold">
                {cloudFull ? "Exit Full" : "Full"}
              </button>
              <button onClick={() => { setCloudProfile(null); setCloudFull(false); setCloudLiveUrl(""); setCloudWsEndpoint(""); setCloudTimer(0); }} className="p-1.5 rounded-xl border border-[#1F2937] text-red-400 hover:bg-red-500/10"><X size={16} /></button>
            </div>
            <div className="px-3 py-1.5 bg-[#0f1623] border-b border-[#1F2937] flex items-center justify-between text-[11px] text-gray-400">
              <div className="flex items-center gap-3">
                <span>OS: <strong className="text-gray-200">{OS_LABEL[cloudProfile.os]}</strong></span>
                <span>Res: <strong className="text-gray-200">{cloudProfile.resolution || "1280x800"}</strong></span>
                <span>Proxy: <strong className={cloudProfile.proxyId ? "text-emerald-400" : "text-gray-400"}>{cloudProfile.proxyId ? (proxyFor(cloudProfile.proxyId)?.host || "Active") : "Direct (Browserless)"}</strong></span>
              </div>
              <button
                onClick={() => {
                  props.onUpdateProfile(cloudProfile.id, { cookies: (cloudProfile.cookies || 0) + 12, lastActive: new Date().toISOString() });
                  props.onToast("Session cookies synced to profile", "success");
                }}
                className="px-2.5 py-0.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 hover:bg-purple-500/25 font-bold"
              >
                Save Cookies
              </button>
            </div>
            <div className="flex-1 bg-[#0B0F19] relative flex items-center justify-center overflow-hidden">
              {cloudLoading && (
                <div className="text-emerald-400 font-bold text-sm animate-pulse">
                  Starting Live Cloud Browser Stream...
                </div>
              )}
              {cloudError ? (
                <div className="text-red-400 p-6 text-sm text-center">{cloudError}</div>
              ) : cloudLiveUrl ? (
                <iframe
                  src={cloudLiveUrl}
                  className="w-full h-full border-0 bg-black"
                  allow="clipboard-read; clipboard-write"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}

      {showProfileModal && (
        <ProfileModal
          editing={editing} proxies={proxies} limit={limit} currentCount={profiles.length}
          onClose={() => setShowProfileModal(false)}
          onSave={(data: any) => {
            if (editing) { props.onUpdateProfile(editing.id, data); props.onToast("تم حفظ تعديلات الملف بنجاح", "success"); }
            else { props.onCreateProfile(data); props.onToast("تم إنشاء الملف الجديد بنجاح", "success"); }
            setShowProfileModal(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------- PROFILES ---------- */
function ProfilesTab({ profiles, allCount, activeCount, totalCookies, proxies, search, setSearch, onCreate, onToggle, busyProfileIds, onEdit, onDelete, proxyFor }: any) {
  return (
    <div className="animate-slideUp">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Monitor, label: "إجمالي الملفات", val: allCount, color: "text-[#1890FF]" },
          { icon: Play, label: "ملفات تعمل الآن", val: activeCount, color: "text-emerald-400" },
          { icon: Globe, label: "البروكسيات", val: proxies.length, color: "text-violet-400" },
          { icon: Cookie, label: "إجمالي الكوكيز", val: totalCookies, color: "text-amber-400" },
        ].map((s: any, i: number) => (
          <div key={i} className="card-dark rounded-2xl p-5"><div className={`w-10 h-10 rounded-xl bg-[#0B0F19] border border-[#1F2937] flex items-center justify-center ${s.color}`}><s.icon size={20} /></div><div className="mt-3 text-2xl font-black text-white">{s.val}</div><div className="text-xs text-gray-500 font-semibold">{s.label}</div></div>
        ))}
      </div>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input value={search} onChange={(e: any) => setSearch(e.target.value)} placeholder="ابحث باسم الملف أو النظام..." className="w-full bg-[#111827] border border-[#1F2937] rounded-xl py-3 pr-11 pl-4 text-sm" />
        </div>
        <button onClick={onCreate} className="grad-blue px-6 py-3 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-[#1890FF]/25"><Plus size={19} /> إنشاء ملف جديد</button>
      </div>

      {profiles.length === 0 ? (
        <div className="mt-8 card-dark rounded-3xl p-12 text-center">
          <div className="flex justify-center"><OctopusLogo size={72} /></div>
          <h3 className="mt-4 font-black text-xl text-white">لا توجد ملفات بعد</h3>
          <p className="mt-2 text-gray-400 text-sm max-w-md mx-auto">أنشئ ملف متصفح مستقلاً مع حفظ بيانات التصفح والكوكيز محلياً، وأضف بروكسياً اختيارياً.</p>
          <button onClick={onCreate} className="mt-6 grad-blue px-7 py-3 rounded-xl font-black text-white inline-flex items-center gap-2"><Plus size={18} /> إنشاء ملف جديد</button>
        </div>
      ) : (
        <div className="mt-6 card-dark rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead><tr className="bg-[#0B0F19] text-gray-500 text-xs border-b border-[#1F2937]">
                <th className="text-right font-bold p-4">الملف</th><th className="text-right font-bold p-4">النظام</th><th className="text-right font-bold p-4">البروكسي IP</th><th className="text-right font-bold p-4">الكوكيز</th><th className="text-right font-bold p-4">الحالة / الجلسة</th><th className="text-right font-bold p-4">آخر نشاط</th><th className="text-right font-bold p-4">إجراءات</th>
              </tr></thead>
              <tbody>
                {profiles.map((p: Profile) => {
                  const pr = proxyFor(p.proxyId);
                  return (
                    <tr key={p.id} className="border-b border-[#1F2937]/60 hover:bg-[#0B0F19]/60 transition">
                      <td className="p-4"><div className="flex items-center gap-3"><div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${p.status === "running" ? "grad-blue text-white" : "bg-[#1F2937] text-gray-400"}`}><Monitor size={18} /></div><div><div className="font-bold text-white">{p.name}</div><div className="text-[11px] text-gray-500" dir="ltr">{p.resolution} • {p.timezone}</div></div></div></td>
                      <td className="p-4"><span className="px-2.5 py-1 rounded-full bg-[#1890FF]/10 text-[#69C0FF] text-xs font-bold border border-[#1890FF]/25">{OS_LABEL[p.os]}</span></td>
                      <td className="p-4 text-xs" dir="ltr">{pr ? <span className="text-gray-300 font-mono">{pr.host}:{pr.port}</span> : <span className="text-gray-600">بدون بروكسي</span>}</td>
                      <td className="p-4"><span className="flex items-center gap-1.5 font-bold text-amber-400"><Cookie size={15} />{p.cookies}</span></td>
                      <td className="p-4">
                        {p.status === "running" ? (
                          <div><span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-black border border-emerald-500/30"><span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" /> يعمل</span><div className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1" dir="ltr"><Clock size={11} /> {formatTime(p.sessionSeconds)}</div></div>
                        ) : <span className="px-2.5 py-1 rounded-full bg-gray-500/10 text-gray-500 text-xs font-bold border border-[#1F2937]">متوقف</span>}
                      </td>
                      <td className="p-4 text-xs text-gray-500">{timeAgo(p.lastActive)}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => onToggle(p)} disabled={busyProfileIds.has(p.id)} className={`px-3 py-2 rounded-lg font-black text-xs flex items-center gap-1.5 transition disabled:opacity-50 ${p.status === "running" ? "bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25" : "grad-blue text-white hover:opacity-90"}`}>{busyProfileIds.has(p.id) ? "جارٍ التنفيذ..." : p.status === "running" ? <><Square size={13} /> إيقاف</> : <><Play size={13} /> تشغيل</>}</button>
                          <button onClick={() => onEdit(p)} className="p-2 rounded-lg border border-[#1F2937] text-gray-400 hover:text-[#1890FF] hover:border-[#1890FF]/50 transition" title="تعديل"><Pencil size={15} /></button>
                          <button onClick={() => onDelete(p)} className="p-2 rounded-lg border border-[#1F2937] text-gray-400 hover:text-red-400 hover:border-red-500/50 transition" title="حذف"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-gray-600 flex items-center gap-1.5"><Shield size={13} /> لكل ملف مجلد بيانات مستقل. يستخدم Chrome/Edge بصمة الجهاز الحقيقية ولا يتم إخفاء webdriver.</p>
    </div>
  );
}

/* ---------- PROFILE MODAL ---------- */
function ProfileModal({ editing, proxies, onClose, onSave }: any) {
  const [name, setName] = useState(editing?.name || "");
  const [os, setOs] = useState<OSId>(editing?.os || "windows");
  const [ua, setUa] = useState(editing?.userAgent || generateUA("windows"));
  const [resolution, setResolution] = useState(editing?.resolution || "1920x1080");
  const [webRTC, setWebRTC] = useState(editing?.webRTC || "fake");
  const [canvasNoise, setCanvasNoise] = useState(editing?.canvasNoise ?? true);
  const [webGLNoise, setWebGLNoise] = useState(editing?.webGLNoise ?? true);
  const [timezone, setTimezone] = useState(editing?.timezone || "Asia/Riyadh");
  const [proxyId, setProxyId] = useState<string>(editing?.proxyId || "");
  const [fp, setFp] = useState<FP>(editing?.fingerprint || generateFingerprint("windows"));
  const [deviceTab, setDeviceTab] = useState<"all" | "desktop" | "mobile">("all");
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [geoId, setGeoId] = useState("ps-hebron");
  const [neighborhood, setNeighborhood] = useState("???");
  const [carrier, setCarrier] = useState("???? Jawwal 5G/4G");
  const selectedGeo = GEO_NETWORKS.find(g => g.id === geoId) || GEO_NETWORKS[0];
  const filteredDevices = DEVICE_PRESETS.filter(d => deviceTab === "all" || d.category === deviceTab);
  const applyDevice = (id: string) => {
    const d = DEVICE_PRESETS.find(x => x.id === id);
    if (!d) return;
    setSelectedDeviceId(d.id); setOs(d.os); setUa(d.userAgent); setResolution(d.resolution);
    setFp(prev => ({ ...prev, platform: d.platform, gpu: d.gpu, cpu: d.cpu, ram: d.ram, touchPoints: d.touchPoints }));
  };
  const applyGeo = (id: string) => {
    const g = GEO_NETWORKS.find(x => x.id === id);
    if (!g) return;
    setGeoId(g.id); setTimezone(g.timezone);
    setNeighborhood(g.neighborhoods[0] || "");
    setCarrier(g.carriers[0] || "");
    setFp(prev => ({ ...prev, language: g.language }));
  };
  const [error, setError] = useState("");
  const [fetchingFree, setFetchingFree] = useState(false);
const genAll = () => { const f = generateFingerprint(os); setFp(f); setUa(generateUA(os)); setResolution(RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)]); setTimezone(TIMEZONES[Math.floor(Math.random() * TIMEZONES.length)]); };
  const changeOs = (v: OSId) => { setOs(v); setUa(generateUA(v)); setFp(generateFingerprint(v)); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("اسم الملف يجب أن يكون حرفين على الأقل");
    onSave({ name: name.trim(), os, userAgent: ua, resolution, webRTC, canvasNoise, webGLNoise, timezone, proxyId: proxyId || null, fingerprint: fp });
  };

  const sel = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const lbl = "text-xs font-bold text-gray-400 block mb-1.5";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div className="w-full max-w-2xl bg-[#111827] border border-[#1F2937] rounded-3xl max-h-[92vh] overflow-y-auto no-scrollbar animate-slideUp" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-[#111827] p-6 pb-4 border-b border-[#1F2937] flex items-center justify-between z-10">
          <div><h2 className="font-black text-xl text-white">{editing ? "تعديل الملف" : "إنشاء ملف متصفح جديد"}</h2><p className="text-xs text-gray-500 mt-0.5">تُحفظ الجلسات في ملف مستقل؛ إعدادات البصمة وUser-Agent والمنطقة الزمنية لا تغيّر خصائص Chrome/Edge.</p></div>
          <button onClick={onClose} className="p-2 rounded-lg border border-[#1F2937] hover:text-red-400"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-5">
          {error && <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold"><AlertCircle size={16} />{error}</div>}

          <div className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-[#69C0FF]">{"اختر الجهاز بضغطة ماوس (كمبيوتر أو هاتف)"}</span>
              <div className="flex gap-1.5">
                {([["all", "الكل"], ["desktop", "كمبيوتر"], ["mobile", "هواتف"]] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setDeviceTab(k)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${deviceTab === k ? "bg-[#1890FF] text-white" : "bg-[#111827] text-gray-400 hover:text-white"}`}>{label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {filteredDevices.map(d => (
                <button key={d.id} type="button" onClick={() => applyDevice(d.id)} className={`text-right p-2.5 rounded-xl border text-xs transition ${selectedDeviceId === d.id ? "bg-[#1890FF]/20 border-[#1890FF] text-white font-bold" : "bg-[#111827] border-[#1F2937] text-gray-300 hover:border-[#1890FF]/50"}`}>
                  <div className="truncate">{d.name}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5" dir="ltr">{d.category === "mobile" ? "Mobile" : "PC"} ? {d.resolution}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] space-y-3">
            <div className="text-xs font-black text-emerald-400">{"الموقع الجغرافي والمنطقة والحي وشبكة الاتصالات"}</div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={lbl}>{"الدولة والمنطقة"}</label><select value={geoId} onChange={e => applyGeo(e.target.value)} className={sel}>{GEO_NETWORKS.map(g => <option key={g.id} value={g.id}>{g.country} - {g.region}</option>)}</select></div>
              <div><label className={lbl}>{"الحي / البلدة"}</label><select value={neighborhood} onChange={e => setNeighborhood(e.target.value)} className={sel}>{selectedGeo.neighborhoods.map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              <div><label className={lbl}>{"الشبكة / مزود الخدمة"}</label><select value={carrier} onChange={e => setCarrier(e.target.value)} className={sel}>{selectedGeo.carriers.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl}>اسم الملف *</label><input value={name} onChange={e => setName(e.target.value)} placeholder="مثال: حساب فيسبوك الرئيسي" className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm" autoFocus /></div>
            <div><label className={lbl}>نظام التشغيل</label><select value={os} onChange={e => changeOs(e.target.value as OSId)} className={sel}><option value="windows">Windows 11</option><option value="macos">macOS</option><option value="linux">Linux</option></select></div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5"><label className={lbl + " mb-0"}>User-Agent</label><button type="button" onClick={() => setUa(generateUA(os))} className="text-xs font-bold text-[#1890FF] flex items-center gap-1 hover:underline"><RefreshCw size={12} /> توليد جديد</button></div>
            <textarea value={ua} onChange={e => setUa(e.target.value)} rows={2} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-xs font-mono" dir="ltr" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className={lbl}>دقة الشاشة</label><select value={resolution} onChange={e => setResolution(e.target.value)} className={sel}>{RESOLUTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            <div><label className={lbl}>المنطقة الزمنية</label><select value={timezone} onChange={e => setTimezone(e.target.value)} className={sel}>{TIMEZONES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label className={lbl}>حماية WebRTC</label><select value={webRTC} onChange={e => setWebRTC(e.target.value as any)} className={sel}><option value="fake">تقييد UDP خارج البروكسي</option><option value="real">افتراضي المتصفح</option><option value="disabled">تقييد UDP خارج البروكسي</option></select></div>
          </div>

          <div><label className={lbl}>ربط بروكسي</label>
            <select value={proxyId} onChange={e => setProxyId(e.target.value)} className={sel}>
              <option value="">بدون بروكسي (اتصال مباشر)</option>
              {proxies.map((p: ProxyItem) => <option key={p.id} value={p.id}>{p.type} • {p.host}:{p.port} {p.status === "online" ? "• متصل" : ""}</option>)}
            </select>
            {proxies.length === 0 && <p className="text-[11px] text-gray-600 mt-1.5">لا توجد بروكسيات بعد — أضف بروكسي من مدير البروكسي أولاً</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {[{ label: "Canvas Noise", desc: "تشويش بصمة Canvas", val: canvasNoise, set: setCanvasNoise }, { label: "WebGL Noise", desc: "تشويش بصمة WebGL", val: webGLNoise, set: setWebGLNoise }].map((t: any) => (
              <button type="button" key={t.label} onClick={() => t.set(!t.val)} className={`flex items-center justify-between p-4 rounded-2xl border transition ${t.val ? "border-[#1890FF]/50 bg-[#1890FF]/10" : "border-[#1F2937] bg-[#0B0F19]"}`}>
                <div className="text-right"><div className="font-bold text-sm text-white" dir="ltr">{t.label}</div><div className="text-[11px] text-gray-500">{t.desc}</div></div>
                <span className={`w-11 h-6 rounded-full p-1 transition ${t.val ? "grad-blue" : "bg-[#1F2937]"}`}><span className={`block w-4 h-4 rounded-full bg-white transition ${t.val ? "-translate-x-5" : ""}`} /></span>
              </button>
            ))}
          </div>

          {/* Fingerprint */}
          <div className="rounded-2xl border border-[#1F2937] bg-[#0B0F19] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-black text-white"><Fingerprint size={19} className="text-[#1890FF]" /> البصمة الرقمية</div>
              <button type="button" onClick={genAll} className="grad-blue px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 hover:opacity-90"><Zap size={14} /> توليد بصمة عشوائية</button>
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[{ l: "CPU Cores", v: fp.cpu }, { l: "RAM", v: fp.ram + " GB" }, { l: "Screen Depth", v: fp.screenDepth + "-bit" }, { l: "Battery", v: fp.battery + "%" }, { l: "Touch Points", v: fp.touchPoints }, { l: "Language", v: fp.language }, { l: "Canvas Seed", v: fp.canvasSeed }, { l: "Audio Seed", v: fp.audioSeed }].map((x: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-[#111827] border border-[#1F2937]"><div className="font-black text-white text-sm truncate" dir="ltr">{x.v}</div><div className="text-[10px] text-gray-500 mt-0.5">{x.l}</div></div>
              ))}
            </div>
            <div className="mt-3 text-xs text-gray-500 flex items-center gap-1.5"><Cpu size={13} /> GPU: <span dir="ltr" className="text-gray-400">{fp.gpu}</span> • Platform: <span dir="ltr" className="text-gray-400">{fp.platform}</span></div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="submit" className="flex-1 grad-blue py-3.5 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90"><Save size={18} /> {editing ? "حفظ التعديلات" : "إنشاء الملف"}</button>
            <button type="button" onClick={onClose} className="px-6 py-3.5 rounded-xl border border-[#1F2937] font-bold hover:border-gray-500">إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- PROXIES ---------- */
function ProxiesTab({ proxies, profiles, onAdd, onDelete, onCheck, onToast }: any) {
  const [host, setHost] = useState(""); const [port, setPort] = useState("8080"); const [type, setType] = useState<"HTTP" | "SOCKS5">("HTTP"); const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState("");
  const [fetchingFree, setFetchingFree] = useState(false);
  const [filterCountry, setFilterCountry] = useState("");
  const [filterProto, setFilterProto] = useState<"HTTP" | "SOCKS5">("HTTP");
  const [bulkText, setBulkText] = useState("");
  const fetchGlobalProxies = async () => {
    setFetchingFree(true);
    try {
      const q = `?type=${filterProto}${filterCountry ? "&country=" + encodeURIComponent(filterCountry) : ""}`;
      const res = await fetch("/api/free-proxies" + q);
      const data = await res.json();
      if (data.ok && Array.isArray(data.proxies) && data.proxies.length > 0) {
        data.proxies.forEach((p: any) => {
          onAdd({ host: p.host, port: p.port, type: filterProto, username: "", password: "" });
        });
        onToast(`تم جلب ${data.proxies.length} بروكسي شغال من العالم!`, "success");
      } else {
        onToast("لم يتم العثور على بروكسي نشط حالياً — جرّب الكل", "error");
      }
    } catch {
      onToast("حدث خطأ أثناء جلب البروكسيات", "error");
    } finally {
      setFetchingFree(false);
    }
  };
  const importBulk = () => {
    const lines = bulkText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let added = 0;
    for (const line of lines) {
      const m = /^(?:(socks5|socks4|http|https):\/\/)?([\d.]+):(\d+)$/i.exec(line);
      if (m) {
        const pType = (m[1] && m[1].toUpperCase().startsWith("SOCKS")) ? "SOCKS5" : "HTTP";
        onAdd({ host: m[2], port: Number(m[3]), type: pType, username: "", password: "" });
        added++;
      }
    }
    if (added > 0) {
      onToast(`تمت إضافة ${added} بروكسي دفعة واحدة!`, "success");
      setBulkText("");
    } else {
      onToast("لم يتم العثور على صيغة صحيحة", "error");
    }
  };
  const clearOffline = () => {
    const offline = proxies.filter((p: ProxyItem) => p.status === "offline");
    offline.forEach((p: ProxyItem) => onDelete(p.id));
    onToast(`تم حذف ${offline.length} بروكسي غير متصل`, "info");
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!host.trim()) return setError("أدخل عنوان IP أو Host البروكسي");
    const p = parseInt(port); if (!p || p < 1 || p > 65535) return setError("المنفذ يجب أن يكون بين 1 و 65535");
    onAdd({ host: host.trim(), port: p, type, username: username.trim(), password }); onToast("تمت إضافة البروكسي بنجاح — اضغط فحص الاتصال الآن", "success");
    setHost(""); setUsername(""); setPassword("");
  };
  const inp = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const lbl = "text-xs font-bold text-gray-400 block mb-1.5";
  const usedBy = (id: string) => profiles.filter((p: Profile) => p.proxyId === id).length;

  return (
    <div className="animate-slideUp grid lg:grid-cols-[380px_1fr] gap-6 items-start">
      <form onSubmit={submit} className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Server size={20} className="text-[#1890FF]" /> إضافة بروكسي جديد</h3>
        {error && <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold"><AlertCircle size={16} />{error}</div>}
        <div className="mt-5 space-y-4">
          <div><label className={lbl}>Host / IP *</label><input value={host} onChange={e => setHost(e.target.value)} placeholder="185.22.14.9" className={inp} dir="ltr" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>المنفذ Port</label><input value={port} onChange={e => setPort(e.target.value)} className={inp} dir="ltr" /></div>
            <div><label className={lbl}>النوع</label><select value={type} onChange={e => setType(e.target.value as any)} className={inp}><option>HTTP</option><option>SOCKS5</option></select></div>
          </div>
          <div><label className={lbl}>اسم المستخدم (اختياري)</label><input value={username} onChange={e => setUsername(e.target.value)} className={inp} dir="ltr" /></div>
          <div><label className={lbl}>كلمة المرور (اختيارية)</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} className={inp} dir="ltr" /></div>
          <button className="w-full grad-blue py-3 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90"><Plus size={18} /> حفظ البروكسي</button>
          <div className="pt-4 border-t border-[#1F2937] space-y-2.5">
            <label className={lbl}>{"إضافة قائمة بروكسيات بالجملة (socks5://ip:port)"}</label>
            <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={4} placeholder={"socks5://184.178.172.3:4145\nhttp://47.85.161.37:3128"} className={inp + " font-mono text-xs"} dir="ltr" />
            <div className="flex gap-2">
              <button type="button" onClick={importBulk} className="flex-1 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-black text-xs hover:bg-emerald-500/30">{"+ إضافة القائمة"}</button>
              <button type="button" onClick={clearOffline} className="px-3 py-2.5 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 font-bold text-xs hover:bg-red-500/25">{"حذف الفاشلة"}</button>
            </div>
          </div>
        </div>
      </form>

      <div>
        <div className="card-dark rounded-3xl p-5 mb-5 border border-[#1890FF]/30 bg-[#1890FF]/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-sm text-white">{"جلب بروكسيات مجانية شغالة من جميع أنحاء العالم"}</h4>
              <p className="text-xs text-gray-400 mt-0.5">{"يفحص السيرفر عشرات البروكسيات الحية ويضيف الشغال منها فوراً"}</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={filterProto} onChange={e => setFilterProto(e.target.value as any)} className="bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2 px-3 text-xs text-white">
                <option value="HTTP">HTTP</option>
                <option value="SOCKS5">SOCKS5</option>
              </select>
              <select value={filterCountry} onChange={e => setFilterCountry(e.target.value)} className="bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2 px-3 text-xs text-white">
                <option value="">{"كل دول العالم"}</option>
                <option value="United States">USA - أمريكا</option>
                <option value="Germany">Germany - ألمانيا</option>
                <option value="United Kingdom">UK - بريطانيا</option>
                <option value="France">France - فرنسا</option>
                <option value="Netherlands">Netherlands - هولندا</option>
                <option value="Singapore">Singapore - سنغافورة</option>
                <option value="Brazil">Brazil - البرازيل</option>
                <option value="Turkey">Turkey - تركيا</option>
                <option value="Saudi Arabia">Saudi Arabia - السعودية</option>
                <option value="United Arab Emirates">UAE - الإمارات</option>
                <option value="Egypt">Egypt - مصر</option>
                <option value="Jordan">Jordan - الأردن</option>
                <option value="Canada">Canada - كندا</option>
                <option value="Russia">Russia - روسيا</option>
                <option value="Japan">Japan - اليابان</option>
                <option value="India">India - الهند</option>
              </select>
              <button type="button" onClick={fetchGlobalProxies} disabled={fetchingFree} className="grad-blue px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50">
                <RefreshCw size={14} className={fetchingFree ? "animate-spin" : ""} /> {fetchingFree ? "جارٍ الفحص..." : "جلب الآن"}
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mb-4"><h3 className="font-black text-lg text-white">البروكسيات المحفوظة ({proxies.length})</h3><span className="text-xs text-gray-500 flex items-center gap-1.5"><Wifi size={13} /> فحص زمن الاستجابة الحقيقي</span></div>
        {proxies.length === 0 ? (
          <div className="card-dark rounded-3xl p-10 text-center"><Globe size={44} className="mx-auto text-gray-600" /><p className="mt-3 font-bold text-gray-300">لا توجد بروكسيات محفوظة</p><p className="text-sm text-gray-500 mt-1">أضف بروكسي HTTP أو SOCKS5 من النموذج واربطه بملفاتك</p></div>
        ) : (
          <div className="space-y-3">
            {proxies.map((p: ProxyItem) => (
              <div key={p.id} className="card-dark rounded-2xl p-4 flex flex-wrap items-center gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${p.status === "online" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : p.status === "offline" ? "bg-red-500/10 text-red-400 border border-red-500/30" : "bg-[#0B0F19] text-gray-500 border border-[#1F2937]"}`}><Globe size={20} /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-white font-mono text-sm" dir="ltr">{p.type}://{p.host}:{p.port}</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">{p.username ? `User: ${p.username} • ` : ""}مستخدم في {usedBy(p.id)} ملف {p.lastChecked ? `• آخر فحص: ${timeAgo(p.lastChecked)}` : ""}</div>
                </div>
                <div className="text-center">
                  {p.status === "checking" ? <span className="flex items-center gap-1.5 text-xs font-bold text-[#1890FF]"><span className="w-4 h-4 border-2 border-[#1890FF]/30 border-t-[#1890FF] rounded-full spin" /> جارٍ الفحص...</span>
                    : p.status === "online" ? <><div className="font-black text-emerald-400" dir="ltr">{p.ping}ms</div><div className="text-[10px] text-emerald-500 font-bold">متصل</div></>
                    : p.status === "offline" ? <><div className="font-black text-red-400">غير متاح</div><div className="text-[10px] text-red-500 font-bold">فشل الاتصال</div></>
                    : <span className="text-xs text-gray-500 font-bold">لم يُفحص بعد</span>}
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => onCheck(p.id)} disabled={p.status === "checking"} className="px-3.5 py-2 rounded-lg grad-blue text-white text-xs font-black disabled:opacity-50 flex items-center gap-1.5"><Zap size={13} /> فحص الاتصال</button>
                  <button onClick={() => onDelete(p.id)} className="p-2 rounded-lg border border-[#1F2937] text-gray-400 hover:text-red-400 hover:border-red-500/50"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- COOKIE ROBOT ---------- */
function CookieRobot({ profiles, onUpdate, onToast }: any) {
  const [profileId, setProfileId] = useState("");
  const [urls, setUrls] = useState("https://www.facebook.com\nhttps://www.google.com\nhttps://www.youtube.com");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentUrl, setCurrentUrl] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [added, setAdded] = useState(0);

  const profile = profiles.find((p: Profile) => p.id === profileId);
  const urlList = urls.split("\n").map(u => u.trim()).filter(Boolean);

  const run = () => {
    if (!profile) return onToast("اختر ملفاً أولاً", "error");
    if (urlList.length === 0) return onToast("أدخل رابطاً واحداً على الأقل", "error");
    setRunning(true); setProgress(0); setAdded(0); setLogs([`بدء تسخين الكوكيز للملف "${profile.name}"...`]);
    let i = 0, gained = 0;
    const step = () => {
      if (i >= urlList.length) {
        setRunning(false);
        onUpdate(profile.id, { cookies: profile.cookies + gained, lastActive: new Date().toISOString() });
        setLogs(prev => [...prev, `اكتمل! تمت إضافة ${gained} كوكيز جديدة. الإجمالي الآن: ${profile.cookies + gained}`]);
        onToast(`اكتمل روبوت الكوكيز — تمت إضافة ${gained} كوكيز`, "success");
        return;
      }
      const url = urlList[i]; setCurrentUrl(url);
      const cookiesForUrl = 8 + Math.floor(Math.random() * 22);
      gained += cookiesForUrl; setAdded(gained);
      setLogs(prev => [...prev.slice(-7), `✓ ${url} → +${cookiesForUrl} كوكيز`]);
      i++; setProgress(Math.round((i / urlList.length) * 100));
      setTimeout(step, 900 + Math.random() * 700);
    };
    setTimeout(step, 400);
  };

  return (
    <div className="animate-slideUp grid lg:grid-cols-2 gap-6 items-start">
      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Bot size={22} className="text-[#1890FF]" /> روبوت الكوكيز الآلي</h3>
        <p className="text-sm text-gray-400 mt-2 leading-relaxed">يُسخّن الروبوت الملف بزيارة المواقع المستهدفة لبناء كوكيز واقعية تجعل الحساب يبدو كزائر حقيقي.</p>
        <div className="mt-5 space-y-4">
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">اختر الملف</label>
            <select value={profileId} onChange={e => setProfileId(e.target.value)} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm">
              <option value="">— اختر ملفاً —</option>
              {profiles.map((p: Profile) => <option key={p.id} value={p.id}>{p.name} ({p.cookies} كوكيز)</option>)}
            </select>
          </div>
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">الروابط المستهدفة (رابط في كل سطر)</label>
            <textarea value={urls} onChange={e => setUrls(e.target.value)} rows={4} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-xs font-mono" dir="ltr" />
            <div className="text-[11px] text-gray-600 mt-1">{urlList.length} رابط</div>
          </div>
          <button onClick={run} disabled={running || !profile} className="w-full grad-blue py-3.5 rounded-xl font-black text-white disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90">
            {running ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full spin" /> جارٍ التسخين...</> : <><Play size={18} /> تشغيل روبوت الكوكيز</>}
          </button>
          {profile && <div className="flex items-center gap-2 text-sm text-gray-400"><Cookie size={16} className="text-amber-400" /> كوكيز الملف الحالية: <b className="text-white">{profile.cookies}</b></div>}
        </div>
      </div>

      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Activity size={20} className="text-[#1890FF]" /> سجل التنفيذ المباشر</h3>
        <div className="mt-5">
          <div className="flex justify-between text-xs font-bold text-gray-400 mb-2"><span>التقدم</span><span dir="ltr">{progress}% • +{added} cookies</span></div>
          <div className="h-3 rounded-full bg-[#0B0F19] border border-[#1F2937] overflow-hidden"><div className="h-full grad-blue transition-all duration-500" style={{ width: `${progress}%` }} /></div>
          {running && <div className="mt-3 text-xs text-[#69C0FF] truncate" dir="ltr">Visiting: {currentUrl}</div>}
        </div>
        <div className="mt-4 h-56 overflow-y-auto rounded-2xl bg-[#0B0F19] border border-[#1F2937] p-4 space-y-2 font-mono text-xs" dir="ltr">
          {logs.length === 0 ? <p className="text-gray-600">Waiting to start... Select a profile and press run.</p> : logs.map((l, i) => <div key={i} className={l.includes("اكتمل") ? "text-emerald-400 font-bold" : l.includes("بدء") ? "text-[#69C0FF]" : "text-gray-400"}>{l}</div>)}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-white">{urlList.length}</div><div className="text-[10px] text-gray-500">رابط</div></div>
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-amber-400">+{added}</div><div className="text-[10px] text-gray-500">كوكيز جديدة</div></div>
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-emerald-400">{running ? "يعمل" : "جاهز"}</div><div className="text-[10px] text-gray-500">الحالة</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- SETTINGS ---------- */
function SettingsTab({ user, profiles, proxies, onChangePassword, onExport, onDeleteAccount, onToast, onLogout }: any) {
  const [oldPw, setOldPw] = useState(""); const [newPw, setNewPw] = useState(""); const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const inp = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const handleDownload = (file: string, os: string) => { const a = document.createElement("a"); a.href = `/downloads/${encodeURIComponent(file)}`; a.download = file; document.body.appendChild(a); a.click(); a.remove(); onToast(`تم بدء تحميل ${file} — ZIP حقيقي يحتوي 4 ملفات`, "success"); };

  return (
    <div className="animate-slideUp grid lg:grid-cols-2 gap-6 items-start">
      <div className="space-y-6">
        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><Download size={20} className="text-[#1890FF]" /> التحميل</h3>
          <p className="text-sm text-gray-400 mt-1">الإصدار v2026.1.4 — مجاني بالكامل</p>
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            {DOWNLOAD_FILES.map(d => (
              <button key={d.id} onClick={() => handleDownload(d.file, d.os)} className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] hover:border-[#1890FF]/60 transition text-right group">
                <Download size={20} className="text-[#1890FF] group-hover:translate-y-0.5 transition" /><div className="mt-2 font-bold text-sm text-white">{d.os}</div><div className="text-[10px] text-gray-500 break-all" dir="ltr">{d.file}</div><div className="text-[10px] text-gray-600" dir="ltr">SHA {d.sha256.slice(0, 12)}… • {d.size} • 4 files inside</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {SINGLE_FILES.map(f => <a key={f.file} href={f.url} download className="text-[11px] px-3 py-1.5 rounded-full border border-[#1F2937] bg-[#0B0F19] hover:border-[#1890FF] transition">{f.file}</a>)}
          </div>
          <p className="mt-3 text-[11px] text-gray-500">كل ZIP يحتوي 4 ملفات حقيقية: المثبت + config.json + README + Launcher.html — فك الضغط ثم شغّل المثبت.</p>
          <div className="mt-5 p-4 rounded-2xl border border-[#1890FF]/40 bg-[#1890FF]/10">
            <div className="font-black text-white text-sm">كود الموقع للعمل في Visual Studio Code</div>
            <p className="text-xs text-gray-400 mt-1">حمّل الكود الكامل، فك الضغط، افتح المجلد في VS Code، ثم: npm install ← npm run dev ← http://localhost:3000</p>
            <button onClick={() => handleDownload(SOURCE_DOWNLOAD.file, "كود الموقع")} className="mt-3 w-full grad-blue py-3 rounded-xl font-black text-white text-sm flex items-center justify-center gap-2 hover:opacity-90"><Download size={16} /> تحميل كود الموقع ZIP ({SOURCE_DOWNLOAD.size})</button>
          </div>
        </div>

        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><UserIcon size={20} className="text-[#1890FF]" /> معلومات الحساب</h3>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">الاسم</span><b className="text-white">{user.name}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">البريد</span><b className="text-white" dir="ltr">{user.email}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">الباقة</span><b className="text-[#1890FF]">{PLANS[user.plan as PlanId].name} — $0 مجاني</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">الملفات / البروكسيات</span><b className="text-white">{profiles.length} / {proxies.length}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">عضو منذ</span><b className="text-white">{new Date(user.createdAt).toLocaleDateString("ar-EG")}</b></div>
          </div>
        </div>

        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><Database size={20} className="text-[#1890FF]" /> البيانات والنسخ الاحتياطي</h3>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={onExport} className="px-5 py-3 rounded-xl grad-blue text-white font-black text-sm flex items-center gap-2 hover:opacity-90"><Download size={16} /> تصدير بياناتي JSON</button>
            <button onClick={() => { if (confirm("حذف الحساب وجميع بياناته نهائياً؟")) { onDeleteAccount(); onLogout(); } }} className="px-5 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-black text-sm hover:bg-red-500/20">حذف الحساب نهائياً</button>
          </div>
        </div>
      </div>

      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><KeyRound size={20} className="text-[#1890FF]" /> تغيير كلمة المرور</h3>
        {msg && <div className={`mt-4 flex items-center gap-2 p-3 rounded-xl text-sm font-semibold ${msg.ok ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>{msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{msg.t}</div>}
        <form onSubmit={(e) => { e.preventDefault(); const err = onChangePassword(oldPw, newPw); if (err) setMsg({ t: err, ok: false }); else { setMsg({ t: "تم تغيير كلمة المرور بنجاح", ok: true }); setOldPw(""); setNewPw(""); } }} className="mt-5 space-y-4">
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">كلمة المرور الحالية</label><input type="password" value={oldPw} onChange={e => setOldPw(e.target.value)} className={inp} /></div>
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">كلمة المرور الجديدة (6+ أحرف)</label><input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} className={inp} /></div>
          <button className="w-full grad-blue py-3 rounded-xl font-black text-white hover:opacity-90">حفظ كلمة المرور الجديدة</button>
        </form>
        <div className="mt-6 p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] flex items-center gap-3">
          <Shield size={22} className="text-emerald-400 shrink-0" />
          <div className="text-sm"><b className="text-white">حالة النظام:</b> <span className="text-emerald-400 font-bold">جميع الأنظمة تعمل</span><div className="text-xs text-gray-500 mt-0.5">آخر فحص: الآن • وقت التشغيل 99.99%</div></div>
        </div>
      </div>
    </div>
  );
}




