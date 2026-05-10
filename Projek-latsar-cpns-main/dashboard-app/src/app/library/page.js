'use client';
import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import { 
  Library, Search, Globe, Shield, 
  Download, Check, Loader2, Info, ArrowUpRight,
  Folder, Layers, ChevronRight
} from 'lucide-react';
import Sidebar from '@/components/ui/Sidebar';
import Button from '@/components/ui/Button';
import { useTheme } from "@/components/Providers";
import DashboardHeader from "@/components/ui/DashboardHeader";
import SearchResultsModal from "@/components/ui/SearchResultsModal";

export default function UserLibraryPage() {
  const { data: session } = useSession();
  const [links, setLinks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [installingId, setInstallingId] = useState(null);
  const [installingColId, setInstallingColId] = useState(null);
  const [activeTab, setActiveTab] = useState('assets'); // 'assets' or 'packages'
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { theme, toggleTheme } = useTheme();
  const [sortOption, setSortOption] = useState('az');
  const [vaultCollections, setVaultCollections] = useState([]);
  const [vaultLinks, setVaultLinks] = useState([]);
 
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
    fetchLibrary();
  }, []);

  const fetchLibrary = async () => {
    setIsLoading(true);
    try {
      const [linksRes, colsRes, vColsRes, vLinksRes] = await Promise.all([
        fetch('/api/links?isTemplate=true'),
        fetch('/api/collections?isTemplate=true'),
        fetch('/api/collections?hierarchical=true'),
        fetch('/api/links')
      ]);
      
      const [linksData, colsData, vColsData, vLinksData] = await Promise.all([
        linksRes.json(),
        colsRes.json(),
        vColsRes.json(),
        vLinksRes.json()
      ]);
      
      setLinks(Array.isArray(linksData) ? linksData : []);
      setCollections(Array.isArray(colsData) ? colsData : []);
      setVaultCollections(Array.isArray(vColsData) ? vColsData : []);
      setVaultLinks(Array.isArray(vLinksData) ? vLinksData : []);
    } catch (error) {
      console.error("Gagal mengambil data library:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInstall = async (id) => {
    setInstallingId(id);
    try {
      const res = await fetch('/api/library/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterLinkId: id })
      });
      const result = await res.json();
      if (res.ok) {
        alert("Berhasil ditambahkan ke Vault Anda!");
      } else {
        alert(result.error || "Gagal meng-install aset");
      }
    } catch (error) {
      alert("Terjadi kesalahan jaringan");
    } finally {
      setInstallingId(null);
    }
  };

  const handleInstallPackage = async (id) => {
    setInstallingColId(id);
    try {
      const res = await fetch('/api/library/install-collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterCollectionId: id })
      });
      const result = await res.json();
      if (res.ok) {
        alert("Paket koleksi berhasil ditambahkan ke Vault Anda!");
      } else {
        alert(result.error || "Gagal meng-install paket");
      }
    } catch (error) {
      alert("Terjadi kesalahan jaringan");
    } finally {
      setInstallingColId(null);
    }
  };

  const getHostname = (url) => {
    try {
      if (!url) return '';
      const normalizedUrl = url.includes('://') ? url : `https://${url}`;
      return new URL(normalizedUrl).hostname;
    } catch (e) {
      return url;
    }
  };

  const filteredLinks = links.filter(link => 
    link.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    link.tags.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCollections = collections.filter(col => 
    col.name.toLowerCase().includes(searchQuery.toLowerCase())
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
          collections={vaultCollections}
          links={vaultLinks}
          onRefreshLinks={fetchLibrary}
          onRefreshCollections={fetchLibrary}
          onAddNewLink={() => {}} // Template store shouldn't allow adding new link from here? Or maybe redirect?
          hideAddButton={true}
        />
      
      <main className="flex-1 overflow-y-auto custom-scrollbar relative">
        <div className="p-8 max-w-[1600px] mx-auto w-full">
          <div className="pb-4 flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-black tracking-tight mb-2">Preset Store</h1>
            <p className="text-text2 font-medium">Koleksi aset & paket global untuk memudahkan pekerjaan Anda.</p>
          </div>
          
          <div className="flex bg-surface2 p-1 rounded-2xl border border-surface4/20">
            <button 
              onClick={() => setActiveTab('assets')}
              className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'assets' ? 'bg-brand text-white shadow-lg' : 'text-text2 hover:text-text1'}`}
            >
              Assets
            </button>
            <button 
              onClick={() => setActiveTab('packages')}
              className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'packages' ? 'bg-brand text-white shadow-lg' : 'text-text2 hover:text-text1'}`}
            >
              Packages
            </button>
          </div>
        </div>

        <div className="px-8 py-4">
          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text2/50" />
            <input 
              type="text" 
              placeholder={activeTab === 'assets' ? "Cari aset atau tool..." : "Cari paket koleksi..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface2 border border-surface4/20 rounded-[1.5rem] py-3.5 pl-14 pr-6 outline-none focus:ring-4 focus:ring-brand/10 focus:border-brand transition-all text-sm font-bold shadow-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto px-8 pt-6 pb-8 mt-4 custom-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-brand mb-4" />
              <p className="text-sm font-bold text-text2">Menghubungkan ke Preset Store...</p>
            </div>
          ) : activeTab === 'assets' ? (
            // GRID ASSETS
            filteredLinks.length === 0 ? (
              <div className="text-center py-20 bg-surface2 rounded-[3rem] border border-surface4/20 shadow-sm">
                <Library className="w-16 h-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
                <p className="text-lg font-black text-slate-400 uppercase tracking-widest">Aset tidak ditemukan.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pt-6">
                {filteredLinks.map((link) => (
                  <div key={link.id} className="bg-surface2 rounded-[2.5rem] border border-surface4/20 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col group">
                    <div className="flex justify-between items-start mb-6">
                      <div 
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl font-black shadow-lg ${!link.color?.startsWith('#') ? (link.color || 'bg-brand') : ''}`}
                        style={link.color?.startsWith('#') ? { backgroundColor: link.color } : {}}
                      >
                        {link.title.charAt(0).toUpperCase()}
                      </div>
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                        link.visibility === 'PUBLIC' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'
                      }`}>
                        {link.visibility === 'PUBLIC' ? <Globe className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                        {link.visibility}
                      </div>
                    </div>

                    <div className="flex-1">
                      <h3 className="text-xl font-black tracking-tight mb-2 group-hover:text-brand transition-colors">{link.title}</h3>
                      <div className="flex gap-2 mb-4 overflow-hidden flex-wrap">
                        {link.tags?.split(',').filter(t => t.trim()).map(tag => (
                          <span key={tag} className="text-[9px] font-bold bg-surface3 px-2.5 py-1 rounded-lg text-text2 uppercase tracking-tight">
                            #{tag.trim()}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs font-medium text-text2 mb-6 flex items-center gap-1.5">
                        <ArrowUpRight className="w-3 h-3" /> 
                        <a 
                          href={link.url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          onClick={() => fetch(`/api/links/${link.id}/click`, { method: 'POST' }).catch(() => {})}
                          className="hover:text-brand hover:underline transition-colors"
                        >
                          {getHostname(link.url)}
                        </a>
                      </p>
                    </div>

                    <Button 
                      variant={installingId === link.id ? 'secondary' : 'primary'}
                      className="w-full py-4 rounded-2xl shadow-lg shadow-brand/10"
                      onClick={() => handleInstall(link.id)}
                      disabled={installingId === link.id}
                    >
                      {installingId === link.id ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Download className="w-4 h-4 mr-2" />
                      )}
                      {installingId === link.id ? "Installing..." : "Install to My Vault"}
                    </Button>
                  </div>
                ))}
              </div>
            )
          ) : (
            // GRID PACKAGES (COLLECTIONS)
            filteredCollections.length === 0 ? (
              <div className="text-center py-20 bg-surface2 rounded-[3rem] border border-surface4/20 shadow-sm">
                <Folder className="w-16 h-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
                <p className="text-lg font-black text-slate-400 uppercase tracking-widest">Paket tidak ditemukan.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 pt-6">
                {filteredCollections.map((col) => (
                  <div key={col.id} className="relative bg-surface2 rounded-[3rem] border border-surface4/20 shadow-sm hover:shadow-2xl transition-all duration-500 p-8 group flex flex-col">
                    {/* Badge Category */}
                    {col.parent && (
                      <div className="absolute top-0 -translate-y-1/2 left-8 px-4 py-1.5 bg-brand text-white text-[10px] font-black rounded-full shadow-lg z-10 uppercase tracking-widest">
                        {col.parent.name}
                      </div>
                    )}

                    <div className="flex justify-between items-start mb-8 pt-2">
                      <div className="w-16 h-16 bg-surface1 rounded-[1.5rem] border border-surface4/20 flex items-center justify-center text-brand shadow-inner group-hover:scale-110 transition-transform duration-300">
                        <Layers className="w-8 h-8" />
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-text2 uppercase tracking-widest">Package</p>
                        <p className="text-xs font-bold text-brand">{col._count?.links || 0} Assets</p>
                      </div>
                    </div>

                    <div className="flex-1">
                      <h3 className="text-2xl font-black tracking-tight mb-4 group-hover:text-brand transition-colors">{col.name}</h3>
                      
                      <div className="space-y-3 mb-8">
                        <p className="text-[10px] font-black text-text2/40 uppercase tracking-widest">Preview Assets:</p>
                        <div className="flex flex-wrap gap-2">
                          {col.links?.slice(0, 5).map(link => (
                            <div key={link.id} title={link.title} className={`w-8 h-8 rounded-xl flex items-center justify-center text-white text-[10px] font-black shadow-sm ${!link.color?.startsWith('#') ? (link.color || 'bg-brand') : ''}`} style={link.color?.startsWith('#') ? { backgroundColor: link.color } : {}}>
                              {link.title.charAt(0)}
                            </div>
                          ))}
                          {col._count?.links > 5 && (
                            <div className="w-8 h-8 rounded-xl bg-surface3 flex items-center justify-center text-[10px] font-black text-text2 border border-surface4/20">
                              +{col._count.links - 5}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button 
                      variant={installingColId === col.id ? 'secondary' : 'primary'}
                      className="w-full py-5 rounded-[1.5rem] shadow-xl shadow-brand/20 bg-gradient-to-r from-brand to-brand/80"
                      onClick={() => handleInstallPackage(col.id)}
                      disabled={installingColId === col.id}
                    >
                      {installingColId === col.id ? (
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      ) : (
                        <Folder className="w-5 h-5 mr-2" />
                      )}
                      {installingColId === col.id ? "Adding Package..." : "Add Package to Vault"}
                    </Button>
                  </div>
                ))}
              </div>
            )
          )}
          </div>
        </div>
      </main>
      <SearchResultsModal 
        isOpen={!!searchQuery}
        onClose={() => setSearchQuery("")}
        query={searchQuery}
        onRefresh={fetchLibrary}
      />
      </div>
    </div>
  );
}
