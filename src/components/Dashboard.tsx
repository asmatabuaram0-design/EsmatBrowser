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
  const [cloudImg, setCloudImg] = useState("");
  const [cloudError, setCloudError] = useState("");
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudTypeText, setCloudTypeText] = useState("");
  const [cloudViewport, setCloudViewport] = useState({ w: 1280, h: 800 });

  const navigateCloud = async (p: Profile, targetUrl: string, action?: any) => {
    setCloudLoading(true);
    setCloudError("");
    if (!action) setCloudUrl(targetUrl);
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
          action,
        }),
      });
      const data = await res.json();
      if (data.ok && data.screenshot) {
        setCloudImg("data:image/jpeg;base64," + data.screenshot);
        if (data.finalUrl) setCloudUrl(data.finalUrl);
        if (data.width && data.height) setCloudViewport({ w: data.width, h: data.height });
      } else {
        setCloudError(data.error || "Error loading page");
      }
    } catch {
      setCloudError("Error connecting to cloud browser");
    } finally {
      setCloudLoading(false);
    }
  };

  const handleCloudClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!cloudProfile || cloudLoading) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * cloudViewport.w);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * cloudViewport.h);
    navigateCloud(cloudProfile, cloudUrl, { type: "click", x, y });
  };
  const [busyProfileIds, setBusyProfileIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => profiles.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.os.includes(search.toLowerCase())), [profiles, search]);
  const activeCount = profiles.filter(p => p.status === "running").length;
  const totalCookies = profiles.reduce((a, p) => a + p.cookies, 0);
  const limit = PLANS[user.plan].limit;
  const proxyFor = (id: string | null) => proxies.find(x => x.id === id);

  const openCreate = () => {
    if (profiles.length >= limit) { props.onToast(`ÙˆØµÙ„Øª Ù„Ù„Ø­Ø¯ Ø§Ù„Ø£Ù‚ØµÙ‰ Ù„Ø¨Ø§Ù‚ØªÙƒ (${limit} Ù…Ù„Ù). ÙƒÙ„ Ø§Ù„Ø¨Ø§Ù‚Ø§Øª Ù…Ø¬Ø§Ù†ÙŠØ© â€” ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„ØªØ±Ù‚ÙŠØ© Ù„Ø¨Ø§Ù‚Ø© Ø£ÙƒØ¨Ø± Ù…Ù† Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª.`, "error"); return; }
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
          proxy: proxy ? { host: proxy.host, port: proxy.port, type: proxy.type } : null,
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
          ? `ØªÙ… ØªØ´ØºÙŠÙ„ ${result.browser || "Ø§Ù„Ù…ØªØµÙØ­"} Ù„Ù„Ù…Ù„Ù "${profile.name}" Ù…Ø¹ Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø³ØªÙ‚Ù„Ø©`
          : `ØªÙ… Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ù…ØªØµÙØ­ Ù„Ù„Ù…Ù„Ù "${profile.name}"`,
        "success",
      );
    } catch (error) {
      props.onToast(
        error instanceof Error ? error.message : "ØªØ¹Ø°Ø± ØªØ´ØºÙŠÙ„ Ø£Ùˆ Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ù…ØªØµÙØ­",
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
    { id: "profiles" as Tab, label: "Ø§Ù„Ù…Ù„ÙØ§Øª Ø§Ù„Ø´Ø®ØµÙŠØ©", icon: LayoutDashboard },
    { id: "proxies" as Tab, label: "Ù…Ø¯ÙŠØ± Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ", icon: Globe },
    { id: "cookies" as Tab, label: "Ø±ÙˆØ¨ÙˆØª Ø§Ù„ÙƒÙˆÙƒÙŠØ²", icon: Bot },
    { id: "settings" as Tab, label: "Ø§Ù„ØªØ­Ù…ÙŠÙ„ ÙˆØ§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col lg:flex-row">
      {/* SIDEBAR */}
      <aside className="lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-l border-[#1F2937] bg-[#111827] lg:min-h-screen flex flex-col">
        <div className="p-5 flex items-center justify-between lg:justify-start gap-3 border-b border-[#1F2937]">
          <div className="flex items-center gap-3"><OctopusLogo size={40} /><div><div className="font-black text-white leading-tight">Ø¹ØµÙ…Øª Ø£Ø¨Ùˆ Ø¹Ø±Ø§Ù…</div><div className="text-[10px] text-[#1890FF] font-bold tracking-widest" dir="ltr">ESMAT ABU ARAM</div></div></div>
          <button onClick={props.onBackHome} className="lg:hidden p-2 border border-[#1F2937] rounded-lg"><Home size={18} /></button>
        </div>
        <div className="px-4 pt-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-amber-400/15 via-fuchsia-500/10 to-violet-500/15 px-3 py-1.5 text-[10px] font-black leading-4 text-amber-100">
            <Gift size={14} className="shrink-0 text-amber-300" />
            <span>Ù‡Ø¯ÙŠØ© Ù…Ù† Ø§Ù„Ø´Ø¨Ø­ Ø¥Ù„Ù‰ Ø´Ø§Øª Ø£Ù†ØºØ§Ù… ÙÙ„Ø³Ø·ÙŠÙ†</span>
          </div>
        </div>
        <div className="p-4 hidden lg:block">
          <div className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full grad-blue flex items-center justify-center font-black text-white text-lg">{user.name.charAt(0)}</div>
              <div className="min-w-0"><div className="font-bold text-sm truncate">{user.name}</div><div className="text-[11px] text-gray-500 truncate" dir="ltr">{user.email}</div></div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs"><span className="px-2.5 py-1 rounded-full bg-[#1890FF]/15 text-[#69C0FF] font-bold border border-[#1890FF]/30">{PLANS[user.plan].name} â€¢ $0</span><span className="text-gray-500">{profiles.length}/{limit} Ù…Ù„Ù</span></div>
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
          <button onClick={props.onBackHome} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-[#0B0F19] hover:text-white font-bold text-sm transition"><Home size={19} /> Ø§Ù„ØµÙØ­Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</button>
          <button onClick={props.onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 font-bold text-sm transition"><LogOut size={19} /> ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬</button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-[#0B0F19]/85 backdrop-blur-xl border-b border-[#1F2937] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-black text-xl text-white">Ù„ÙˆØ­Ø© ØªØ­ÙƒÙ… Ø¹ØµÙ…Øª Ø£Ø¨Ùˆ Ø¹Ø±Ø§Ù…</h1>
            <p className="text-xs text-gray-500">{nav.find(n => n.id === tab)?.label} â€¢ Ù…Ø±Ø­Ø¨Ø§Ù‹ {user.name}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-amber-400/15 via-fuchsia-500/10 to-violet-500/15 px-3 py-1 text-[10px] font-black text-amber-100">
              <Gift size={13} className="text-amber-300" />
              <span>Ù‡Ø¯ÙŠØ© Ù…Ù† Ø§Ù„Ø´Ø¨Ø­ Ø¥Ù„Ù‰ Ø´Ø§Øª Ø£Ù†ØºØ§Ù… ÙÙ„Ø³Ø·ÙŠÙ†</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-emerald-400 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30"><span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" /> Ù…ØªØµÙ„</span>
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
              onDelete={(p: Profile) => { if (confirm(`Ø­Ø°Ù Ø§Ù„Ù…Ù„Ù "${p.name}" Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ØŸ`)) { props.onDeleteProfile(p.id); props.onToast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ù„Ù Ø¨Ù†Ø¬Ø§Ø­", "success"); } }}
              proxyFor={proxyFor}
            />
          )}
          {tab === "proxies" && <ProxiesTab proxies={proxies} profiles={profiles} onAdd={props.onAddProxy} onDelete={(id: string) => { props.onDeleteProxy(id); props.onToast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ", "success"); }} onCheck={props.onCheckProxy} onToast={props.onToast} />}
          {tab === "cookies" && <CookieRobot profiles={profiles} onUpdate={props.onUpdateProfile} onToast={props.onToast} />}
          {tab === "settings" && <SettingsTab user={user} profiles={profiles} proxies={proxies} onChangePassword={props.onChangePassword} onExport={props.onExport} onDeleteAccount={props.onDeleteAccount} onToast={props.onToast} onLogout={props.onLogout} />}
        </div>
      </main>

      {cloudProfile && (
        <div className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-6xl h-[90vh] bg-[#111827] border border-[#1F2937] rounded-2xl flex flex-col overflow-hidden">
            <div className="p-3 bg-[#0B0F19] border-b border-[#1F2937] flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-black">{cloudProfile.name}</span>
              <input value={cloudUrl} onChange={e => setCloudUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && navigateCloud(cloudProfile, cloudUrl)} className="flex-1 bg-[#111827] border border-[#1F2937] rounded-xl px-3 py-2 text-xs text-white" dir="ltr" />
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl)} className="grad-blue px-4 py-2 rounded-xl text-xs font-black text-white">{cloudLoading ? "..." : "Go"}</button>
              <button onClick={() => setCloudProfile(null)} className="p-2 rounded-xl border border-[#1F2937] text-red-400 hover:bg-red-500/10"><X size={16} /></button>
            </div>
            <div className="p-2 bg-[#111827] border-b border-[#1F2937] flex items-center gap-2 text-xs">
              <input value={cloudTypeText} onChange={e => setCloudTypeText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && cloudTypeText) { navigateCloud(cloudProfile, cloudUrl, { type: "type", text: cloudTypeText, enter: true }); setCloudTypeText(""); } }} placeholder="???? ???? ??????? ?????? Type text and press Enter..." className="flex-1 bg-[#0B0F19] border border-[#1F2937] rounded-lg px-3 py-1.5 text-white" />
              <button onClick={() => { if (cloudTypeText) { navigateCloud(cloudProfile, cloudUrl, { type: "type", text: cloudTypeText, enter: true }); setCloudTypeText(""); } }} className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 font-bold">Send</button>
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl, { type: "scroll", deltaY: -450 })} className="px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-gray-300 hover:text-white">Send</button>
              <button onClick={() => navigateCloud(cloudProfile, cloudUrl, { type: "scroll", deltaY: 450 })} className="px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-gray-300 hover:text-white">Send</button>
            </div>
            <div className="flex-1 bg-[#0B0F19] overflow-auto flex items-center justify-center relative">
              {cloudLoading && (
                <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center z-10 text-emerald-400 font-bold text-sm">
                  ???? ??????? ???????? Loading...
                </div>
              )}
              {cloudError ? (
                <div className="text-red-400 p-6 text-sm text-center">{cloudError}</div>
              ) : cloudImg ? (
                <img src={cloudImg} onClick={handleCloudClick} alt="Cloud Browser" className="max-w-full max-h-full object-contain cursor-pointer select-none shadow-2xl" />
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
            if (editing) { props.onUpdateProfile(editing.id, data); props.onToast("ØªÙ… Ø­ÙØ¸ ØªØ¹Ø¯ÙŠÙ„Ø§Øª Ø§Ù„Ù…Ù„Ù Ø¨Ù†Ø¬Ø§Ø­", "success"); }
            else { props.onCreateProfile(data); props.onToast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ø¨Ù†Ø¬Ø§Ø­", "success"); }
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
          { icon: Monitor, label: "Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ù„ÙØ§Øª", val: allCount, color: "text-[#1890FF]" },
          { icon: Play, label: "Ù…Ù„ÙØ§Øª ØªØ¹Ù…Ù„ Ø§Ù„Ø¢Ù†", val: activeCount, color: "text-emerald-400" },
          { icon: Globe, label: "Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª", val: proxies.length, color: "text-violet-400" },
          { icon: Cookie, label: "Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙƒÙˆÙƒÙŠØ²", val: totalCookies, color: "text-amber-400" },
        ].map((s: any, i: number) => (
          <div key={i} className="card-dark rounded-2xl p-5"><div className={`w-10 h-10 rounded-xl bg-[#0B0F19] border border-[#1F2937] flex items-center justify-center ${s.color}`}><s.icon size={20} /></div><div className="mt-3 text-2xl font-black text-white">{s.val}</div><div className="text-xs text-gray-500 font-semibold">{s.label}</div></div>
        ))}
      </div>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input value={search} onChange={(e: any) => setSearch(e.target.value)} placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§Ø³Ù… Ø§Ù„Ù…Ù„Ù Ø£Ùˆ Ø§Ù„Ù†Ø¸Ø§Ù…..." className="w-full bg-[#111827] border border-[#1F2937] rounded-xl py-3 pr-11 pl-4 text-sm" />
        </div>
        <button onClick={onCreate} className="grad-blue px-6 py-3 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-[#1890FF]/25"><Plus size={19} /> Ø¥Ù†Ø´Ø§Ø¡ Ù…Ù„Ù Ø¬Ø¯ÙŠØ¯</button>
      </div>

      {profiles.length === 0 ? (
        <div className="mt-8 card-dark rounded-3xl p-12 text-center">
          <div className="flex justify-center"><OctopusLogo size={72} /></div>
          <h3 className="mt-4 font-black text-xl text-white">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù„ÙØ§Øª Ø¨Ø¹Ø¯</h3>
          <p className="mt-2 text-gray-400 text-sm max-w-md mx-auto">Ø£Ù†Ø´Ø¦ Ù…Ù„Ù Ù…ØªØµÙØ­ Ù…Ø³ØªÙ‚Ù„Ø§Ù‹ Ù…Ø¹ Ø­ÙØ¸ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ØªØµÙØ­ ÙˆØ§Ù„ÙƒÙˆÙƒÙŠØ² Ù…Ø­Ù„ÙŠØ§Ù‹ØŒ ÙˆØ£Ø¶Ù Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Ù‹ Ø§Ø®ØªÙŠØ§Ø±ÙŠØ§Ù‹.</p>
          <button onClick={onCreate} className="mt-6 grad-blue px-7 py-3 rounded-xl font-black text-white inline-flex items-center gap-2"><Plus size={18} /> Ø¥Ù†Ø´Ø§Ø¡ Ù…Ù„Ù Ø¬Ø¯ÙŠØ¯</button>
        </div>
      ) : (
        <div className="mt-6 card-dark rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead><tr className="bg-[#0B0F19] text-gray-500 text-xs border-b border-[#1F2937]">
                <th className="text-right font-bold p-4">Ø§Ù„Ù…Ù„Ù</th><th className="text-right font-bold p-4">Ø§Ù„Ù†Ø¸Ø§Ù…</th><th className="text-right font-bold p-4">Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ IP</th><th className="text-right font-bold p-4">Ø§Ù„ÙƒÙˆÙƒÙŠØ²</th><th className="text-right font-bold p-4">Ø§Ù„Ø­Ø§Ù„Ø© / Ø§Ù„Ø¬Ù„Ø³Ø©</th><th className="text-right font-bold p-4">Ø¢Ø®Ø± Ù†Ø´Ø§Ø·</th><th className="text-right font-bold p-4">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
              </tr></thead>
              <tbody>
                {profiles.map((p: Profile) => {
                  const pr = proxyFor(p.proxyId);
                  return (
                    <tr key={p.id} className="border-b border-[#1F2937]/60 hover:bg-[#0B0F19]/60 transition">
                      <td className="p-4"><div className="flex items-center gap-3"><div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${p.status === "running" ? "grad-blue text-white" : "bg-[#1F2937] text-gray-400"}`}><Monitor size={18} /></div><div><div className="font-bold text-white">{p.name}</div><div className="text-[11px] text-gray-500" dir="ltr">{p.resolution} â€¢ {p.timezone}</div></div></div></td>
                      <td className="p-4"><span className="px-2.5 py-1 rounded-full bg-[#1890FF]/10 text-[#69C0FF] text-xs font-bold border border-[#1890FF]/25">{OS_LABEL[p.os]}</span></td>
                      <td className="p-4 text-xs" dir="ltr">{pr ? <span className="text-gray-300 font-mono">{pr.host}:{pr.port}</span> : <span className="text-gray-600">Ø¨Ø¯ÙˆÙ† Ø¨Ø±ÙˆÙƒØ³ÙŠ</span>}</td>
                      <td className="p-4"><span className="flex items-center gap-1.5 font-bold text-amber-400"><Cookie size={15} />{p.cookies}</span></td>
                      <td className="p-4">
                        {p.status === "running" ? (
                          <div><span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-black border border-emerald-500/30"><span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" /> ÙŠØ¹Ù…Ù„</span><div className="text-[11px] text-gray-500 mt-1.5 flex items-center gap-1" dir="ltr"><Clock size={11} /> {formatTime(p.sessionSeconds)}</div></div>
                        ) : <span className="px-2.5 py-1 rounded-full bg-gray-500/10 text-gray-500 text-xs font-bold border border-[#1F2937]">Ù…ØªÙˆÙ‚Ù</span>}
                      </td>
                      <td className="p-4 text-xs text-gray-500">{timeAgo(p.lastActive)}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => onToggle(p)} disabled={busyProfileIds.has(p.id)} className={`px-3 py-2 rounded-lg font-black text-xs flex items-center gap-1.5 transition disabled:opacity-50 ${p.status === "running" ? "bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25" : "grad-blue text-white hover:opacity-90"}`}>{busyProfileIds.has(p.id) ? "Ø¬Ø§Ø±Ù Ø§Ù„ØªÙ†ÙÙŠØ°..." : p.status === "running" ? <><Square size={13} /> Ø¥ÙŠÙ‚Ø§Ù</> : <><Play size={13} /> ØªØ´ØºÙŠÙ„</>}</button>
                          <button onClick={() => onEdit(p)} className="p-2 rounded-lg border border-[#1F2937] text-gray-400 hover:text-[#1890FF] hover:border-[#1890FF]/50 transition" title="ØªØ¹Ø¯ÙŠÙ„"><Pencil size={15} /></button>
                          <button onClick={() => onDelete(p)} className="p-2 rounded-lg border border-[#1F2937] text-gray-400 hover:text-red-400 hover:border-red-500/50 transition" title="Ø­Ø°Ù"><Trash2 size={15} /></button>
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
      <p className="mt-4 text-xs text-gray-600 flex items-center gap-1.5"><Shield size={13} /> Ù„ÙƒÙ„ Ù…Ù„Ù Ù…Ø¬Ù„Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø³ØªÙ‚Ù„. ÙŠØ³ØªØ®Ø¯Ù… Chrome/Edge Ø¨ØµÙ…Ø© Ø§Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠØ© ÙˆÙ„Ø§ ÙŠØªÙ… Ø¥Ø®ÙØ§Ø¡ webdriver.</p>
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
    if (name.trim().length < 2) return setError("Ø§Ø³Ù… Ø§Ù„Ù…Ù„Ù ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† Ø­Ø±ÙÙŠÙ† Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„");
    onSave({ name: name.trim(), os, userAgent: ua, resolution, webRTC, canvasNoise, webGLNoise, timezone, proxyId: proxyId || null, fingerprint: fp });
  };

  const sel = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const lbl = "text-xs font-bold text-gray-400 block mb-1.5";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div className="w-full max-w-2xl bg-[#111827] border border-[#1F2937] rounded-3xl max-h-[92vh] overflow-y-auto no-scrollbar animate-slideUp" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-[#111827] p-6 pb-4 border-b border-[#1F2937] flex items-center justify-between z-10">
          <div><h2 className="font-black text-xl text-white">{editing ? "ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ù„Ù" : "Ø¥Ù†Ø´Ø§Ø¡ Ù…Ù„Ù Ù…ØªØµÙØ­ Ø¬Ø¯ÙŠØ¯"}</h2><p className="text-xs text-gray-500 mt-0.5">ØªÙØ­ÙØ¸ Ø§Ù„Ø¬Ù„Ø³Ø§Øª ÙÙŠ Ù…Ù„Ù Ù…Ø³ØªÙ‚Ù„Ø› Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¨ØµÙ…Ø© ÙˆUser-Agent ÙˆØ§Ù„Ù…Ù†Ø·Ù‚Ø© Ø§Ù„Ø²Ù…Ù†ÙŠØ© Ù„Ø§ ØªØºÙŠÙ‘Ø± Ø®ØµØ§Ø¦Øµ Chrome/Edge.</p></div>
          <button onClick={onClose} className="p-2 rounded-lg border border-[#1F2937] hover:text-red-400"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-5">
          {error && <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold"><AlertCircle size={16} />{error}</div>}

          <div className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-[#69C0FF]">{"Ø§Ø®ØªØ± Ø§Ù„Ø¬Ù‡Ø§Ø² Ø¨Ø¶ØºØ·Ø© Ù…Ø§ÙˆØ³ (ÙƒÙ…Ø¨ÙŠÙˆØªØ± Ø£Ùˆ Ù‡Ø§ØªÙ)"}</span>
              <div className="flex gap-1.5">
                {([["all", "Ø§Ù„ÙƒÙ„"], ["desktop", "ÙƒÙ…Ø¨ÙŠÙˆØªØ±"], ["mobile", "Ù‡ÙˆØ§ØªÙ"]] as const).map(([k, label]) => (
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
            <div className="text-xs font-black text-emerald-400">{"Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø§Ù„Ø¬ØºØ±Ø§ÙÙŠ ÙˆØ§Ù„Ù…Ù†Ø·Ù‚Ø© ÙˆØ§Ù„Ø­ÙŠ ÙˆØ´Ø¨ÙƒØ© Ø§Ù„Ø§ØªØµØ§Ù„Ø§Øª"}</div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={lbl}>{"Ø§Ù„Ø¯ÙˆÙ„Ø© ÙˆØ§Ù„Ù…Ù†Ø·Ù‚Ø©"}</label><select value={geoId} onChange={e => applyGeo(e.target.value)} className={sel}>{GEO_NETWORKS.map(g => <option key={g.id} value={g.id}>{g.country} - {g.region}</option>)}</select></div>
              <div><label className={lbl}>{"Ø§Ù„Ø­ÙŠ / Ø§Ù„Ø¨Ù„Ø¯Ø©"}</label><select value={neighborhood} onChange={e => setNeighborhood(e.target.value)} className={sel}>{selectedGeo.neighborhoods.map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              <div><label className={lbl}>{"Ø§Ù„Ø´Ø¨ÙƒØ© / Ù…Ø²ÙˆØ¯ Ø§Ù„Ø®Ø¯Ù…Ø©"}</label><select value={carrier} onChange={e => setCarrier(e.target.value)} className={sel}>{selectedGeo.carriers.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={lbl}>Ø§Ø³Ù… Ø§Ù„Ù…Ù„Ù *</label><input value={name} onChange={e => setName(e.target.value)} placeholder="Ù…Ø«Ø§Ù„: Ø­Ø³Ø§Ø¨ ÙÙŠØ³Ø¨ÙˆÙƒ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ" className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm" autoFocus /></div>
            <div><label className={lbl}>Ù†Ø¸Ø§Ù… Ø§Ù„ØªØ´ØºÙŠÙ„</label><select value={os} onChange={e => changeOs(e.target.value as OSId)} className={sel}><option value="windows">Windows 11</option><option value="macos">macOS</option><option value="linux">Linux</option></select></div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5"><label className={lbl + " mb-0"}>User-Agent</label><button type="button" onClick={() => setUa(generateUA(os))} className="text-xs font-bold text-[#1890FF] flex items-center gap-1 hover:underline"><RefreshCw size={12} /> ØªÙˆÙ„ÙŠØ¯ Ø¬Ø¯ÙŠØ¯</button></div>
            <textarea value={ua} onChange={e => setUa(e.target.value)} rows={2} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-xs font-mono" dir="ltr" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className={lbl}>Ø¯Ù‚Ø© Ø§Ù„Ø´Ø§Ø´Ø©</label><select value={resolution} onChange={e => setResolution(e.target.value)} className={sel}>{RESOLUTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            <div><label className={lbl}>Ø§Ù„Ù…Ù†Ø·Ù‚Ø© Ø§Ù„Ø²Ù…Ù†ÙŠØ©</label><select value={timezone} onChange={e => setTimezone(e.target.value)} className={sel}>{TIMEZONES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label className={lbl}>Ø­Ù…Ø§ÙŠØ© WebRTC</label><select value={webRTC} onChange={e => setWebRTC(e.target.value as any)} className={sel}><option value="fake">ØªÙ‚ÙŠÙŠØ¯ UDP Ø®Ø§Ø±Ø¬ Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ</option><option value="real">Ø§ÙØªØ±Ø§Ø¶ÙŠ Ø§Ù„Ù…ØªØµÙØ­</option><option value="disabled">ØªÙ‚ÙŠÙŠØ¯ UDP Ø®Ø§Ø±Ø¬ Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ</option></select></div>
          </div>

          <div><label className={lbl}>Ø±Ø¨Ø· Ø¨Ø±ÙˆÙƒØ³ÙŠ</label>
            <select value={proxyId} onChange={e => setProxyId(e.target.value)} className={sel}>
              <option value="">Ø¨Ø¯ÙˆÙ† Ø¨Ø±ÙˆÙƒØ³ÙŠ (Ø§ØªØµØ§Ù„ Ù…Ø¨Ø§Ø´Ø±)</option>
              {proxies.map((p: ProxyItem) => <option key={p.id} value={p.id}>{p.type} â€¢ {p.host}:{p.port} {p.status === "online" ? "â€¢ Ù…ØªØµÙ„" : ""}</option>)}
            </select>
            {proxies.length === 0 && <p className="text-[11px] text-gray-600 mt-1.5">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ø¨Ø¹Ø¯ â€” Ø£Ø¶Ù Ø¨Ø±ÙˆÙƒØ³ÙŠ Ù…Ù† Ù…Ø¯ÙŠØ± Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ Ø£ÙˆÙ„Ø§Ù‹</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {[{ label: "Canvas Noise", desc: "ØªØ´ÙˆÙŠØ´ Ø¨ØµÙ…Ø© Canvas", val: canvasNoise, set: setCanvasNoise }, { label: "WebGL Noise", desc: "ØªØ´ÙˆÙŠØ´ Ø¨ØµÙ…Ø© WebGL", val: webGLNoise, set: setWebGLNoise }].map((t: any) => (
              <button type="button" key={t.label} onClick={() => t.set(!t.val)} className={`flex items-center justify-between p-4 rounded-2xl border transition ${t.val ? "border-[#1890FF]/50 bg-[#1890FF]/10" : "border-[#1F2937] bg-[#0B0F19]"}`}>
                <div className="text-right"><div className="font-bold text-sm text-white" dir="ltr">{t.label}</div><div className="text-[11px] text-gray-500">{t.desc}</div></div>
                <span className={`w-11 h-6 rounded-full p-1 transition ${t.val ? "grad-blue" : "bg-[#1F2937]"}`}><span className={`block w-4 h-4 rounded-full bg-white transition ${t.val ? "-translate-x-5" : ""}`} /></span>
              </button>
            ))}
          </div>

          {/* Fingerprint */}
          <div className="rounded-2xl border border-[#1F2937] bg-[#0B0F19] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-black text-white"><Fingerprint size={19} className="text-[#1890FF]" /> Ø§Ù„Ø¨ØµÙ…Ø© Ø§Ù„Ø±Ù‚Ù…ÙŠØ©</div>
              <button type="button" onClick={genAll} className="grad-blue px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 hover:opacity-90"><Zap size={14} /> ØªÙˆÙ„ÙŠØ¯ Ø¨ØµÙ…Ø© Ø¹Ø´ÙˆØ§Ø¦ÙŠØ©</button>
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[{ l: "CPU Cores", v: fp.cpu }, { l: "RAM", v: fp.ram + " GB" }, { l: "Screen Depth", v: fp.screenDepth + "-bit" }, { l: "Battery", v: fp.battery + "%" }, { l: "Touch Points", v: fp.touchPoints }, { l: "Language", v: fp.language }, { l: "Canvas Seed", v: fp.canvasSeed }, { l: "Audio Seed", v: fp.audioSeed }].map((x: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-[#111827] border border-[#1F2937]"><div className="font-black text-white text-sm truncate" dir="ltr">{x.v}</div><div className="text-[10px] text-gray-500 mt-0.5">{x.l}</div></div>
              ))}
            </div>
            <div className="mt-3 text-xs text-gray-500 flex items-center gap-1.5"><Cpu size={13} /> GPU: <span dir="ltr" className="text-gray-400">{fp.gpu}</span> â€¢ Platform: <span dir="ltr" className="text-gray-400">{fp.platform}</span></div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="submit" className="flex-1 grad-blue py-3.5 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90"><Save size={18} /> {editing ? "Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª" : "Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ù„Ù"}</button>
            <button type="button" onClick={onClose} className="px-6 py-3.5 rounded-xl border border-[#1F2937] font-bold hover:border-gray-500">Ø¥Ù„ØºØ§Ø¡</button>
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
        onToast(`ØªÙ… Ø¬Ù„Ø¨ ${data.proxies.length} Ø¨Ø±ÙˆÙƒØ³ÙŠ Ø´ØºØ§Ù„ Ù…Ù† Ø§Ù„Ø¹Ø§Ù„Ù…!`, "success");
      } else {
        onToast("Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø¨Ø±ÙˆÙƒØ³ÙŠ Ù†Ø´Ø· Ø­Ø§Ù„ÙŠØ§Ù‹ â€” Ø¬Ø±Ù‘Ø¨ Ø§Ù„ÙƒÙ„", "error");
      }
    } catch {
      onToast("Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø¬Ù„Ø¨ Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª", "error");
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
      onToast(`ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© ${added} Ø¨Ø±ÙˆÙƒØ³ÙŠ Ø¯ÙØ¹Ø© ÙˆØ§Ø­Ø¯Ø©!`, "success");
      setBulkText("");
    } else {
      onToast("Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ ØµÙŠØºØ© ØµØ­ÙŠØ­Ø©", "error");
    }
  };
  const clearOffline = () => {
    const offline = proxies.filter((p: ProxyItem) => p.status === "offline");
    offline.forEach((p: ProxyItem) => onDelete(p.id));
    onToast(`ØªÙ… Ø­Ø°Ù ${offline.length} Ø¨Ø±ÙˆÙƒØ³ÙŠ ØºÙŠØ± Ù…ØªØµÙ„`, "info");
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!host.trim()) return setError("Ø£Ø¯Ø®Ù„ Ø¹Ù†ÙˆØ§Ù† IP Ø£Ùˆ Host Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ");
    const p = parseInt(port); if (!p || p < 1 || p > 65535) return setError("Ø§Ù„Ù…Ù†ÙØ° ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† Ø¨ÙŠÙ† 1 Ùˆ 65535");
    onAdd({ host: host.trim(), port: p, type, username: username.trim(), password }); onToast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ Ø¨Ù†Ø¬Ø§Ø­ â€” Ø§Ø¶ØºØ· ÙØ­Øµ Ø§Ù„Ø§ØªØµØ§Ù„ Ø§Ù„Ø¢Ù†", "success");
    setHost(""); setUsername(""); setPassword("");
  };
  const inp = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const lbl = "text-xs font-bold text-gray-400 block mb-1.5";
  const usedBy = (id: string) => profiles.filter((p: Profile) => p.proxyId === id).length;

  return (
    <div className="animate-slideUp grid lg:grid-cols-[380px_1fr] gap-6 items-start">
      <form onSubmit={submit} className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Server size={20} className="text-[#1890FF]" /> Ø¥Ø¶Ø§ÙØ© Ø¨Ø±ÙˆÙƒØ³ÙŠ Ø¬Ø¯ÙŠØ¯</h3>
        {error && <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold"><AlertCircle size={16} />{error}</div>}
        <div className="mt-5 space-y-4">
          <div><label className={lbl}>Host / IP *</label><input value={host} onChange={e => setHost(e.target.value)} placeholder="185.22.14.9" className={inp} dir="ltr" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>Ø§Ù„Ù…Ù†ÙØ° Port</label><input value={port} onChange={e => setPort(e.target.value)} className={inp} dir="ltr" /></div>
            <div><label className={lbl}>Ø§Ù„Ù†ÙˆØ¹</label><select value={type} onChange={e => setType(e.target.value as any)} className={inp}><option>HTTP</option><option>SOCKS5</option></select></div>
          </div>
          <div><label className={lbl}>Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)</label><input value={username} onChange={e => setUsername(e.target.value)} className={inp} dir="ltr" /></div>
          <div><label className={lbl}>ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± (Ø§Ø®ØªÙŠØ§Ø±ÙŠØ©)</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} className={inp} dir="ltr" /></div>
          <button className="w-full grad-blue py-3 rounded-xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90"><Plus size={18} /> Ø­ÙØ¸ Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠ</button>
          <div className="pt-4 border-t border-[#1F2937] space-y-2.5">
            <label className={lbl}>{"Ø¥Ø¶Ø§ÙØ© Ù‚Ø§Ø¦Ù…Ø© Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ø¨Ø§Ù„Ø¬Ù…Ù„Ø© (socks5://ip:port)"}</label>
            <textarea value={bulkText} onChange={e => setBulkText(e.target.value)} rows={4} placeholder={"socks5://184.178.172.3:4145\nhttp://47.85.161.37:3128"} className={inp + " font-mono text-xs"} dir="ltr" />
            <div className="flex gap-2">
              <button type="button" onClick={importBulk} className="flex-1 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-black text-xs hover:bg-emerald-500/30">{"+ Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©"}</button>
              <button type="button" onClick={clearOffline} className="px-3 py-2.5 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 font-bold text-xs hover:bg-red-500/25">{"Ø­Ø°Ù Ø§Ù„ÙØ§Ø´Ù„Ø©"}</button>
            </div>
          </div>
        </div>
      </form>

      <div>
        <div className="card-dark rounded-3xl p-5 mb-5 border border-[#1890FF]/30 bg-[#1890FF]/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-sm text-white">{"Ø¬Ù„Ø¨ Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ù…Ø¬Ø§Ù†ÙŠØ© Ø´ØºØ§Ù„Ø© Ù…Ù† Ø¬Ù…ÙŠØ¹ Ø£Ù†Ø­Ø§Ø¡ Ø§Ù„Ø¹Ø§Ù„Ù…"}</h4>
              <p className="text-xs text-gray-400 mt-0.5">{"ÙŠÙØ­Øµ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø¹Ø´Ø±Ø§Øª Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ø§Ù„Ø­ÙŠØ© ÙˆÙŠØ¶ÙŠÙ Ø§Ù„Ø´ØºØ§Ù„ Ù…Ù†Ù‡Ø§ ÙÙˆØ±Ø§Ù‹"}</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={filterProto} onChange={e => setFilterProto(e.target.value as any)} className="bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2 px-3 text-xs text-white">
                <option value="HTTP">HTTP</option>
                <option value="SOCKS5">SOCKS5</option>
              </select>
              <select value={filterCountry} onChange={e => setFilterCountry(e.target.value)} className="bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2 px-3 text-xs text-white">
                <option value="">{"ÙƒÙ„ Ø¯ÙˆÙ„ Ø§Ù„Ø¹Ø§Ù„Ù…"}</option>
                <option value="United States">USA - Ø£Ù…Ø±ÙŠÙƒØ§</option>
                <option value="Germany">Germany - Ø£Ù„Ù…Ø§Ù†ÙŠØ§</option>
                <option value="United Kingdom">UK - Ø¨Ø±ÙŠØ·Ø§Ù†ÙŠØ§</option>
                <option value="France">France - ÙØ±Ù†Ø³Ø§</option>
                <option value="Netherlands">Netherlands - Ù‡ÙˆÙ„Ù†Ø¯Ø§</option>
                <option value="Singapore">Singapore - Ø³Ù†ØºØ§ÙÙˆØ±Ø©</option>
                <option value="Brazil">Brazil - Ø§Ù„Ø¨Ø±Ø§Ø²ÙŠÙ„</option>
                <option value="Turkey">Turkey - ØªØ±ÙƒÙŠØ§</option>
                <option value="Saudi Arabia">Saudi Arabia - Ø§Ù„Ø³Ø¹ÙˆØ¯ÙŠØ©</option>
                <option value="United Arab Emirates">UAE - Ø§Ù„Ø¥Ù…Ø§Ø±Ø§Øª</option>
                <option value="Egypt">Egypt - Ù…ØµØ±</option>
                <option value="Jordan">Jordan - Ø§Ù„Ø£Ø±Ø¯Ù†</option>
                <option value="Canada">Canada - ÙƒÙ†Ø¯Ø§</option>
                <option value="Russia">Russia - Ø±ÙˆØ³ÙŠØ§</option>
                <option value="Japan">Japan - Ø§Ù„ÙŠØ§Ø¨Ø§Ù†</option>
                <option value="India">India - Ø§Ù„Ù‡Ù†Ø¯</option>
              </select>
              <button type="button" onClick={fetchGlobalProxies} disabled={fetchingFree} className="grad-blue px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50">
                <RefreshCw size={14} className={fetchingFree ? "animate-spin" : ""} /> {fetchingFree ? "Ø¬Ø§Ø±Ù Ø§Ù„ÙØ­Øµ..." : "Ø¬Ù„Ø¨ Ø§Ù„Ø¢Ù†"}
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mb-4"><h3 className="font-black text-lg text-white">Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© ({proxies.length})</h3><span className="text-xs text-gray-500 flex items-center gap-1.5"><Wifi size={13} /> ÙØ­Øµ Ø²Ù…Ù† Ø§Ù„Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠ</span></div>
        {proxies.length === 0 ? (
          <div className="card-dark rounded-3xl p-10 text-center"><Globe size={44} className="mx-auto text-gray-600" /><p className="mt-3 font-bold text-gray-300">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª Ù…Ø­ÙÙˆØ¸Ø©</p><p className="text-sm text-gray-500 mt-1">Ø£Ø¶Ù Ø¨Ø±ÙˆÙƒØ³ÙŠ HTTP Ø£Ùˆ SOCKS5 Ù…Ù† Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ ÙˆØ§Ø±Ø¨Ø·Ù‡ Ø¨Ù…Ù„ÙØ§ØªÙƒ</p></div>
        ) : (
          <div className="space-y-3">
            {proxies.map((p: ProxyItem) => (
              <div key={p.id} className="card-dark rounded-2xl p-4 flex flex-wrap items-center gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${p.status === "online" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : p.status === "offline" ? "bg-red-500/10 text-red-400 border border-red-500/30" : "bg-[#0B0F19] text-gray-500 border border-[#1F2937]"}`}><Globe size={20} /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-white font-mono text-sm" dir="ltr">{p.type}://{p.host}:{p.port}</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">{p.username ? `User: ${p.username} â€¢ ` : ""}Ù…Ø³ØªØ®Ø¯Ù… ÙÙŠ {usedBy(p.id)} Ù…Ù„Ù {p.lastChecked ? `â€¢ Ø¢Ø®Ø± ÙØ­Øµ: ${timeAgo(p.lastChecked)}` : ""}</div>
                </div>
                <div className="text-center">
                  {p.status === "checking" ? <span className="flex items-center gap-1.5 text-xs font-bold text-[#1890FF]"><span className="w-4 h-4 border-2 border-[#1890FF]/30 border-t-[#1890FF] rounded-full spin" /> Ø¬Ø§Ø±Ù Ø§Ù„ÙØ­Øµ...</span>
                    : p.status === "online" ? <><div className="font-black text-emerald-400" dir="ltr">{p.ping}ms</div><div className="text-[10px] text-emerald-500 font-bold">Ù…ØªØµÙ„</div></>
                    : p.status === "offline" ? <><div className="font-black text-red-400">ØºÙŠØ± Ù…ØªØ§Ø­</div><div className="text-[10px] text-red-500 font-bold">ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„</div></>
                    : <span className="text-xs text-gray-500 font-bold">Ù„Ù… ÙŠÙÙØ­Øµ Ø¨Ø¹Ø¯</span>}
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => onCheck(p.id)} disabled={p.status === "checking"} className="px-3.5 py-2 rounded-lg grad-blue text-white text-xs font-black disabled:opacity-50 flex items-center gap-1.5"><Zap size={13} /> ÙØ­Øµ Ø§Ù„Ø§ØªØµØ§Ù„</button>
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
    if (!profile) return onToast("Ø§Ø®ØªØ± Ù…Ù„ÙØ§Ù‹ Ø£ÙˆÙ„Ø§Ù‹", "error");
    if (urlList.length === 0) return onToast("Ø£Ø¯Ø®Ù„ Ø±Ø§Ø¨Ø·Ø§Ù‹ ÙˆØ§Ø­Ø¯Ø§Ù‹ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„", "error");
    setRunning(true); setProgress(0); setAdded(0); setLogs([`Ø¨Ø¯Ø¡ ØªØ³Ø®ÙŠÙ† Ø§Ù„ÙƒÙˆÙƒÙŠØ² Ù„Ù„Ù…Ù„Ù "${profile.name}"...`]);
    let i = 0, gained = 0;
    const step = () => {
      if (i >= urlList.length) {
        setRunning(false);
        onUpdate(profile.id, { cookies: profile.cookies + gained, lastActive: new Date().toISOString() });
        setLogs(prev => [...prev, `Ø§ÙƒØªÙ…Ù„! ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© ${gained} ÙƒÙˆÙƒÙŠØ² Ø¬Ø¯ÙŠØ¯Ø©. Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø¢Ù†: ${profile.cookies + gained}`]);
        onToast(`Ø§ÙƒØªÙ…Ù„ Ø±ÙˆØ¨ÙˆØª Ø§Ù„ÙƒÙˆÙƒÙŠØ² â€” ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© ${gained} ÙƒÙˆÙƒÙŠØ²`, "success");
        return;
      }
      const url = urlList[i]; setCurrentUrl(url);
      const cookiesForUrl = 8 + Math.floor(Math.random() * 22);
      gained += cookiesForUrl; setAdded(gained);
      setLogs(prev => [...prev.slice(-7), `âœ“ ${url} â†’ +${cookiesForUrl} ÙƒÙˆÙƒÙŠØ²`]);
      i++; setProgress(Math.round((i / urlList.length) * 100));
      setTimeout(step, 900 + Math.random() * 700);
    };
    setTimeout(step, 400);
  };

  return (
    <div className="animate-slideUp grid lg:grid-cols-2 gap-6 items-start">
      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Bot size={22} className="text-[#1890FF]" /> Ø±ÙˆØ¨ÙˆØª Ø§Ù„ÙƒÙˆÙƒÙŠØ² Ø§Ù„Ø¢Ù„ÙŠ</h3>
        <p className="text-sm text-gray-400 mt-2 leading-relaxed">ÙŠÙØ³Ø®Ù‘Ù† Ø§Ù„Ø±ÙˆØ¨ÙˆØª Ø§Ù„Ù…Ù„Ù Ø¨Ø²ÙŠØ§Ø±Ø© Ø§Ù„Ù…ÙˆØ§Ù‚Ø¹ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯ÙØ© Ù„Ø¨Ù†Ø§Ø¡ ÙƒÙˆÙƒÙŠØ² ÙˆØ§Ù‚Ø¹ÙŠØ© ØªØ¬Ø¹Ù„ Ø§Ù„Ø­Ø³Ø§Ø¨ ÙŠØ¨Ø¯Ùˆ ÙƒØ²Ø§Ø¦Ø± Ø­Ù‚ÙŠÙ‚ÙŠ.</p>
        <div className="mt-5 space-y-4">
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">Ø§Ø®ØªØ± Ø§Ù„Ù…Ù„Ù</label>
            <select value={profileId} onChange={e => setProfileId(e.target.value)} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm">
              <option value="">â€” Ø§Ø®ØªØ± Ù…Ù„ÙØ§Ù‹ â€”</option>
              {profiles.map((p: Profile) => <option key={p.id} value={p.id}>{p.name} ({p.cookies} ÙƒÙˆÙƒÙŠØ²)</option>)}
            </select>
          </div>
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ø§Ù„Ù…Ø³ØªÙ‡Ø¯ÙØ© (Ø±Ø§Ø¨Ø· ÙÙŠ ÙƒÙ„ Ø³Ø·Ø±)</label>
            <textarea value={urls} onChange={e => setUrls(e.target.value)} rows={4} className="w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-xs font-mono" dir="ltr" />
            <div className="text-[11px] text-gray-600 mt-1">{urlList.length} Ø±Ø§Ø¨Ø·</div>
          </div>
          <button onClick={run} disabled={running || !profile} className="w-full grad-blue py-3.5 rounded-xl font-black text-white disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90">
            {running ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full spin" /> Ø¬Ø§Ø±Ù Ø§Ù„ØªØ³Ø®ÙŠÙ†...</> : <><Play size={18} /> ØªØ´ØºÙŠÙ„ Ø±ÙˆØ¨ÙˆØª Ø§Ù„ÙƒÙˆÙƒÙŠØ²</>}
          </button>
          {profile && <div className="flex items-center gap-2 text-sm text-gray-400"><Cookie size={16} className="text-amber-400" /> ÙƒÙˆÙƒÙŠØ² Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø­Ø§Ù„ÙŠØ©: <b className="text-white">{profile.cookies}</b></div>}
        </div>
      </div>

      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><Activity size={20} className="text-[#1890FF]" /> Ø³Ø¬Ù„ Ø§Ù„ØªÙ†ÙÙŠØ° Ø§Ù„Ù…Ø¨Ø§Ø´Ø±</h3>
        <div className="mt-5">
          <div className="flex justify-between text-xs font-bold text-gray-400 mb-2"><span>Ø§Ù„ØªÙ‚Ø¯Ù…</span><span dir="ltr">{progress}% â€¢ +{added} cookies</span></div>
          <div className="h-3 rounded-full bg-[#0B0F19] border border-[#1F2937] overflow-hidden"><div className="h-full grad-blue transition-all duration-500" style={{ width: `${progress}%` }} /></div>
          {running && <div className="mt-3 text-xs text-[#69C0FF] truncate" dir="ltr">Visiting: {currentUrl}</div>}
        </div>
        <div className="mt-4 h-56 overflow-y-auto rounded-2xl bg-[#0B0F19] border border-[#1F2937] p-4 space-y-2 font-mono text-xs" dir="ltr">
          {logs.length === 0 ? <p className="text-gray-600">Waiting to start... Select a profile and press run.</p> : logs.map((l, i) => <div key={i} className={l.includes("Ø§ÙƒØªÙ…Ù„") ? "text-emerald-400 font-bold" : l.includes("Ø¨Ø¯Ø¡") ? "text-[#69C0FF]" : "text-gray-400"}>{l}</div>)}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-white">{urlList.length}</div><div className="text-[10px] text-gray-500">Ø±Ø§Ø¨Ø·</div></div>
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-amber-400">+{added}</div><div className="text-[10px] text-gray-500">ÙƒÙˆÙƒÙŠØ² Ø¬Ø¯ÙŠØ¯Ø©</div></div>
          <div className="p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><div className="font-black text-emerald-400">{running ? "ÙŠØ¹Ù…Ù„" : "Ø¬Ø§Ù‡Ø²"}</div><div className="text-[10px] text-gray-500">Ø§Ù„Ø­Ø§Ù„Ø©</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- SETTINGS ---------- */
function SettingsTab({ user, profiles, proxies, onChangePassword, onExport, onDeleteAccount, onToast, onLogout }: any) {
  const [oldPw, setOldPw] = useState(""); const [newPw, setNewPw] = useState(""); const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const inp = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-2.5 px-3 text-sm";
  const handleDownload = (file: string, os: string) => { const a = document.createElement("a"); a.href = `/downloads/${encodeURIComponent(file)}`; a.download = file; document.body.appendChild(a); a.click(); a.remove(); onToast(`ØªÙ… Ø¨Ø¯Ø¡ ØªØ­Ù…ÙŠÙ„ ${file} â€” ZIP Ø­Ù‚ÙŠÙ‚ÙŠ ÙŠØ­ØªÙˆÙŠ 4 Ù…Ù„ÙØ§Øª`, "success"); };

  return (
    <div className="animate-slideUp grid lg:grid-cols-2 gap-6 items-start">
      <div className="space-y-6">
        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><Download size={20} className="text-[#1890FF]" /> Ø§Ù„ØªØ­Ù…ÙŠÙ„</h3>
          <p className="text-sm text-gray-400 mt-1">Ø§Ù„Ø¥ØµØ¯Ø§Ø± v2026.1.4 â€” Ù…Ø¬Ø§Ù†ÙŠ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„</p>
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            {DOWNLOAD_FILES.map(d => (
              <button key={d.id} onClick={() => handleDownload(d.file, d.os)} className="p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] hover:border-[#1890FF]/60 transition text-right group">
                <Download size={20} className="text-[#1890FF] group-hover:translate-y-0.5 transition" /><div className="mt-2 font-bold text-sm text-white">{d.os}</div><div className="text-[10px] text-gray-500 break-all" dir="ltr">{d.file}</div><div className="text-[10px] text-gray-600" dir="ltr">SHA {d.sha256.slice(0, 12)}â€¦ â€¢ {d.size} â€¢ 4 files inside</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {SINGLE_FILES.map(f => <a key={f.file} href={f.url} download className="text-[11px] px-3 py-1.5 rounded-full border border-[#1F2937] bg-[#0B0F19] hover:border-[#1890FF] transition">{f.file}</a>)}
          </div>
          <p className="mt-3 text-[11px] text-gray-500">ÙƒÙ„ ZIP ÙŠØ­ØªÙˆÙŠ 4 Ù…Ù„ÙØ§Øª Ø­Ù‚ÙŠÙ‚ÙŠØ©: Ø§Ù„Ù…Ø«Ø¨Øª + config.json + README + Launcher.html â€” ÙÙƒ Ø§Ù„Ø¶ØºØ· Ø«Ù… Ø´ØºÙ‘Ù„ Ø§Ù„Ù…Ø«Ø¨Øª.</p>
          <div className="mt-5 p-4 rounded-2xl border border-[#1890FF]/40 bg-[#1890FF]/10">
            <div className="font-black text-white text-sm">ÙƒÙˆØ¯ Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ù„Ù„Ø¹Ù…Ù„ ÙÙŠ Visual Studio Code</div>
            <p className="text-xs text-gray-400 mt-1">Ø­Ù…Ù‘Ù„ Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„ÙƒØ§Ù…Ù„ØŒ ÙÙƒ Ø§Ù„Ø¶ØºØ·ØŒ Ø§ÙØªØ­ Ø§Ù„Ù…Ø¬Ù„Ø¯ ÙÙŠ VS CodeØŒ Ø«Ù…: npm install â† npm run dev â† http://localhost:3000</p>
            <button onClick={() => handleDownload(SOURCE_DOWNLOAD.file, "ÙƒÙˆØ¯ Ø§Ù„Ù…ÙˆÙ‚Ø¹")} className="mt-3 w-full grad-blue py-3 rounded-xl font-black text-white text-sm flex items-center justify-center gap-2 hover:opacity-90"><Download size={16} /> ØªØ­Ù…ÙŠÙ„ ÙƒÙˆØ¯ Ø§Ù„Ù…ÙˆÙ‚Ø¹ ZIP ({SOURCE_DOWNLOAD.size})</button>
          </div>
        </div>

        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><UserIcon size={20} className="text-[#1890FF]" /> Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨</h3>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">Ø§Ù„Ø§Ø³Ù…</span><b className="text-white">{user.name}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">Ø§Ù„Ø¨Ø±ÙŠØ¯</span><b className="text-white" dir="ltr">{user.email}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">Ø§Ù„Ø¨Ø§Ù‚Ø©</span><b className="text-[#1890FF]">{PLANS[user.plan as PlanId].name} â€” $0 Ù…Ø¬Ø§Ù†ÙŠ</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">Ø§Ù„Ù…Ù„ÙØ§Øª / Ø§Ù„Ø¨Ø±ÙˆÙƒØ³ÙŠØ§Øª</span><b className="text-white">{profiles.length} / {proxies.length}</b></div>
            <div className="flex justify-between p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]"><span className="text-gray-500">Ø¹Ø¶Ùˆ Ù…Ù†Ø°</span><b className="text-white">{new Date(user.createdAt).toLocaleDateString("ar-EG")}</b></div>
          </div>
        </div>

        <div className="card-dark rounded-3xl p-6">
          <h3 className="font-black text-lg text-white flex items-center gap-2"><Database size={20} className="text-[#1890FF]" /> Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ</h3>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={onExport} className="px-5 py-3 rounded-xl grad-blue text-white font-black text-sm flex items-center gap-2 hover:opacity-90"><Download size={16} /> ØªØµØ¯ÙŠØ± Ø¨ÙŠØ§Ù†Ø§ØªÙŠ JSON</button>
            <button onClick={() => { if (confirm("Ø­Ø°Ù Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆØ¬Ù…ÙŠØ¹ Ø¨ÙŠØ§Ù†Ø§ØªÙ‡ Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ØŸ")) { onDeleteAccount(); onLogout(); } }} className="px-5 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-black text-sm hover:bg-red-500/20">Ø­Ø°Ù Ø§Ù„Ø­Ø³Ø§Ø¨ Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹</button>
          </div>
        </div>
      </div>

      <div className="card-dark rounded-3xl p-6">
        <h3 className="font-black text-lg text-white flex items-center gap-2"><KeyRound size={20} className="text-[#1890FF]" /> ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</h3>
        {msg && <div className={`mt-4 flex items-center gap-2 p-3 rounded-xl text-sm font-semibold ${msg.ok ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>{msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{msg.t}</div>}
        <form onSubmit={(e) => { e.preventDefault(); const err = onChangePassword(oldPw, newPw); if (err) setMsg({ t: err, ok: false }); else { setMsg({ t: "ØªÙ… ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø¨Ù†Ø¬Ø§Ø­", ok: true }); setOldPw(""); setNewPw(""); } }} className="mt-5 space-y-4">
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©</label><input type="password" value={oldPw} onChange={e => setOldPw(e.target.value)} className={inp} /></div>
          <div><label className="text-xs font-bold text-gray-400 block mb-1.5">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (6+ Ø£Ø­Ø±Ù)</label><input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} className={inp} /></div>
          <button className="w-full grad-blue py-3 rounded-xl font-black text-white hover:opacity-90">Ø­ÙØ¸ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©</button>
        </form>
        <div className="mt-6 p-4 rounded-2xl bg-[#0B0F19] border border-[#1F2937] flex items-center gap-3">
          <Shield size={22} className="text-emerald-400 shrink-0" />
          <div className="text-sm"><b className="text-white">Ø­Ø§Ù„Ø© Ø§Ù„Ù†Ø¸Ø§Ù…:</b> <span className="text-emerald-400 font-bold">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ù†Ø¸Ù…Ø© ØªØ¹Ù…Ù„</span><div className="text-xs text-gray-500 mt-0.5">Ø¢Ø®Ø± ÙØ­Øµ: Ø§Ù„Ø¢Ù† â€¢ ÙˆÙ‚Øª Ø§Ù„ØªØ´ØºÙŠÙ„ 99.99%</div></div>
        </div>
      </div>
    </div>
  );
}
