"use client";
import { useState, useEffect, useCallback } from "react";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";
import AuthModals from "@/components/AuthModals";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { load, save, KEYS, hashPw, uid, downloadFile, type User, type Profile, type ProxyItem, type PlanId } from "@/lib/store";

interface Toast { id: number; msg: string; type: "success" | "error" | "info"; }

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [proxies, setProxies] = useState<ProxyItem[]>([]);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [initialPlan, setInitialPlan] = useState<PlanId>("starter");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ready, setReady] = useState(false);
  const [showLanding, setShowLanding] = useState(false);

  const toast = useCallback((msg: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200);
  }, []);

  useEffect(() => {
    const u = load<User[]>(KEYS.users, []);
    const sessionId = load<string | null>(KEYS.session, null);
    const allProfiles = load<Profile[]>(KEYS.profiles, []);
    const allProxies = load<ProxyItem[]>(KEYS.proxies, []);
    setUsers(u);
    if (sessionId) { const found = u.find(x => x.id === sessionId); if (found) setUser(found); }
    setProfiles(allProfiles);
    setProxies(allProxies);
    setReady(true);
  }, []);

  // Persist + live session timer for running profiles
  useEffect(() => { if (ready) save(KEYS.profiles, profiles); }, [profiles, ready]);
  useEffect(() => { if (ready) save(KEYS.proxies, proxies); }, [proxies, ready]);
  useEffect(() => { if (ready) save(KEYS.users, users); }, [users, ready]);

  useEffect(() => {
    const t = setInterval(() => {
      setProfiles(prev => {
        if (!prev.some(p => p.status === "running")) return prev;
        return prev.map(p => p.status === "running" ? { ...p, sessionSeconds: p.sessionSeconds + 1 } : p);
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const myProfiles = user ? profiles.filter(p => p.userId === user.id) : [];
  const myProxies = user ? proxies.filter(p => p.userId === user.id) : [];

  const handleSignup = (name: string, email: string, password: string, plan: PlanId): string | null => {
    if (users.some(u => u.email === email)) return "هذا البريد مسجل بالفعل — سجل الدخول بدلاً من ذلك";
    const newUser: User = { id: uid(), name, email, passwordHash: hashPw(password), plan, createdAt: new Date().toISOString() };
    const next = [...users, newUser];
    setUsers(next); save(KEYS.users, next);
    setUser(newUser); save(KEYS.session, newUser.id);
    setAuthMode(null); setShowLanding(false);
    toast(`مرحباً بك ${name}! تم إنشاء حسابك المجاني بنجاح`, "success");
    return null;
  };

  const handleLogin = (email: string, password: string): string | null => {
    const found = users.find(u => u.email === email);
    if (!found) return "لا يوجد حساب بهذا البريد — أنشئ حساباً مجانياً أولاً";
    if (found.passwordHash !== hashPw(password)) return "كلمة المرور غير صحيحة";
    setUser(found); save(KEYS.session, found.id);
    setAuthMode(null); setShowLanding(false);
    toast(`أهلاً بعودتك ${found.name}!`, "success");
    return null;
  };

  const logout = () => { setUser(null); save(KEYS.session, null); toast("تم تسجيل الخروج بنجاح", "info"); };

  const createProfile = (data: Omit<Profile, "id" | "userId" | "status" | "lastActive" | "createdAt" | "sessionSeconds" | "cookies">) => {
    if (!user) return;
    const p: Profile = { ...data, id: uid(), userId: user.id, status: "stopped", lastActive: new Date().toISOString(), createdAt: new Date().toISOString(), sessionSeconds: 0, cookies: 0 };
    setProfiles(prev => [...prev, p]);
  };

  const updateProfile = (id: string, patch: Partial<Profile>) => setProfiles(prev => prev.map(p => p.id === id ? { ...p, ...patch } : p));
  const deleteProfile = (id: string) => setProfiles(prev => prev.filter(p => p.id !== id));

  const addProxy = (data: Omit<ProxyItem, "id" | "userId" | "status" | "ping" | "lastChecked" | "createdAt">) => {
    if (!user) return;
    const p: ProxyItem = { ...data, id: uid(), userId: user.id, status: "unchecked", ping: null, lastChecked: null, createdAt: new Date().toISOString() };
    setProxies(prev => [...prev, p]);
  };
  const deleteProxy = (id: string) => {
    setProxies(prev => prev.filter(p => p.id !== id));
    setProfiles(prev => prev.map(p => p.proxyId === id ? { ...p, proxyId: null } : p));
  };
  const checkProxy = async (id: string) => {
    const proxy = proxies.find(p => p.id === id);
    if (!proxy) {
      toast("تعذر العثور على البروكسي المطلوب", "error");
      return;
    }

    setProxies(prev => prev.map(p => p.id === id ? { ...p, status: "checking" } : p));
    try {
      const response = await fetch("/api/proxy-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host: proxy.host, port: proxy.port }),
      });
      const result: { online: boolean; ping: number | null; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر فحص البروكسي");

      setProxies(prev => prev.map(p => p.id === id ? {
        ...p,
        status: result.online ? "online" : "offline",
        ping: result.online ? result.ping : null,
        lastChecked: new Date().toISOString(),
      } : p));
      toast(
        result.online
          ? `البروكسي متصل — زمن استجابة TCP ${result.ping}ms`
          : "فشل اتصال TCP بالبروكسي — تحقق من العنوان والمنفذ",
        result.online ? "success" : "error",
      );
    } catch (error) {
      setProxies(prev => prev.map(p => p.id === id ? {
        ...p,
        status: "offline",
        ping: null,
        lastChecked: new Date().toISOString(),
      } : p));
      toast(error instanceof Error ? error.message : "تعذر فحص البروكسي", "error");
    }
  };

  const changePassword = (oldPw: string, newPw: string): string | null => {
    if (!user) return "غير مسجل";
    if (user.passwordHash !== hashPw(oldPw)) return "كلمة المرور الحالية غير صحيحة";
    if (newPw.length < 6) return "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل";
    const updated = { ...user, passwordHash: hashPw(newPw) };
    const next = users.map(u => u.id === user.id ? updated : u);
    setUsers(next); save(KEYS.users, next); setUser(updated);
    return null;
  };

  const exportData = () => {
    if (!user) return;
    downloadFile(`EsmatAbuAram-backup-${user.email}.json`, JSON.stringify({ user: { name: user.name, email: user.email, plan: user.plan, createdAt: user.createdAt }, profiles: myProfiles, proxies: myProxies, exportedAt: new Date().toISOString() }, null, 2), "application/json");
    toast("تم تصدير بياناتك بنجاح", "success");
  };

  const deleteAccount = () => {
    if (!user) return;
    setUsers(prev => prev.filter(u => u.id !== user.id));
    setProfiles(prev => prev.filter(p => p.userId !== user.id));
    setProxies(prev => prev.filter(p => p.userId !== user.id));
    save(KEYS.session, null); setUser(null);
    toast("تم حذف الحساب وجميع البيانات", "info");
  };

  if (!ready) return <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center"><div className="w-10 h-10 border-3 border-[#1890FF]/30 border-t-[#1890FF] rounded-full spin" /></div>;

  return (
    <>
      {user && !showLanding ? (
        <Dashboard
          user={user} profiles={myProfiles} proxies={myProxies}
          onCreateProfile={createProfile} onUpdateProfile={updateProfile} onDeleteProfile={deleteProfile}
          onAddProxy={addProxy} onDeleteProxy={deleteProxy} onCheckProxy={checkProxy}
          onLogout={() => { logout(); setShowLanding(false); }} onBackHome={() => { setShowLanding(true); window.scrollTo({ top: 0 }); }}
          onToast={toast} onChangePassword={changePassword} onExport={exportData} onDeleteAccount={() => { deleteAccount(); setShowLanding(false); }}
        />
      ) : (
        <Landing
          onLogin={() => setAuthMode("login")}
          onSignup={(plan) => { if (plan) setInitialPlan(plan); setAuthMode("signup"); }}
          onToast={toast}
          isLoggedIn={!!user}
          onGoDashboard={() => setShowLanding(false)}
        />
      )}

      <AuthModals
        mode={authMode} initialPlan={initialPlan}
        onClose={() => setAuthMode(null)}
        onSwitch={(m) => setAuthMode(m)}
        onLoginSubmit={handleLogin} onSignupSubmit={handleSignup}
      />

      {/* Toasts */}
      <div className="fixed bottom-5 left-5 right-5 sm:right-auto z-[120] space-y-2 max-w-sm">
        {toasts.map(t => (
          <div key={t.id} className={`flex items-start gap-3 p-4 rounded-2xl border shadow-2xl animate-slideUp backdrop-blur-xl ${t.type === "success" ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200" : t.type === "error" ? "bg-red-500/15 border-red-500/40 text-red-200" : "bg-[#111827]/95 border-[#1890FF]/40 text-gray-200"}`}>
            {t.type === "success" ? <CheckCircle2 size={20} className="shrink-0 text-emerald-400" /> : t.type === "error" ? <AlertCircle size={20} className="shrink-0 text-red-400" /> : <Info size={20} className="shrink-0 text-[#1890FF]" />}
            <span className="text-sm font-semibold leading-relaxed">{t.msg}</span>
          </div>
        ))}
      </div>
    </>
  );
}
