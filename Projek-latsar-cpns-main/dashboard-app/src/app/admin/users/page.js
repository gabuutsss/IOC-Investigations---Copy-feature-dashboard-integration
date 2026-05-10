"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import { 
  Loader2, UserCheck, UserX, Trash2, Shield, User, Search, 
  CheckCircle2, XCircle, Clock, MoreVertical, ShieldAlert,
  ArrowLeft
} from 'lucide-react';
import { useTheme } from "@/components/Providers";
import { useRouter } from 'next/navigation';
import Sidebar from "@/components/ui/Sidebar";
import DashboardHeader from "@/components/ui/DashboardHeader";
import ConfirmDeleteModal from "@/components/ui/ConfirmDeleteModal";

export default function AdminUsersPage() {
  const { data: session, status } = useSession();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [collections, setCollections] = useState([]);
  const [links, setLinks] = useState([]);
  
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(null); // stores user ID being processed
  
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, user: null });

  // Access Control: Redirect if not ADMIN
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session.user.role !== 'ADMIN') {
      router.push('/dashboard');
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status === 'authenticated' && session.user.role === 'ADMIN') {
      fetchAdminData();
      fetchSidebarData();
    }
  }, [status, session]);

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

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        setUsers(await res.json());
      }
    } catch (e) { console.error(e); } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (userId, newStatus, newRole) => {
    setIsActionLoading(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, role: newRole })
      });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (e) { console.error(e); } finally {
      setIsActionLoading(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteModal.user) return;
    setIsActionLoading(deleteModal.user.id);
    try {
      const res = await fetch(`/api/admin/users/${deleteModal.user.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setDeleteModal({ isOpen: false, user: null });
        fetchAdminData();
      }
    } catch (e) { console.error(e); } finally {
      setIsActionLoading(null);
    }
  };

  const filteredUsers = users.filter(u => 
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (status === "loading" || !session || session.user.role !== 'ADMIN') {
    return (
      <div className="h-screen flex items-center justify-center bg-surface1">
        <Loader2 className="animate-spin text-brand w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-surface1 text-text1 transition-colors duration-500 overflow-hidden">
      <DashboardHeader 
        username={session?.user?.username}
        hideSearch={true}
        hideAddButton={true}
      />
      <div className="flex flex-1 overflow-hidden">
        {/* 1. SIDEBAR */}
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

        {/* 2. MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <h1 className="text-3xl font-black tracking-tight mb-2">User Management</h1>
            <p className="text-text2 font-medium">Kelola akun pengguna, hak akses, dan status keaktifan user dalam sistem.</p>
          </div>

          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text2 opacity-50" />
                  <input 
                    type="text"
                    placeholder="Cari user (nama, username, email)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-surface2 border border-surface4/20 rounded-2xl pl-11 pr-5 py-3.5 text-sm outline-none focus:ring-4 focus:ring-brand/5 focus:border-brand/50 transition-all"
                  />
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
             <div className="bg-surface2 p-6 rounded-[2rem] border border-surface4/10 flex items-center gap-5 shadow-sm">
                <div className="w-12 h-12 bg-brand/10 rounded-2xl flex items-center justify-center border border-brand/20">
                  <User className="w-6 h-6 text-brand" />
                </div>
                <div>
                  <p className="text-2xl font-black">{users.length}</p>
                  <p className="text-text2 text-xs font-medium uppercase tracking-widest opacity-60">Total Users</p>
                </div>
             </div>
             <div className="bg-surface2 p-6 rounded-[2rem] border border-surface4/10 flex items-center gap-5 shadow-sm">
                <div className="w-12 h-12 bg-surface1 rounded-2xl flex items-center justify-center border border-surface4/20">
                  <Clock className="w-6 h-6 text-amber-500/70" />
                </div>
                <div>
                  <p className="text-2xl font-black">{users.filter(u => u.status === 'PENDING').length}</p>
                  <p className="text-text2 text-xs font-medium uppercase tracking-widest opacity-60">Pending Approvals</p>
                </div>
             </div>
             <div className="bg-surface2 p-6 rounded-[2rem] border border-surface4/10 flex items-center gap-5 shadow-sm">
                <div className="w-12 h-12 bg-surface1 rounded-2xl flex items-center justify-center border border-surface4/20">
                  <ShieldAlert className="w-6 h-6 text-red-500/70" />
                </div>
                <div>
                  <p className="text-2xl font-black">{users.filter(u => u.status === 'SUSPENDED').length}</p>
                  <p className="text-text2 text-xs font-medium uppercase tracking-widest opacity-60">Suspended Users</p>
                </div>
             </div>
             <div className="bg-surface2 p-6 rounded-[2rem] border border-surface4/10 flex items-center gap-5 shadow-sm">
                <div className="w-12 h-12 bg-surface1 rounded-2xl flex items-center justify-center border border-surface4/20">
                  <UserCheck className="w-6 h-6 text-emerald-500/70" />
                </div>
                <div>
                  <p className="text-2xl font-black">{users.filter(u => u.status === 'ACTIVE').length}</p>
                  <p className="text-text2 text-xs font-medium uppercase tracking-widest opacity-60">Active Users</p>
                </div>
             </div>
          </div>

          {/* Users Table */}
          {/* Main Layout: Table & Note */}
          <div className="flex flex-col xl:flex-row gap-8 items-start">
            
            {/* Table Area (Left) */}
            <div className="flex-1 bg-surface2 rounded-[2.5rem] border border-surface4/10 shadow-xl overflow-hidden min-w-0 w-full">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface4/10 bg-surface1/50">
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-text2">User Detail</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-text2">Credentials</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-text2">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-text2">Role</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-text2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface4/5">
                  {isLoading ? (
                    <tr>
                      <td colSpan="5" className="px-8 py-20 text-center">
                        <Loader2 className="animate-spin text-brand w-8 h-8 mx-auto mb-3" />
                        <p className="text-sm font-bold text-text2 tracking-widest uppercase">Memuat Data User...</p>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-8 py-20 text-center text-text2">
                        <p className="font-medium">Tidak ada user yang ditemukan.</p>
                      </td>
                    </tr>
                  ) : filteredUsers.map(user => (
                    <tr key={user.id} className="hover:bg-surface1/30 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-11 h-11 bg-surface1 rounded-2xl flex items-center justify-center border border-surface4/20 font-black text-brand">
                            {user.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-black text-sm">{user.fullName}</p>
                            <p className="text-[10px] text-text2 font-medium opacity-60">Joined {new Date(user.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-0.5">
                          <p className="text-sm font-bold">@{user.username}</p>
                          <p className="text-xs text-text2 opacity-80">{user.email}</p>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        {user.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface1 text-amber-500/80 text-[9px] font-black uppercase tracking-widest rounded-full border border-amber-500/20">
                            <Clock className="w-2.5 h-2.5" /> Pending
                          </span>
                        )}
                        {user.status === 'ACTIVE' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface1 text-emerald-500/80 text-[9px] font-black uppercase tracking-widest rounded-full border border-emerald-500/20">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Active
                          </span>
                        )}
                        {user.status === 'SUSPENDED' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface1 text-red-500/80 text-[9px] font-black uppercase tracking-widest rounded-full border border-red-500/20">
                            <ShieldAlert className="w-2.5 h-2.5" /> Suspended
                          </span>
                        )}
                        {user.status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface1 text-slate-500/80 text-[9px] font-black uppercase tracking-widest rounded-full border border-surface4/20">
                            <XCircle className="w-2.5 h-2.5" /> Rejected
                          </span>
                        )}
                      </td>
                      <td className="px-8 py-6">
                         <select 
                            value={user.role}
                            onChange={(e) => handleUpdateUser(user.id, user.status, e.target.value)}
                            disabled={isActionLoading === user.id || user.id === session.user.id}
                            className="bg-surface1 border border-surface4/20 rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-brand/50 transition-all cursor-pointer disabled:opacity-50"
                         >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                         </select>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {user.status === 'PENDING' && (
                            <>
                              <button 
                                onClick={() => handleUpdateUser(user.id, 'ACTIVE', user.role)}
                                disabled={isActionLoading === user.id}
                                className="p-2 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-xl border border-emerald-500/20 transition-all shadow-sm"
                                title="Approve User"
                              >
                                <UserCheck className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleUpdateUser(user.id, 'REJECTED', user.role)}
                                disabled={isActionLoading === user.id}
                                className="p-2 bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white rounded-xl border border-red-500/20 transition-all shadow-sm"
                                title="Reject User"
                              >
                                <UserX className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          
                          {user.status !== 'PENDING' && (
                             <button 
                                onClick={() => handleUpdateUser(user.id, user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE', user.role)}
                                disabled={isActionLoading === user.id || user.id === session.user.id}
                                className={`p-2 rounded-xl border transition-all shadow-sm ${
                                   user.status === 'ACTIVE' 
                                   ? 'bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500 hover:text-white' 
                                   : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500 hover:text-white'
                                }`}
                                title={user.status === 'ACTIVE' ? 'Suspend User' : 'Re-activate User'}
                             >
                                {user.status === 'ACTIVE' ? <ShieldAlert className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                             </button>
                          )}

                          <button 
                            onClick={() => setDeleteModal({ isOpen: true, user })}
                            disabled={isActionLoading === user.id || user.id === session.user.id}
                            className="p-2 bg-surface1 text-text2 hover:bg-red-500 hover:text-white rounded-xl border border-surface4/20 transition-all shadow-sm disabled:opacity-30"
                            title="Delete Permanently"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {/* Admin Note (Right) */}
            <div className="w-full xl:w-80 p-7 bg-surface2 rounded-[2.5rem] border border-surface4/10 flex flex-col gap-5 shadow-sm flex-shrink-0 sticky top-32">
               <div className="w-12 h-12 bg-surface1 rounded-2xl border border-surface4/20 flex items-center justify-center shadow-inner">
                  <Shield className="w-6 h-6 text-brand" />
               </div>
               <div className="text-sm">
                  <p className="font-black text-text1 mb-2 tracking-tight text-lg">Administrative Note</p>
                  <p className="text-text2 leading-relaxed opacity-70 text-xs font-medium">
                    Gunakan panel ini dengan bijak. Memberikan role <b className="text-brand">ADMIN</b> akan memberikan hak akses penuh kepada user untuk mengelola sistem dan melihat seluruh aset terenkripsi jika diizinkan oleh kebijakan sistem.
                  </p>
               </div>
            </div>
          </div>
          </div>
        </div>
      </main>

      <ConfirmDeleteModal 
        isOpen={deleteModal.isOpen}
        title={`Hapus Permanen "${deleteModal.user?.fullName}"?`}
        description="Semua data, koleksi, dan link milik user ini akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan."
        isDeleting={isActionLoading === deleteModal.user?.id}
        onCancel={() => setDeleteModal({ isOpen: false, user: null })}
        onConfirm={handleDeleteUser}
      />
      </div>
    </div>
  );
}
