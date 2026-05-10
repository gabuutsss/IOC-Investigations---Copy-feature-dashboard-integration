"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import { 
  Loader2, User, Lock, ShieldCheck, Mail, ArrowLeft, Save, AlertCircle, CheckCircle2
} from 'lucide-react';
import { useTheme } from "@/components/Providers";
import { useRouter } from 'next/navigation';
import Sidebar from "@/components/ui/Sidebar";
import DashboardHeader from "@/components/ui/DashboardHeader";

export default function SettingsPage() {
  const { data: session, status } = useSession();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [collections, setCollections] = useState([]);
  const [links, setLinks] = useState([]);
  
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Add search and sort states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("az");

  // Sync sort preference
  useEffect(() => {
    const savedSort = localStorage.getItem('vault_sort_preference');
    if (savedSort) setSortOption(savedSort);
  }, []);

  const handleSetSortOption = (opt) => {
    setSortOption(opt);
    localStorage.setItem('vault_sort_preference', opt);
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSidebarData();
    }
  }, [status]);

  const fetchSidebarData = async () => {
    try {
      const [colRes, linkRes] = await Promise.all([
        fetch('/api/collections?hierarchical=true'),
        fetch('/api/links')
      ]);
      if (colRes.ok) setCollections(await colRes.json());
      if (linkRes.ok) setLinks(await linkRes.json());
    } catch (e) { console.error(e); }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Password baru tidak cocok!' });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password minimal 6 karakter!' });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: session.user.id,
          oldPassword,
          newPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: 'Password berhasil diperbarui!' });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setMessage({ type: 'error', text: data.error || 'Gagal memperbarui password.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Terjadi kesalahan koneksi.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || !session) {
    return (
      <div className="h-screen flex items-center justify-center bg-surface1">
        <Loader2 className="animate-spin text-brand w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-surface1 transition-colors duration-300">
      {/* 1. HEADER */}
      <DashboardHeader 
        username={session?.user?.username}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortOption={sortOption}
        setSortOption={handleSetSortOption}
        onAddNewLink={() => router.push('/dashboard')}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* 2. SIDEBAR */}
        <Sidebar 
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          theme={theme}
          toggleTheme={toggleTheme}
          collections={collections}
          links={links}
          onRefreshCollections={fetchSidebarData}
          onRefreshLinks={fetchSidebarData}
          onAddCollection={() => {}} 
          onRenameCollection={() => {}}
          onDeleteCollection={() => {}}
          onMoveUpCollection={() => {}}
          onMoveDownCollection={() => {}}
          onAddChildCollection={() => {}}
          onAddNewLink={() => router.push('/dashboard')}
        />

        {/* 3. MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-9">
              <div>
                <h1 className="text-4xl font-black text-text1 tracking-tight">Account Configuration</h1>
                <p className="text-text2 text-sm mt-2 font-medium">Kelola preferensi akun dan keamanan vault Anda.</p>
              </div>
            </div>
          </div>

          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
            
            {/* Left Column: Account Info */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-surface2 rounded-[2.5rem] p-8 border border-surface4/10 shadow-xl shadow-brand/5">
                <div className="w-20 h-20 bg-brand/10 rounded-3xl flex items-center justify-center mb-6 border-2 border-brand/20">
                  <User className="w-10 h-10 text-brand" />
                </div>
                <h2 className="text-xl font-black mb-1">{session.user.username}</h2>
                <p className="text-text2 text-sm font-medium mb-6 uppercase tracking-widest opacity-60">System {session.user.role || 'Member'}</p>
                
                <div className="space-y-4 pt-6 border-t border-surface4/10">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-surface1 rounded-xl">
                      <ShieldCheck className="w-4 h-4 text-brand" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-text2 opacity-50 tracking-wider">Status</p>
                      <p className="text-sm font-bold text-emerald-500">Active Account</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-surface1 rounded-xl">
                      <Mail className="w-4 h-4 text-brand" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-text2 opacity-50 tracking-wider">Access Role</p>
                      <p className="text-sm font-bold">{session.user.role === 'ADMIN' ? 'Super Admin' : 'Vault Owner'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Change Password */}
            <div className="lg:col-span-2">
              <div className="bg-surface2 rounded-[2.5rem] p-10 border border-surface4/10 shadow-xl shadow-brand/5">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/20">
                    <Lock className="w-6 h-6 text-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black">Security Update</h3>
                    <p className="text-text2 text-sm">Ganti password vault Anda secara berkala</p>
                  </div>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                  {message.text && (
                    <div className={`p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${
                      message.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                    }`}>
                      {message.type === 'error' ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> : <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
                      <p className="text-sm font-bold">{message.text}</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-text2 ml-1">Current Password</label>
                    <input 
                      type="password"
                      required
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      className="w-full bg-surface1 border border-surface4/20 rounded-2xl px-5 py-4 text-sm focus:border-brand/50 focus:ring-4 focus:ring-brand/5 outline-none transition-all"
                      placeholder="Masukkan password saat ini"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-text2 ml-1">New Password</label>
                      <input 
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-surface1 border border-surface4/20 rounded-2xl px-5 py-4 text-sm focus:border-brand/50 focus:ring-4 focus:ring-brand/5 outline-none transition-all"
                        placeholder="Minimal 6 karakter"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-text2 ml-1">Confirm New Password</label>
                      <input 
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-surface1 border border-surface4/20 rounded-2xl px-5 py-4 text-sm focus:border-brand/50 focus:ring-4 focus:ring-brand/5 outline-none transition-all"
                        placeholder="Ulangi password baru"
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit"
                      disabled={isLoading}
                      className="w-full md:w-auto bg-brand text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-lg shadow-brand/20"
                    >
                      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                      Update Vault Password
                    </button>
                  </div>
                </form>
              </div>

              {/* Security Note */}
              <div className="mt-8 p-6 bg-brand/5 rounded-3xl border border-brand/10 flex items-start gap-4">
                <div className="p-2 bg-brand/10 rounded-xl">
                  <ShieldCheck className="w-5 h-5 text-brand" />
                </div>
                <div className="text-sm">
                  <p className="font-bold mb-1">Security Recommendation</p>
                  <p className="text-text2 leading-relaxed opacity-80">Pastikan password Anda terdiri dari kombinasi huruf besar, huruf kecil, angka, dan simbol untuk perlindungan maksimal terhadap aset terenkripsi Anda.</p>
                </div>
              </div>
            </div>

              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
