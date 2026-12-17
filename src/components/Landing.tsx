"use client";
import { useState, useEffect, useRef } from "react";
import { Shield, Zap, Fingerprint, Globe, Star, Check, X, Download, ChevronDown, Play, Activity, Cpu, Monitor, Clock, Lock, ArrowLeft, Sparkles, CheckCircle2, Apple, AppWindow, Gift } from "lucide-react";
import OctopusLogo from "./OctopusLogo";
import { PLANS, type PlanId, DOWNLOAD_FILES, SINGLE_FILES, SOURCE_DOWNLOAD } from "@/lib/store";

interface Props {
  onLogin: () => void;
  onSignup: (plan?: PlanId) => void;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
  isLoggedIn?: boolean;
  onGoDashboard?: () => void;
}

const FEATURES = [
  { icon: Shield, title: "أمان متقدم", en: "Enhanced Security", desc: "حماية الملفات بكلمات مرور وتشفير كامل ومصادقة ثنائية 2FA. بياناتك مشفرة محلياً ولا تغادر جهازك أبداً." },
  { icon: Zap, title: "استقرار فائق", en: "99.99% Stability", desc: "تحديثات مستمرة لنواة Chromium بدون أي أعطال أو توقف. تشغيل متواصل على مدار الساعة." },
  { icon: Monitor, title: "ملفات تصفح مستقلة", en: "Isolated Browser Profiles", desc: "بيانات وملفات تعريف ارتباط محفوظة في مجلد مستقل لكل ملف Chrome أو Edge." },
  { icon: Globe, title: "مدير بروكسي مدمج", en: "Built-in Proxy Manager", desc: "إضافة وفحص بروكسيات HTTP و SOCKS5 مباشرة داخل كل ملف مع قياس زمن الاستجابة الحقيقي." },
];

const COMPARE_ROWS = [
  { label: "واجهة عربية سهلة", us: true, them: false },
  { label: "بيانات تصفح مستقلة لكل ملف", us: true, them: false },
  { label: "تحديثات سريعة لنواة Chromium", us: true, them: false },
  { label: "روبوت الكوكيز الآلي", us: true, them: false },
  { label: "إدارة الفريق والملفات", us: true, them: false },
  { label: "مجاني بالكامل $0", us: true, them: false },
  { label: "بدون اشتراكات مخفية", us: true, them: false },
];

const FAQS = [
  { q: "هل إدارة حسابات فيسبوك وجوجل آمنة مع عصمت أبو عرام؟", a: "نعم، كل ملف متصفح له بصمة جهاز مستقلة تماماً (Canvas, WebGL, Audio, WebRTC) مع بروكسي منفصل. هذا يمنع ربط الحسابات ببعضها ويقلل بشكل كبير خطر الحظر. ننصح دائماً باستخدام بروكسي لكل حساب وتسخين الكوكيز عبر روبوت الكوكيز قبل الاستخدام." },
  { q: "كيف أضيف بروكسي HTTP أو SOCKS5؟", a: "من لوحة التحكم > مدير البروكسي، أدخل عنوان IP والمنفذ والنوع (HTTP/SOCKS5) وبيانات الدخول إن وجدت، ثم اضغط فحص الاتصال لقياس زمن الاستجابة. بعدها اربط البروكسي بأي ملف من إعدادات الملف." },
  { q: "هل المنصة مجانية فعلاً؟ ما هي الحدود؟", a: "نعم، مجانية 100% للأبد ($0). خطة البداية تمنحك 10 ملفات، المحترفين 100 ملف، والفرق 500 ملف — كلها مجانية. لا توجد بطاقات ائتمان ولا اشتراكات مخفية." },
  { q: "ما هو روبوت الكوكيز؟", a: "روبوت الكوكيز يزور مواقع مستهدفة تلقائياً داخل بصمة الملف لبناء ملفات تعريف ارتباط (Cookies) واقعية، مما يجعل الحساب يبدو كزائر حقيقي ويزيد ثقة المنصات به قبل الاستخدام الفعلي." },
  { q: "هل بياناتي محفوظة على أجهزتي؟", a: "بيانات حسابك وملفاتك وبروكسياتك محفوظة محلياً في متصفحك (LocalStorage) ومشفرة. يمكنك تصدير نسخة احتياطية JSON في أي وقت من صفحة التحميل والإعدادات." },
  { q: "ما الأنظمة المدعومة؟", a: "Windows 10/11 (64-bit) و macOS Intel و Apple Silicon (M1/M2/M3) و Linux. نواة Chromium محدثة باستمرار لآخر إصدار مستقر." },
];

