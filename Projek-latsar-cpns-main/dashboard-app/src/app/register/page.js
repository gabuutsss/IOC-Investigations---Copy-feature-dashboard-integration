"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserPlus, Mail, User, Lock, Loader2, CheckCircle2, ShieldAlert, ArrowLeft, Eye, EyeOff } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: "", email: "", username: "", password: "" });
  const [status, setStatus] = useState({ type: "", msg: "" });
  const [loading, setLoading] = useState(false);
  
  // State untuk kontrol visibilitas password
  const [isManualShow, setIsManualShow] = useState(false); 
  const [spillIndex, setSpillIndex] = useState(null); 
  
  const timerRef = useRef(null);
  const router = useRouter();

  // Logika Render Password (Karakter Tunggal vs Titik)
  const getDisplayPassword = () => {
    if (isManualShow) return form.password;
    
    let display = "";
    for (let i = 0; i < form.password.length; i++) {
      if (i === spillIndex) {
        display += form.password[i];
      } else {
        display += "•";
      }
    }
    return display;
  };

  // Engine Pengetikan Password (Fix Double Character & Backspace Protection)
  const handlePasswordChange = (e) => {
    const val = e.target.value;

    if (val === "") {
      setForm({ ...form, password: "" });
      setSpillIndex(null);
      return;
    }

    if (isManualShow) {
      setForm({ ...form, password: val });
      return;
    }

    const oldLen = form.password.length;
    const newLen = val.length;

    if (newLen > oldLen) {
      // Menambah Karakter: Ambil hanya selisihnya
      const newChars = val.slice(oldLen); 
      const newPass = form.password + newChars;
      setForm({ ...form, password: newPass });

      // Efek Spill 400ms hanya pada huruf terakhir
      setSpillIndex(newPass.length - 1);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSpillIndex(null), 400);

    } else if (newLen < oldLen) {
      // Menghapus: Langsung sembunyikan semua (tidak ada spill)
      const newPass = form.password.slice(0, newLen);
      setForm({ ...form, password: newPass });
      
      setSpillIndex(null); 
      if (timerRef.current) clearTimeout(timerRef.current);
    }
  };

  const toggleManualShow = () => {
    setIsManualShow(!isManualShow);
    setSpillIndex(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", msg: "" });

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus({ type: "success", msg: "Enrollment Berhasil! Mohon tunggu verifikasi oleh L1 SOC Admin." });
        setTimeout(() => router.push("/login"), 4000);
      } else {
        setStatus({ type: "error", msg: data.error || "Gagal melakukan registrasi." });
      }
    } catch (err) {
      setStatus({ type: "error", msg: "Kesalahan jaringan: Gagal terhubung ke server." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0e1111] flex flex-col items-center justify-center p-4 transition-colors duration-500">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <div className="bg-[#4E6778] w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-slate-900/20">
            <UserPlus className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-200 tracking-widest italic uppercase">New Enrollment</h1>
          <div className="h-1 w-12 bg-[#4E6778] mx-auto mt-2 rounded-full"></div>
        </div>

        <div className="bg-white dark:bg-[#232b2b] border border-slate-200 dark:border-[#353839] rounded-[2.5rem] p-10 shadow-2xl shadow-slate-200/50 dark:shadow-none transition-all duration-500">
          {status.msg && (
            <div className={`mb-6 p-4 rounded-2xl flex items-start gap-3 text-xs font-bold border transition-all ${
              status.type === "success" 
                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
                : "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400"
            }`}>
              {status.type === "success" ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <ShieldAlert className="w-5 h-5 flex-shrink-0" />}
              <p className="leading-relaxed">{status.msg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                <input 
                  type="text" 
                  required 
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl text-slate-900 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#4E6778] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600" 
                  placeholder="Nama Lengkap" 
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })} 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Official Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-4 h-4" />
                  <input 
                    type="email" 
                    required 
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl text-sm text-slate-900 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#4E6778] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600" 
                    placeholder="Email" 
                    onChange={(e) => setForm({ ...form, email: e.target.value })} 
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Username</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-4 h-4" />
                  <input 
                    type="text" 
                    required 
                    className="w-full pl-10 pr-4 py-3.5 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl text-sm text-slate-900 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#4E6778] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600" 
                    placeholder="UserID" 
                    onChange={(e) => setForm({ ...form, username: e.target.value })} 
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Master Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                <input 
                  type="text"
                  required 
                  value={getDisplayPassword()}
                  className="w-full pl-12 pr-12 py-3.5 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl text-slate-900 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#4E6778] transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600 tracking-widest font-medium" 
                  placeholder="••••••••" 
                  onChange={handlePasswordChange} 
                />
                <button
                  type="button"
                  onClick={toggleManualShow}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-[#4E6778] dark:hover:text-slate-500 transition-colors"
                >
                  {isManualShow ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4E6778] hover:bg-[#3b4d5a] text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shadow-lg shadow-slate-900/20 hover:scale-[1.02] active:scale-[0.98] duration-300"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Request Enrollment"}
            </button>
          </form>
        </div>

        <div className="mt-10 flex justify-center">
          <Link href="/login" className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-600 font-bold hover:text-[#4E6778] dark:hover:text-slate-500 transition-all group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Kembali ke Otorisasi Login
          </Link>
        </div>
      </div>
    </div>
  );
}