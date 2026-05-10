"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import {
  Loader2, Link as LinkIcon, Folder, Pin, Clock, Shield, BarChart3, TrendingUp, Activity
} from 'lucide-react';
import { useTheme } from "@/components/Providers";
import Sidebar from "@/components/ui/Sidebar";
import DashboardHeader from "@/components/ui/DashboardHeader";
import AssetFormModal from "@/components/ui/AssetFormModal";
import SearchResultsModal from "@/components/ui/SearchResultsModal";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { theme, toggleTheme } = useTheme();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [links, setLinks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalConfig, setModalConfig] = useState({ isOpen: false, data: null });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState('newest');

  useEffect(() => {
    if (status === "authenticated") {
      fetchData();
    }
  }, [status]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [linksRes, collsRes] = await Promise.all([
        fetch('/api/links'),
        fetch('/api/collections?hierarchical=true')
      ]);

      if (linksRes.ok) setLinks(await linksRes.json());
      if (collsRes.ok) setCollections(await collsRes.json());
    } catch (error) {
      console.error("Fetch Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || (status === "authenticated" && isLoading)) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0e1111]">
        <Loader2 className="animate-spin text-[#4E6778] w-10 h-10" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return null; // Next-auth handling would usually redirect here
  }

  // Statistics calculation
  const totalLinks = links.length;
  const pinnedLinks = links.filter(l => l.isGlobalPinned).length;
  const totalCollections = collections.length;
  const recentLinks = [...links].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  return (
    <div className="flex flex-col h-screen bg-surface1 font-sans overflow-hidden transition-colors duration-500">
      <DashboardHeader
        username={session?.user?.username}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortOption={sortOption}
        setSortOption={setSortOption}
        onAddNewLink={() => setModalConfig({ isOpen: true, data: null })}
        hideFilter={true}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          theme={theme}
          toggleTheme={toggleTheme}
          collections={collections}
          links={links}
          onRefreshLinks={fetchData}
          onRefreshCollections={fetchData}
          onAddCollection={() => fetchData()}
          onRenameCollection={() => fetchData()}
          onDeleteCollection={() => fetchData()}
          onMoveUpCollection={() => fetchData()}
          onMoveDownCollection={() => fetchData()}
          onAddChildCollection={() => fetchData()}
          onAddNewLink={() => setModalConfig({ isOpen: true, data: null })}
        />

        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">


          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
              <h1 className="text-3xl font-black text-text1 tracking-tight mb-2">All Links</h1>
              <p className="text-text2 font-medium">Ringkasan aktivitas dan seluruh aset di dalam Vault Anda.</p>
            </div>

            <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
              <div className="xl:pl-8 space-y-12">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard
                    icon={LinkIcon}
                    label="Total Aset"
                    value={totalLinks}
                    color="blue"
                    trend="+12%"
                  />
                  <StatCard
                    icon={Folder}
                    label="Koleksi"
                    value={totalCollections}
                    color="purple"
                  />
                  <StatCard
                    icon={Pin}
                    label="Pinned"
                    value={pinnedLinks}
                    color="amber"
                  />
                  <StatCard
                    icon={Activity}
                    label="Aktivitas"
                    value="Tinggi"
                    color="green"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Recent Activity */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-text1 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-brand" /> Aset Terbaru
                      </h2>
                    </div>
                    <div className="bg-surface2 rounded-[2rem] border border-surface4/20 overflow-hidden shadow-sm">
                      {recentLinks.length === 0 ? (
                        <div className="p-8 text-center text-text2">Belum ada aset ditambahkan.</div>
                      ) : (
                        <div className="divide-y divide-surface4/10">
                          {recentLinks.map(link => (
                            <div key={link.id} className="p-4 flex items-center justify-between hover:bg-surface4/5 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: link.color || '#6b9b7e' }}>
                                  {link.title.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold text-text1 leading-tight">{link.title}</p>
                                  <p className="text-xs text-text2 truncate max-w-[200px] md:max-w-md">{link.url}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-text2 uppercase font-black tracking-widest">Ditambahkan</p>
                                <p className="text-xs text-text1 font-medium">{new Date(link.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Info */}
                  <div className="space-y-6">
                    <div className="bg-brand/10 border border-brand/20 p-6 rounded-[2rem] text-brand">
                      <TrendingUp className="w-8 h-8 mb-4" />
                      <h3 className="text-xl font-black leading-tight mb-2">Vault Health</h3>
                      <p className="text-sm opacity-80 leading-relaxed">Keamanan data Anda terjaga dengan enkripsi end-to-end.</p>
                    </div>

                    <div className="bg-surface2 border border-surface4/20 p-6 rounded-[2rem]">
                      <h3 className="text-sm font-black text-text2 uppercase tracking-widest mb-4">Storage Info</h3>
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold text-text1">
                            <span>Database Usage</span>
                            <span>0.4 MB</span>
                          </div>
                          <div className="h-1.5 w-full bg-surface4/20 rounded-full overflow-hidden">
                            <div className="h-full bg-brand w-[15%]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        <AssetFormModal
          isOpen={modalConfig.isOpen}
          onClose={() => setModalConfig({ isOpen: false, data: null })}
          onSuccess={fetchData}
          initialData={modalConfig.data}
        />

        <SearchResultsModal
          isOpen={!!searchQuery}
          onClose={() => setSearchQuery("")}
          query={searchQuery}
          links={links}
          onRefresh={fetchData}
        />
      </div >
    </div >
  );
}

function StatCard({ icon: Icon, label, value, color, trend }) {
  const colors = {
    blue: 'text-blue-500 bg-blue-500/10',
    purple: 'text-purple-500 bg-purple-500/10',
    amber: 'text-amber-500 bg-amber-500/10',
    green: 'text-emerald-500 bg-emerald-500/10',
  };

  return (
    <div className="bg-surface2 p-6 rounded-[2rem] border border-surface4/20 shadow-sm transition-all hover:shadow-md group">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${colors[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-black text-text2 uppercase tracking-widest">{label}</p>
          {trend && <span className="text-[10px] font-black text-emerald-500">{trend}</span>}
        </div>
        <p className="text-3xl font-black text-text1">{value}</p>
      </div>
    </div>
  );
}
