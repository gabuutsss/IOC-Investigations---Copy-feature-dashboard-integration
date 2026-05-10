'use client';
import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import { 
  Trash2, RotateCcw, Trash, AlertTriangle, 
  Search, Loader2, Calendar, Link as LinkIcon 
} from 'lucide-react';
import Sidebar from '@/components/ui/Sidebar';
import Button from '@/components/ui/Button';
import { useTheme } from "@/components/Providers";
import DashboardHeader from "@/components/ui/DashboardHeader";
import SearchResultsModal from "@/components/ui/SearchResultsModal";

export default function TrashPage() {
  const { data: session } = useSession();
  const [links, setLinks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { theme, toggleTheme } = useTheme();
  const [sortOption, setSortOption] = useState('az');
  const [collections, setCollections] = useState([]);
  const [allLinks, setAllLinks] = useState([]);
 
  // Load sort preference on mount
  useEffect(() => {
    const savedSort = localStorage.getItem('vault_sort_preference');
    if (savedSort) setSortOption(savedSort);
  }, []);
 
  // Wrapper for setSortOption to persist to localStorage
  const handleSetSortOption = (val) => {
    setSortOption(val);
    localStorage.setItem('vault_sort_preference', val);
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  const fetchTrash = async () => {
    setIsLoading(true);
    try {
      const [trashRes, colsRes, linksRes] = await Promise.all([
        fetch('/api/links?isTrash=true'),
        fetch('/api/collections?hierarchical=true'),
        fetch('/api/links')
      ]);
      
      const [trashData, colsData, linksData] = await Promise.all([
        trashRes.json(),
        colsRes.json(),
        linksRes.json()
      ]);

      setLinks(Array.isArray(trashData) ? trashData : []);
      setCollections(Array.isArray(colsData) ? colsData : []);
      setAllLinks(Array.isArray(linksData) ? linksData : []);
    } catch (error) {
      console.error("Gagal mengambil data sampah:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async (id) => {
    try {
      const res = await fetch(`/api/links/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore' })
      });
      if (res.ok) fetchTrash();
    } catch (error) {
      alert("Gagal memulihkan aset");
    }
  };

  const handlePermanentDelete = async (id) => {
    if (!confirm("Hapus aset ini secara permanen? Tindakan ini tidak dapat dibatalkan.")) return;
    try {
      const res = await fetch(`/api/links/${id}?permanent=true`, { method: 'DELETE' });
      if (res.ok) fetchTrash();
    } catch (error) {
      alert("Gagal menghapus aset");
    }
  };

  const filteredLinks = links.filter(link => 
    link.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-screen bg-surface1 text-text1 overflow-hidden font-sans">
      <DashboardHeader 
        username={session?.user?.username}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortOption={sortOption}
        setSortOption={handleSetSortOption}
        hideFilter={true}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar 
          isSidebarOpen={isSidebarOpen} 
          setIsSidebarOpen={setIsSidebarOpen} 
          theme={theme}
          toggleTheme={toggleTheme}
          collections={collections}
          links={allLinks}
          onRefreshLinks={fetchTrash}
          onRefreshCollections={fetchTrash}
          onAddNewLink={() => {}}
          hideAddButton={true}
        />
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-black tracking-tight mb-2">Trash Bin</h1>
                <p className="text-text2 font-medium">Aset yang dihapus akan tersimpan di sini selama 20 hari.</p>
              </div>
              
              <div className="bg-surface2 px-4 py-2 rounded-2xl flex items-center gap-2 border border-surface4/10 shadow-sm">
                <AlertTriangle className="w-4 h-4 text-amber-500/80" />
                <span className="text-[10px] font-black uppercase tracking-widest text-text2">
                  Aset otomatis terhapus setelah 20 hari
                </span>
              </div>
            </div>
          </div>

          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-8">
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text2/50" />
                <input 
                  type="text" 
                  placeholder="Cari di tempat sampah..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface2 border border-surface4/20 rounded-2xl py-2.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all text-sm font-medium"
                />
              </div>

              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-brand mx-auto mb-4" />
                <p className="text-sm font-bold text-slate-400">Mencari data di tempat sampah...</p>
              </div>
            ) : filteredLinks.length === 0 ? (
              <div className="col-span-full py-20 text-center bg-surface2 rounded-[2rem] border-2 border-dashed border-surface4/20">
                <Trash2 className="w-12 h-12 text-text2/20 mx-auto mb-4" />
                <p className="text-sm font-bold text-text2">Tempat sampah kosong.</p>
              </div>
            ) : filteredLinks.map((link) => (
              <div key={link.id} className="bg-surface2 p-6 rounded-[2rem] border border-surface4/20 shadow-sm hover:shadow-md transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div 
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg ${!link.color?.startsWith('#') ? link.color : ''}`}
                    style={link.color?.startsWith('#') ? { backgroundColor: link.color } : {}}
                  >
                    {link.title.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleRestore(link.id)}
                      className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 hover:text-brand transition-colors"
                      title="Pulihkan"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handlePermanentDelete(link.id)}
                      className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 hover:text-red-500 transition-colors"
                      title="Hapus Permanen"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <h3 className="text-lg font-black tracking-tight mb-1 truncate">{link.title}</h3>
                <div className="flex items-center gap-1.5 text-slate-400 mb-4">
                  <LinkIcon className="w-3 h-3" />
                  <p className="text-xs font-medium truncate">{link.url}</p>
                </div>

                <div className="pt-4 border-t border-surface4/10 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-text2">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Dihapus: {new Date(link.deletedAt).toLocaleDateString()}
                  </div>
                  <div className="text-amber-500">
                    {Math.max(0, 20 - Math.floor((new Date() - new Date(link.deletedAt)) / (1000 * 60 * 60 * 24)))} Hari Tersisa
                  </div>
                </div>
              </div>
            ))}
                </div>
              </div>
            </div>
          </div>
        </main>

        <SearchResultsModal 
          isOpen={!!searchQuery}
          onClose={() => setSearchQuery("")}
          query={searchQuery}
          onRefresh={fetchTrash}
        />
      </div>
    </div>
  );
}