export default function Landing({ onLogin, onSignup, onToast, isLoggedIn, onGoDashboard }: Props) {
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [comparePos, setComparePos] = useState(55);
  const [heroTimer, setHeroTimer] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const compareRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setHeroTimer(v => v + 1), 1000);
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => { clearInterval(t); window.removeEventListener("scroll", onScroll); };
  }, []);

  const scrollTo = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); setMobileMenu(false); };

  const [manifest, setManifest] = useState<{ files: { name: string; sizeHuman: string; sha256: string; url: string }[]; totalFiles: number } | null>(null);
  useEffect(() => { fetch("/api/downloads").then(r => r.json()).then(d => setManifest(d)).catch(() => {}); }, []);

  const handleDownload = (file: string, os: string) => {
    // Real static file from public/downloads/ - browser downloads the actual ZIP
    const a = document.createElement("a");
    a.href = `/downloads/${encodeURIComponent(file)}`;
    a.download = file;
    document.body.appendChild(a); a.click(); a.remove();
    onToast(`تم بدء تحميل ${file} — ملف ZIP حقيقي يحتوي 4 ملفات بداخله`, "success");
  };

  const onCompareMove = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = compareRef.current?.getBoundingClientRect(); if (!rect) return;
    const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const pct = Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100));
    setComparePos(pct);
  };

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100">
      {/* NAVBAR */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all ${scrolled ? "bg-[#0B0F19]/90 backdrop-blur-xl border-b border-[#1F2937]" : "bg-transparent"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3 shrink-0">
            <div className="animate-float"><OctopusLogo size={42} /></div>
            <div className="text-right leading-tight">
              <div className="font-black text-lg text-white">عصمت أبو عرام</div>
              <div className="text-[10px] tracking-widest text-[#1890FF] font-bold" dir="ltr">ESMAT ABU ARAM</div>
            </div>
          </button>
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-gray-300">
            {[["features", "المميزات"], ["compare", "المقارنة"], ["pricing", "الباقات المجانية"], ["download", "التحميل"], ["faq", "الأسئلة الشائعة"]].map(([id, label]) => (
              <button key={id} onClick={() => scrollTo(id)} className="hover:text-[#1890FF] transition">{label}</button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {isLoggedIn ? (
              <button onClick={onGoDashboard} className="grad-blue px-5 py-2.5 rounded-xl font-bold text-sm text-white shadow-lg shadow-[#1890FF]/30 hover:opacity-90 transition">لوحة التحكم</button>
            ) : (
              <>
                <button onClick={onLogin} className="hidden sm:flex px-5 py-2.5 rounded-xl border border-[#1F2937] bg-[#111827] hover:border-[#1890FF] font-bold text-sm transition">تسجيل الدخول</button>
                <button onClick={() => onSignup()} className="grad-blue px-5 py-2.5 rounded-xl font-bold text-sm text-white shadow-lg shadow-[#1890FF]/30 hover:opacity-90 transition">إنشاء حساب</button>
              </>
            )}
            <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden p-2 border border-[#1F2937] rounded-lg bg-[#111827]">{mobileMenu ? <X size={20} /> : <Activity size={20} />}</button>
          </div>
        </div>
        {mobileMenu && (
          <div className="lg:hidden bg-[#0B0F19] border-t border-[#1F2937] p-4 flex flex-col gap-2 animate-fadeIn">
            {[["features", "المميزات"], ["compare", "المقارنة"], ["pricing", "الباقات المجانية"], ["download", "التحميل"], ["faq", "الأسئلة الشائعة"]].map(([id, label]) => (
              <button key={id} onClick={() => scrollTo(id)} className="text-right py-2.5 px-3 rounded-lg hover:bg-[#111827] font-semibold">{label}</button>
            ))}
            <button onClick={() => { onLogin(); setMobileMenu(false); }} className="py-2.5 rounded-lg border border-[#1F2937] font-bold">تسجيل الدخول</button>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative pt-[120px] pb-16 px-4 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-200px] right-[10%] w-[500px] h-[500px] rounded-full bg-[#1890FF]/15 blur-[120px]" />
          <div className="absolute bottom-[-100px] left-[5%] w-[400px] h-[400px] rounded-full bg-[#0050B3]/20 blur-[100px]" />
        </div>
        <div className="max-w-7xl mx-auto relative grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-slideUp">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-gradient-to-r from-amber-400/20 via-fuchsia-500/15 to-violet-500/20 px-4 py-2 text-sm font-black text-amber-100 shadow-lg shadow-amber-500/10">
              <Gift size={17} className="text-amber-300" />
              <span>هدية من الشبح إلى شات أنغام فلسطين</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#1890FF]/40 bg-[#1890FF]/10 text-sm font-bold text-[#69C0FF]">
              <Sparkles size={16} /> الإصدار الجديد 2026 - مجاني بالكامل 100%
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl xl:text-[56px] font-black leading-[1.15] text-white">
              ملفات متصفح مستقلة <span className="grad-text">لحفظ الجلسات والكوكيز</span> بسهولة
            </h1>
            <p className="mt-5 text-lg text-gray-400 leading-relaxed">
              شغّل Chrome أو Edge ببيانات مستخدم منفصلة لكل ملف، وأدر إعدادات البروكسي من واجهة عربية بسيطة.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => onSignup()} className="grad-blue px-7 py-3.5 rounded-2xl font-black text-white shadow-xl shadow-[#1890FF]/30 hover:scale-[1.02] transition flex items-center gap-2">
                أنشئ حسابك المجاني <ArrowLeft size={18} />
              </button>
              <button onClick={() => scrollTo("download")} className="px-7 py-3.5 rounded-2xl font-black border border-[#1F2937] bg-[#111827] hover:border-[#1890FF] transition flex items-center gap-2">
                <Download size={18} className="text-[#1890FF]" /> تحميل المتصفح
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 text-sm text-gray-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-400" /> بدون بطاقة ائتمان</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-400" /> إعداد في أقل من دقيقة</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-400" /> دعم عربي كامل</span>
            </div>
          </div>

          {/* Interactive Hero Preview */}
          <div className="animate-slideUp" style={{ animationDelay: ".15s" }}>
            <div className="relative rounded-3xl border border-[#1F2937] bg-[#111827] shadow-2xl shadow-black/50 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-[#1F2937] bg-[#0B0F19]/60">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500/80" /><span className="w-3 h-3 rounded-full bg-yellow-500/80" /><span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-gray-400"><OctopusLogo size={22} /> لوحة تحكم عصمت أبو عرام <span dir="ltr" className="text-[#1890FF]">LIVE</span></div>
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" /> متصل</span>
              </div>
              <div className="p-5 space-y-3">
                {[
                  { name: "حساب فيسبوك - تسويق", os: "Windows 11", ip: "185.22.14.9", cookies: 142, active: true },
                  { name: "حساب جوجل - إعلانات", os: "macOS", ip: "91.108.22.4", cookies: 98, active: true },
                  { name: "حساب احتياطي", os: "Linux", ip: "—", cookies: 37, active: false },
                ].map((p, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0B0F19] border border-[#1F2937]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${p.active ? "grad-blue text-white" : "bg-[#1F2937] text-gray-400"}`}><Monitor size={18} /></div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{p.name}</div>
                        <div className="text-[11px] text-gray-500" dir="ltr">{p.os} • {p.ip} • {p.cookies} cookies</div>
                      </div>
                    </div>
                    <span className={`text-[11px] font-black px-2.5 py-1 rounded-full shrink-0 ${p.active ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-gray-500/10 text-gray-500 border border-[#1F2937]"}`}>{p.active ? "يعمل الآن" : "متوقف"}</span>
                  </div>
                ))}
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="p-3 rounded-2xl bg-[#0B0F19] border border-[#1F2937] text-center"><div className="text-xl font-black text-white">3</div><div className="text-[11px] text-gray-500">ملفات نشطة</div></div>
                  <div className="p-3 rounded-2xl bg-[#0B0F19] border border-[#1F2937] text-center"><div className="text-xl font-black text-[#1890FF]" dir="ltr">{fmt(heroTimer)}</div><div className="text-[11px] text-gray-500">وقت الجلسة</div></div>
                  <div className="p-3 rounded-2xl bg-[#0B0F19] border border-[#1F2937] text-center"><div className="text-xl font-black text-emerald-400">277</div><div className="text-[11px] text-gray-500">كوكيز</div></div>
                </div>
                <div className="space-y-2 pt-1">
                  {[["Canvas Fingerprint", 92], ["WebGL Noise", 87], ["AudioContext", 78]].map(([label, val]) => (
                    <div key={label as string}>
                      <div className="flex justify-between text-[11px] text-gray-400 mb-1"><span dir="ltr">{label}</span><span>{val}%</span></div>
                      <div className="h-1.5 rounded-full bg-[#1F2937] overflow-hidden"><div className="h-full grad-blue rounded-full transition-all duration-1000" style={{ width: `${val}%` }} /></div>
                    </div>
                  ))}
                </div>
                <button onClick={() => onSignup()} className="w-full py-3 rounded-2xl grad-blue text-white font-black text-sm flex items-center justify-center gap-2 hover:opacity-90 transition"><Play size={16} /> جرّب لوحة التحكم الحقيقية مجاناً</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="border-y border-[#1F2937] bg-[#111827]/60">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          {[
            { icon: Star, val: "4.9/5", label: "تقييم المستخدمين", sub: "من أكثر من 12,000 مستخدم" },
            { icon: Activity, val: "99.99%", label: "وقت التشغيل", sub: "استقرار فائق بدون توقف" },
            { icon: Shield, val: "100%", label: "حماية الحسابات", sub: "حماية كاملة لحسابات فيسبوك وجوجل" },
          ].map((s, i) => (
            <div key={i} className="flex items-center justify-center gap-4">
              <div className="w-12 h-12 rounded-2xl grad-blue flex items-center justify-center text-white shrink-0"><s.icon size={22} /></div>
              <div className="text-right"><div className="text-2xl font-black text-white" dir="ltr">{s.val}</div><div className="font-bold text-sm">{s.label}</div><div className="text-xs text-gray-500">{s.sub}</div></div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-4 py-20 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-[#1890FF] font-black text-sm tracking-wide">المميزات الأساسية</div>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white">كل ما تحتاجه لإدارة حساباتك <span className="grad-text">بأمان واحتراف</span></h2>
          <p className="mt-4 text-gray-400">أدوات متكاملة مصممة خصيصاً للمسوقين ومديري الحسابات — مجانية بالكامل وبدون حدود مخفية.</p>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <div key={i} className="card-dark rounded-3xl p-6 transition hover:-translate-y-1 duration-300 group">
              <div className="w-14 h-14 rounded-2xl grad-blue flex items-center justify-center text-white shadow-lg shadow-[#1890FF]/25 group-hover:scale-110 transition"><f.icon size={26} /></div>
              <h3 className="mt-5 font-black text-lg text-white">{f.title}</h3>
              <div className="text-[11px] font-bold text-[#1890FF] tracking-wide" dir="ltr">{f.en}</div>
              <p className="mt-3 text-sm text-gray-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COMPARISON SLIDER */}
      <section id="compare" className="max-w-7xl mx-auto px-4 py-10 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-[#1890FF] font-black text-sm">المقارنة</div>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white">لماذا يختار المستخدمون <span className="grad-text">عصمت أبو عرام؟</span></h2>
          <p className="mt-4 text-gray-400">اسحب المؤشر لمقارنة متصفح عصمت أبو عرام مع المتصفحات الأخرى</p>
        </div>

        <div ref={compareRef} onMouseMove={onCompareMove} onTouchMove={onCompareMove} onMouseDown={onCompareMove} className="mt-10 relative rounded-3xl border border-[#1F2937] bg-[#111827] overflow-hidden select-none cursor-ew-resize">
          <div className="grid md:grid-cols-2">
            <div className="p-6 sm:p-8 border-l border-[#1F2937]">
              <div className="flex items-center gap-3"><OctopusLogo size={36} /><div><div className="font-black text-white">متصفح عصمت أبو عرام</div><div className="text-xs text-[#1890FF] font-bold" dir="ltr">ESMAT ABU ARAM</div></div><span className="mr-auto text-xs font-black px-3 py-1 rounded-full grad-blue text-white">الأفضل</span></div>
              <ul className="mt-6 space-y-3.5">
                {COMPARE_ROWS.map(r => (
                  <li key={r.label} className="flex items-center gap-3 text-sm"><span className="w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0"><Check size={14} className="text-emerald-400" /></span><span className="font-semibold">{r.label}</span></li>
                ))}
              </ul>
              <div className="mt-7 p-4 rounded-2xl bg-[#0B0F19] border border-[#1890FF]/30 text-center"><span className="text-3xl font-black text-white">$0</span><span className="text-gray-400 text-sm"> / مجاني للأبد</span></div>
            </div>
            <div className="p-6 sm:p-8 bg-[#0B0F19]/50">
              <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-[#1F2937] flex items-center justify-center text-gray-400"><Globe size={20} /></div><div><div className="font-black text-gray-300">متصفحات أخرى</div><div className="text-xs text-gray-500" dir="ltr">OTHER BROWSERS</div></div></div>
              <ul className="mt-6 space-y-3.5">
                {COMPARE_ROWS.map(r => (
                  <li key={r.label} className="flex items-center gap-3 text-sm text-gray-500"><span className="w-6 h-6 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0"><X size={14} className="text-red-400" /></span><span>{r.label}</span></li>
                ))}
              </ul>
              <div className="mt-7 p-4 rounded-2xl bg-[#111827] border border-[#1F2937] text-center"><span className="text-3xl font-black text-gray-500">$29+</span><span className="text-gray-500 text-sm"> / شهرياً</span></div>
            </div>
          </div>
          {/* Slider handle */}
          <div className="absolute top-0 bottom-0 w-[3px] bg-[#1890FF] shadow-[0_0_20px_#1890FF]" style={{ left: `${comparePos}%` }}>
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full grad-blue text-white flex items-center justify-center shadow-xl shadow-[#1890FF]/40 border-2 border-white/20"><Cpu size={18} /></div>
          </div>
          <div className="absolute top-4 text-xs font-black px-3 py-1.5 rounded-full grad-blue text-white pointer-events-none" style={{ left: `${comparePos}%`, transform: "translateX(-50%)" }}>{Math.round(comparePos)}%</div>
        </div>
        <p className="text-center text-xs text-gray-500 mt-3 flex items-center justify-center gap-1.5"><Clock size={13} /> اسحب المؤشر الأزرق لمقارنة المميزات مباشرة</p>
      </section>

      {/* PRICING */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 py-20 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex px-4 py-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-sm font-black">جميع الباقات مجانية $0</div>
          <h2 className="mt-4 text-3xl sm:text-4xl font-black text-white">باقات <span className="grad-text">مجانية للأبد</span></h2>
          <p className="mt-4 text-gray-400">اختر الباقة المناسبة لك — كلها مجانية بالكامل بدون بطاقة ائتمان أو اشتراكات.</p>
        </div>
        <div className="mt-12 grid md:grid-cols-3 gap-6 items-stretch">
          {(Object.keys(PLANS) as PlanId[]).map((id, idx) => {
            const p = PLANS[id]; const featured = id === "pro";
            return (
              <div key={id} className={`relative rounded-3xl p-7 flex flex-col ${featured ? "grad-blue text-white shadow-2xl shadow-[#1890FF]/30 md:-translate-y-3" : "card-dark"}`}>
                {featured && <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-white text-[#0050B3] text-xs font-black">الأكثر شعبية</span>}
                <div className="flex items-center justify-between"><h3 className="font-black text-xl">{p.name}</h3><span className={`text-xs font-bold ${featured ? "text-white/80" : "text-[#1890FF]"}`} dir="ltr">{p.en}</span></div>
                <p className={`mt-2 text-sm ${featured ? "text-white/85" : "text-gray-400"}`}>{p.desc}</p>
                <div className="mt-6 flex items-end gap-2"><span className="text-5xl font-black">$0</span><span className={`pb-1.5 text-sm font-bold ${featured ? "text-white/85" : "text-gray-400"}`}>/ مجاني للأبد</span></div>
                <div className={`mt-2 text-sm font-bold ${featured ? "text-white" : "text-[#1890FF]"}`}>{p.limit} ملف متصفح</div>
                <ul className="mt-6 space-y-3 flex-1">
                  {p.features.map(f => <li key={f} className="flex items-center gap-2.5 text-sm"><Check size={16} className={featured ? "text-white" : "text-emerald-400"} />{f}</li>)}
                </ul>
                <button onClick={() => onSignup(id)} className={`mt-8 w-full py-3.5 rounded-2xl font-black transition ${featured ? "bg-white text-[#0050B3] hover:bg-gray-100" : "grad-blue text-white hover:opacity-90"}`}>ابدأ مجاناً</button>
                <div className={`text-center text-[11px] mt-3 ${featured ? "text-white/70" : "text-gray-500"}`}>بدون بطاقة ائتمان • إلغاء في أي وقت</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* DOWNLOAD */}
      <section id="download" className="max-w-7xl mx-auto px-4 py-10 scroll-mt-20">
        <div className="rounded-3xl border border-[#1F2937] bg-[#111827] p-8 sm:p-10 relative overflow-hidden">
          <div className="absolute top-[-80px] left-[20%] w-[300px] h-[300px] bg-[#1890FF]/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative text-center max-w-xl mx-auto">
            <div className="flex justify-center"><OctopusLogo size={56} /></div>
            <h2 className="mt-4 text-3xl font-black text-white">حمّل متصفح عصمت أبو عرام</h2>
            <p className="mt-3 text-gray-400">الإصدار <span dir="ltr" className="font-bold text-white">v2026.1.4</span> • مجاني بالكامل • تحديثات تلقائية</p>
          </div>
          <div className="relative mt-8 grid sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {DOWNLOAD_FILES.map((d, i) => {
              const Icon = i === 0 ? AppWindow : Apple;
              return (
                <div key={d.id} className="card-dark rounded-3xl p-6 text-right hover:-translate-y-1 transition group flex flex-col">
                  <div className="w-12 h-12 rounded-2xl grad-blue flex items-center justify-center text-white"><Icon size={24} /></div>
                  <div className="mt-4 font-black text-white">{d.os}</div>
                  <div className="text-xs text-gray-500 mt-1">{d.sub}</div>
                  <div className="text-[11px] text-gray-400 mt-3 break-all" dir="ltr">{d.file}</div>
                  <div className="text-[11px] text-gray-500 mt-1" dir="ltr">SHA-256: {d.sha256.slice(0, 16)}… • {d.size}</div>
                  <div className="mt-3 p-3 rounded-xl bg-[#0B0F19] border border-[#1F2937]">
                    <div className="text-[11px] font-black text-[#69C0FF] mb-1.5">داخل ملف ZIP — 4 ملفات:</div>
                    {d.inside.map(f => <div key={f} className="text-[10px] text-gray-500 truncate" dir="ltr">• {f}</div>)}
                  </div>
                  <button onClick={() => handleDownload(d.file, d.os)} className="mt-4 w-full grad-blue py-3 rounded-xl font-black text-white text-sm flex items-center justify-center gap-2 hover:opacity-90 transition"><Download size={16} /> تحميل ZIP الحقيقي</button>
                </div>
              );
            })}
          </div>

          {/* SOURCE CODE for Visual Studio Code */}
          <div className="relative mt-8 max-w-5xl mx-auto rounded-3xl border-2 border-[#1890FF]/40 bg-gradient-to-l from-[#1890FF]/10 to-[#0050B3]/10 p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl grad-blue flex items-center justify-center text-white shrink-0"><Download size={24} /></div>
                  <div>
                    <h3 className="font-black text-xl text-white">تحميل كود الموقع كاملاً — للعمل في Visual Studio Code</h3>
                    <p className="text-sm text-gray-400 mt-1">حمّل الكود، فك الضغط، افتحه في VS Code، وشغّله على جهازك لتكمل العمل عليه</p>
                  </div>
                </div>
                <div className="mt-4 grid sm:grid-cols-2 gap-2 text-[12px]">
                  {["1. حمّل ملف ZIP أدناه", "2. فك الضغط (Extract All)", "3. افتح VS Code ← File ← Open Folder ← اختر المجلد", "4. في Terminal: npm install ثم npm run dev", "5. افتح http://localhost:3000 في المتصفح"].map(s => <div key={s} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0B0F19] border border-[#1F2937] text-gray-300"><CheckCircle2 size={14} className="text-emerald-400 shrink-0" />{s}</div>)}
                </div>
                <div className="mt-3 text-[11px] text-gray-500" dir="ltr">{SOURCE_DOWNLOAD.file} • {SOURCE_DOWNLOAD.size} • SHA-256: {SOURCE_DOWNLOAD.sha256.slice(0, 20)}…</div>
                <div className="mt-2 flex flex-wrap gap-1.5">{SOURCE_DOWNLOAD.inside.map(f => <span key={f} className="text-[10px] px-2.5 py-1 rounded-full bg-[#0B0F19] border border-[#1F2937] text-gray-400">{f}</span>)}</div>
              </div>
              <div className="shrink-0 w-full lg:w-auto flex flex-col gap-2">
                <button onClick={() => handleDownload(SOURCE_DOWNLOAD.file, "كود الموقع")} className="grad-blue px-7 py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2 hover:opacity-90 transition shadow-xl shadow-[#1890FF]/30 whitespace-nowrap"><Download size={20} /> تحميل كود الموقع ZIP</button>
                <a href="/downloads/EsmatAbuAram-Website-README.txt" download className="px-7 py-3 rounded-2xl border border-[#1F2937] bg-[#0B0F19] font-bold text-sm text-center hover:border-[#1890FF] transition">دليل Visual Studio (عربي)</a>
                <a href="/downloads/Run-EsmatAbuAram.bat" download className="px-7 py-3 rounded-2xl border border-[#1F2937] bg-[#0B0F19] font-bold text-sm text-center hover:border-[#1890FF] transition">ملف تشغيل ويندوز .bat</a>
              </div>
            </div>
          </div>

          {/* Real file manifest - fetched live from /api/downloads */}
          <div className="relative mt-8 max-w-5xl mx-auto rounded-2xl bg-[#0B0F19] border border-[#1F2937] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-black text-white text-sm flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-400" /> الملفات الموجودة فعلياً على الخادم {manifest ? `(${manifest.totalFiles} ملف)` : "— جارٍ التحقق..."}</div>
              <span className="text-[11px] text-gray-500" dir="ltr">GET /api/downloads</span>
            </div>
            {manifest ? (
              <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {manifest.files.map(f => (
                  <a key={f.name} href={f.url} download className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#111827] border border-[#1F2937] hover:border-[#1890FF]/60 transition group">
                    <span className="min-w-0"><span className="block text-[11px] font-bold text-gray-200 truncate" dir="ltr">{f.name}</span><span className="block text-[10px] text-gray-500" dir="ltr">{f.sizeHuman} • SHA {f.sha256.slice(0, 10)}…</span></span>
                    <Download size={15} className="shrink-0 text-[#1890FF] group-hover:translate-y-0.5 transition" />
                  </a>
                ))}
              </div>
            ) : <p className="mt-3 text-xs text-gray-500">جارٍ قراءة مجلد public/downloads من الخادم...</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {SINGLE_FILES.map(f => <a key={f.file} href={f.url} download className="text-[11px] px-3 py-1.5 rounded-full border border-[#1F2937] bg-[#111827] hover:border-[#1890FF] transition" title={f.desc}>{f.file}</a>)}
            </div>
          </div>
          <p className="relative text-center text-xs text-gray-500 mt-6 flex items-center justify-center gap-1.5"><Lock size={13} /> كل ملف ZIP يحتوي 4 ملفات حقيقية بداخله (مثبت + إعدادات + دليل + مشغل) • فك الضغط ثم شغّل المثبت</p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 py-20 scroll-mt-20">
        <div className="text-center">
          <div className="text-[#1890FF] font-black text-sm">الأسئلة الشائعة</div>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white">أسئلة تتكرر <span className="grad-text">باستمرار</span></h2>
        </div>
        <div className="mt-10 space-y-3">
          {FAQS.map((f, i) => (
            <div key={i} className="card-dark rounded-2xl overflow-hidden">
              <button onClick={() => setFaqOpen(faqOpen === i ? null : i)} className="w-full flex items-center justify-between gap-4 p-5 text-right">
                <span className="font-bold text-white">{f.q}</span>
                <ChevronDown size={20} className={`shrink-0 text-[#1890FF] transition ${faqOpen === i ? "rotate-180" : ""}`} />
              </button>
              {faqOpen === i && <div className="px-5 pb-5 text-sm text-gray-400 leading-relaxed animate-fadeIn">{f.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 pb-20">
        <div className="grad-blue rounded-3xl p-10 text-center text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 flex items-center justify-center pointer-events-none"><OctopusLogo size={220} /></div>
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-black">جاهز لإدارة حساباتك بأمان؟</h2>
            <p className="mt-3 text-white/85">أنشئ حسابك المجاني الآن وابدأ بإنشاء أول ملف متصفح في أقل من دقيقة.</p>
            <button onClick={() => onSignup()} className="mt-7 bg-white text-[#0050B3] px-8 py-3.5 rounded-2xl font-black hover:bg-gray-100 transition shadow-xl">أنشئ حسابك المجاني الآن</button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#1F2937] bg-[#111827]/50">
        <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3"><OctopusLogo size={36} /><div><div className="font-black text-white">عصمت أبو عرام</div><div className="text-xs text-gray-500" dir="ltr">Esmat Abu Aram</div></div></div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-gradient-to-r from-amber-400/15 via-fuchsia-500/10 to-violet-500/15 px-4 py-2 text-sm font-black text-amber-100">
            <Gift size={17} className="text-amber-300" />
            <span>هدية من الشبح إلى شات أنغام فلسطين</span>
          </div>
          <div className="flex flex-wrap justify-center gap-5 text-sm text-gray-400">
            {[["features", "المميزات"], ["pricing", "الباقات"], ["download", "التحميل"], ["faq", "الأسئلة الشائعة"]].map(([id, l]) => <button key={id} onClick={() => scrollTo(id)} className="hover:text-[#1890FF]">{l}</button>)}
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-400"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 pulse-dot" /> جميع الأنظمة تعمل</div>
        </div>
        <div className="border-t border-[#1F2937] py-5 text-center text-sm text-gray-500">© 2026 عصمت أبو عرام (Esmat Abu Aram). جميع الحقوق محفوظة</div>
      </footer>
    </div>
  );
}
