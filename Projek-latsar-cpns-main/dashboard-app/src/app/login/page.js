"use client";

import { useState, useRef } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, User, ShieldAlert, Loader2, ChevronRight, Fingerprint, Eye, EyeOff } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function LoginPage() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Custom Masking State
  const [isManualShow, setIsManualShow] = useState(false); 
  const [spillIndex, setSpillIndex] = useState(null); // Melacak indeks huruf mana yang boleh "spill"
  
  const timerRef = useRef(null);
  const router = useRouter();

  // Fungsi untuk merender password (Titik-titik vs Teks Asli)
  const getDisplayPassword = () => {
    if (isManualShow) return form.password; // Jika tombol mata aktif, tampilkan semua
    
    let display = "";
    for (let i = 0; i < form.password.length; i++) {
      if (i === spillIndex) {
        display += form.password[i]; // Tampilkan (spill) huruf pada indeks terakhir
      } else {
        display += "•"; // Sisanya wajib titik
      }
    }
    return display;
  };

  // Engine Pengetikan Password
  const handlePasswordChange = (e) => {
    const val = e.target.value;

    // Jika form dikosongkan
    if (val === "") {
      setForm({ ...form, password: "" });
      setSpillIndex(null);
      return;
    }

    // Jika tombol mata sedang menyala, ketik normal
    if (isManualShow) {
      setForm({ ...form, password: val });
      return;
    }

    // Jika user menggunakan Autofill (tidak ada titik di input)
    if (!val.includes("•")) {
      setForm({ ...form, password: val });
      setSpillIndex(val.length - 1);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSpillIndex(null), 400);
      return;
    }

    // Logika Ketik Normal
    const oldLen = form.password.length;
    const newLen = val.length;

    if (newLen > oldLen) {
      // 1. Kondisi Mengetik (Karakter Bertambah)
      // Buang titik-titiknya untuk mengambil huruf yang baru saja diketik
      const newChars = val.slice(oldLen); 
      const newPass = form.password + newChars;
      setForm({ ...form, password: newPass });

      // Spill huruf terakhir selama 400ms
      setSpillIndex(newPass.length - 1);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSpillIndex(null), 400);

    } else if (newLen < oldLen) {
      // 2. Kondisi Menghapus (Backspace)
      const newPass = form.password.slice(0, newLen);
      setForm({ ...form, password: newPass });
      
      // Saat dihapus, TIDAK BOLEH ada yang dispill
      setSpillIndex(null); 
      if (timerRef.current) clearTimeout(timerRef.current);
    }
  };

  // Toggle Tombol Mata
  const toggleManualShow = () => {
    setIsManualShow(!isManualShow);
    setSpillIndex(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await signIn("credentials", {
      username: form.username,
      password: form.password, // Data asli yang dikirim ke backend, bukan titik-titiknya
      redirect: false,
    });

    if (res.error) {
      setError("Otorisasi Gagal: Kredensial tidak valid.");
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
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
            <Fingerprint className="text-white w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-200 tracking-tight uppercase italic">
            Vault Access
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-2 font-bold uppercase tracking-[0.3em]">
            L1 SOC Command Center
          </p>
        </div>

        <div className="bg-white dark:bg-[#232b2b] border border-slate-200 dark:border-[#353839] rounded-[2.5rem] p-10 shadow-2xl shadow-slate-200/50 dark:shadow-none">
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-xs font-bold">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Identity Field */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 ml-1">
                Identity ID
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  required
                  autoComplete="off"
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl focus:ring-2 focus:ring-[#4E6778] outline-none transition-all text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600"
                  placeholder="Username"
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
            </div>

            {/* Custom Password Field */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 ml-1">
                Secure Key
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                
                {/* Perhatikan type="text" selalu aktif, karena yang dirender adalah hasil fungsi getDisplayPassword() */}
                <input
                  type="text" 
                  required
                  autoComplete="off"
                  value={getDisplayPassword()}
                  className="w-full pl-12 pr-14 py-4 bg-slate-50 dark:bg-surface4/20 border border-slate-200 dark:border-[#414a4c] rounded-2xl focus:ring-2 focus:ring-[#4E6778] outline-none transition-all text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 tracking-widest font-medium"
                  placeholder="••••••••"
                  onChange={handlePasswordChange}
                />
                
                <button
                  type="button"
                  onClick={toggleManualShow}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-[#4E6778] dark:hover:text-slate-500 transition-colors"
                >
                  {isManualShow ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full bg-[#4E6778] hover:bg-[#3b4d5a] text-white font-bold py-4 rounded-2xl shadow-lg shadow-slate-900/20 hover:shadow-slate-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Authorize Access 
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-10 text-sm text-slate-400 dark:text-slate-600 font-medium">
          Personel baru?{" "}
          <Link href="/register" className="text-[#4E6778] dark:text-slate-500 font-black hover:underline underline-offset-4 transition-all">
            Ajukan Enrollment
          </Link>
        </p>
      </div>
    </div>
  );
}