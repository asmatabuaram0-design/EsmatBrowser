"use client";
import { useState } from "react";
import { X, Mail, Lock, User, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import OctopusLogo from "./OctopusLogo";
import { PLANS, type PlanId } from "@/lib/store";

interface Props {
  mode: "login" | "signup" | null;
  initialPlan: PlanId;
  onClose: () => void;
  onSwitch: (mode: "login" | "signup") => void;
  onLoginSubmit: (email: string, password: string) => string | null;
  onSignupSubmit: (name: string, email: string, password: string, plan: PlanId) => string | null;
}

export default function AuthModals({ mode, initialPlan, onClose, onSwitch, onLoginSubmit, onSignupSubmit }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!mode) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (mode === "signup") {
      if (name.trim().length < 2) return setError("الاسم يجب أن يكون حرفين على الأقل");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("أدخل بريداً إلكترونياً صحيحاً");
      if (password.length < 6) return setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      if (password !== confirm) return setError("كلمتا المرور غير متطابقتين");
      setLoading(true);
      setTimeout(() => { const err = onSignupSubmit(name.trim(), email.trim().toLowerCase(), password, plan); setLoading(false); if (err) setError(err); }, 500);
    } else {
      if (!email || !password) return setError("أدخل البريد الإلكتروني وكلمة المرور");
      setLoading(true);
      setTimeout(() => { const err = onLoginSubmit(email.trim().toLowerCase(), password); setLoading(false); if (err) setError(err); }, 500);
    }
  };

  const inputCls = "w-full bg-[#0B0F19] border border-[#1F2937] rounded-xl py-3 pr-11 pl-4 text-sm placeholder:text-gray-600 transition";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div className="w-full max-w-md bg-[#111827] border border-[#1F2937] rounded-3xl p-7 max-h-[92vh] overflow-y-auto no-scrollbar animate-slideUp" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3"><OctopusLogo size={44} /><div><div className="font-black text-white text-lg">{mode === "signup" ? "إنشاء حساب جديد" : "تسجيل الدخول"}</div><div className="text-xs text-gray-500">منصة عصمت أبو عرام — مجاني بالكامل</div></div></div>
          <button onClick={onClose} className="p-2 rounded-lg border border-[#1F2937] hover:border-red-500/50 hover:text-red-400 transition"><X size={18} /></button>
        </div>

        {error && <div className="mt-5 flex items-center gap-2 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold"><AlertCircle size={18} className="shrink-0" />{error}</div>}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div className="relative">
              <User size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input value={name} onChange={e => setName(e.target.value)} placeholder="الاسم الكامل" className={inputCls} autoFocus />
            </div>
          )}
          <div className="relative">
            <Mail size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="البريد الإلكتروني" className={inputCls} dir="ltr" style={{ textAlign: "right" }} />
          </div>
          <div className="relative">
            <Lock size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور" className={inputCls} />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {mode === "signup" && (
            <div className="relative">
              <Lock size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input type={showPw ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور" className={inputCls} />
            </div>
          )}

          {mode === "signup" && (
            <div>
              <label className="text-sm font-bold text-gray-300 block mb-2">اختر باقتك المجانية</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(PLANS) as PlanId[]).map(id => (
                  <button type="button" key={id} onClick={() => setPlan(id)} className={`p-3 rounded-xl border text-center transition ${plan === id ? "border-[#1890FF] bg-[#1890FF]/10" : "border-[#1F2937] bg-[#0B0F19] hover:border-gray-600"}`}>
                    <div className="font-black text-sm text-white">{PLANS[id].name}</div>
                    <div className="text-[11px] text-[#1890FF] font-bold mt-0.5">$0 • {PLANS[id].limit} ملف</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button disabled={loading} className="w-full grad-blue py-3.5 rounded-xl font-black text-white disabled:opacity-60 hover:opacity-90 transition flex items-center justify-center gap-2">
            {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full spin" /> : <CheckCircle2 size={18} />}
            {mode === "signup" ? "إنشاء الحساب المجاني" : "تسجيل الدخول"}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-400">
          {mode === "signup" ? <>لديك حساب بالفعل؟ <button onClick={() => { onSwitch("login"); setError(""); }} className="text-[#1890FF] font-bold hover:underline">تسجيل الدخول</button></> : <>ليس لديك حساب؟ <button onClick={() => { onSwitch("signup"); setError(""); }} className="text-[#1890FF] font-bold hover:underline">إنشاء حساب مجاني</button></>}
        </div>
        <p className="mt-4 text-center text-[11px] text-gray-600">بياناتك محفوظة بأمان على جهازك — مجاني 100% بدون بطاقة ائتمان</p>
      </div>
    </div>
  );
}
