'use client';
import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import {
  Library, Plus, Search, Filter, Trash2,
  RefreshCcw, Download, Upload, MoreHorizontal,
  Globe, Shield, Lock, Eye, Check, X, Loader2, Edit2,
  Folder, FolderPlus, Layers, ArrowUpRight
} from 'lucide-react';
import Sidebar from '@/components/ui/Sidebar';
import AssetFormModal from '@/components/ui/AssetFormModal';
import MasterCollectionFormModal from '@/components/ui/MasterCollectionFormModal';
import LinkPickerModal from '@/components/ui/LinkPickerModal';
import Button from '@/components/ui/Button';
import { useTheme } from "@/components/Providers";
import DashboardHeader from "@/components/ui/DashboardHeader";

export default function AdminLibraryPage() {
  const { data: session } = useSession();
  const [links, setLinks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisibility, setFilterVisibility] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLink, setSelectedLink] = useState(null);

  const [searchQueryCol, setSearchQueryCol] = useState('');
  const [filterVisibilityCol, setFilterVisibilityCol] = useState('ALL');
  const [isColModalOpen, setIsColModalOpen] = useState(false);
  const [selectedCol, setSelectedCol] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Link Picker State
  const [pickerColId, setPickerColId] = useState(null);

  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    await Promise.all([fetchLinks(), fetchCollections()]);
    setIsLoading(false);
  };

  const fetchLinks = async () => {
    try {
      const res = await fetch('/api/links?isTemplate=true');
      const data = await res.json();
      setLinks(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Gagal mengambil data library:", error);
    }
  };

  const fetchCollections = async () => {
    try {
      const res = await fetch('/api/collections?isTemplate=true');
      const data = await res.json();
      setCollections(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Gagal mengambil data collection library:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus master aset ini? Link yang sudah di-clone user tidak akan terhapus, tapi tidak akan mendapatkan update lagi.")) return;
    try {
      const res = await fetch(`/api/links/${id}?permanent=true`, { method: 'DELETE' });
      if (res.ok) fetchLinks();
    } catch (error) {
      alert("Gagal menghapus aset");
    }
  };

  const handleDeleteCol = async (id) => {
    if (!confirm("Hapus master koleksi ini? Isi link di dalamnya tidak akan terhapus dari sistem, tapi paket ini tidak lagi tersedia untuk di-install.")) return;
    try {
      const res = await fetch(`/api/collections/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (error) {
      alert("Gagal menghapus koleksi");
    }
  };

  const handleAddExistingLink = async (linkId, collectionId) => {
    try {
      const res = await fetch(`/api/links/${linkId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_collection', collectionId })
      });
      if (res.ok) fetchCollections();
    } catch (e) { console.error(e); }
  };

  const handleBulkImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target.result);
        if (!Array.isArray(json)) throw new Error("Format JSON harus berupa array");

        let successCount = 0;
        for (const item of json) {
          const res = await fetch('/api/links', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...item, isTemplate: true })
          });
          if (res.ok) successCount++;
        }
        alert(`Berhasil mengimpor ${successCount} aset!`);
        fetchLinks();
      } catch (error) {
        alert("Gagal mengimpor file: " + error.message);
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsText(file);
  };

  const filteredLinks = links.filter(link => {
    const title = link.title || "";
    const url = link.url || "";
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      url.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterVisibility === 'ALL' || link.visibility === filterVisibility;
    return matchesSearch && matchesFilter;
  });

  const filteredCollections = collections.filter(col => {
    const matchesSearch = col.name.toLowerCase().includes(searchQueryCol.toLowerCase());
    const matchesFilter = filterVisibilityCol === 'ALL' || col.visibility === filterVisibilityCol;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="flex flex-col h-screen bg-surface1 text-text1 overflow-hidden font-sans">
      <DashboardHeader
        username={session?.user?.username}
        hideSearch={true}
        hideAddButton={true}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          theme={theme}
          toggleTheme={toggleTheme}
        />

        <main className="flex-1 overflow-y-auto custom-scrollbar relative">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <h1 className="text-3xl font-black tracking-tight mb-2">Preset Store Manager</h1>
            <p className="text-text2 font-medium">Kelola aset global yang dapat di-install oleh user.</p>
          </div>

          <div className="px-8 pb-32 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-12">

              {/* SECTION 1: ASET MASTER LIST */}
              <section>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <h2 className="text-2xl font-black tracking-tight">Aset Master List</h2>
                  <div className="flex gap-2">
                    <label className="cursor-pointer bg-surface2 px-4 py-2 rounded-2xl border border-surface4/20 text-xs font-bold text-text2 hover:text-brand transition-all flex items-center gap-2 shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-brand" /> Bulk JSON
                      <input type="file" accept=".json" onChange={handleBulkImport} className="hidden" disabled={isImporting} />
                    </label>
                    <Button onClick={() => { setSelectedLink(null); setIsModalOpen(true); }} className="rounded-2xl px-5 py-2.5 shadow-lg shadow-brand/20">
                      <Plus className="w-4 h-4 mr-2" /> Add Master Asset
                    </Button>
                  </div>
                </div>

                <div className="bg-surface2 rounded-[2.5rem] border border-surface4/10 shadow-xl overflow-hidden">
                  <div className="p-4 border-b border-surface4/10 flex flex-col md:flex-row gap-4 items-center justify-between bg-surface1/30">
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text2/40" />
                      <input
                        type="text"
                        placeholder="Cari judul atau URL..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-surface2 border border-surface4/10 rounded-xl pl-11 pr-4 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex bg-surface1 p-1 rounded-xl border border-surface4/10">
                        {['ALL', 'PUBLIC', 'MEMBER'].map(v => (
                          <button
                            key={v}
                            onClick={() => setFilterVisibility(v)}
                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black tracking-widest transition-all ${filterVisibility === v ? 'bg-brand text-white shadow-md' : 'text-text2 hover:text-text1'}`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      <span className="text-[10px] font-black text-text2/40 uppercase tracking-widest">{filteredLinks.length} ITEMS TOTAL</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-surface4/10 bg-surface1/50">
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Asset Title</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Visibility</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60 text-center">Stats</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Last Update</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface4/5">
                        {isLoading ? (
                          <tr><td colSpan="5" className="py-12 text-center text-text2/40 font-bold uppercase text-[10px] tracking-widest"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></td></tr>
                        ) : filteredLinks.length === 0 ? (
                          <tr><td colSpan="5" className="py-12 text-center text-text2/40 font-bold uppercase text-[10px] tracking-widest">Belum ada aset template.</td></tr>
                        ) : filteredLinks.map((link) => (
                          <tr key={link.id} className="hover:bg-surface1/30 transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm font-black text-lg ${!link.color?.startsWith('#') ? (link.color || 'bg-brand') : ''}`} style={link.color?.startsWith('#') ? { backgroundColor: link.color } : {}}>
                                  {link.title.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="text-sm font-black tracking-tight">{link.title}</p>
                                  <p className="text-[9px] font-bold text-text2 opacity-60 uppercase tracking-tighter">{link.url}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${link.visibility === 'PUBLIC' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                {link.visibility === 'PUBLIC' ? <Globe className="w-2.5 h-2.5" /> : <Shield className="w-2.5 h-2.5" />}
                                {link.visibility}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center gap-4">
                                <div className="text-center">
                                  <p className="text-xs font-black">{link._count?.clones || 0}</p>
                                  <p className="text-[9px] font-bold text-text2/40 uppercase tracking-widest">Installs</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-xs font-black">{link.clicks || 0}</p>
                                  <p className="text-[9px] font-bold text-text2/40 uppercase tracking-widest">Clicks</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-[11px] font-black text-text2">{new Date(link.updatedAt).toLocaleDateString()}</p>
                              <p className="text-[9px] font-bold text-text2/40">{new Date(link.updatedAt).toLocaleTimeString()}</p>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setSelectedLink(link); setIsModalOpen(true); }} className="p-2 hover:bg-brand/10 text-text2/40 hover:text-brand rounded-xl transition-all">
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(link.id)} className="p-2 hover:bg-red-500/10 text-text2/40 hover:text-red-500 rounded-xl transition-all">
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
              </section>

              {/* SECTION 2: COLLECTION MASTER LIST */}
              <section>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <h2 className="text-2xl font-black tracking-tight">Collection Master List</h2>
                  <div className="flex gap-2">
                    <label className="cursor-pointer bg-surface2 px-4 py-2 rounded-2xl border border-surface4/20 text-xs font-bold text-text2 hover:text-brand transition-all flex items-center gap-2 shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-brand" /> Bulk JSON
                      <input type="file" accept=".json" className="hidden" />
                    </label>
                    <Button onClick={() => { setSelectedCol(null); setIsColModalOpen(true); }} className="rounded-2xl px-5 py-2.5 shadow-lg shadow-brand/20 bg-surface3 border border-surface4/20 text-text1 hover:bg-surface4/20">
                      <Plus className="w-4 h-4 mr-2" /> Add Master <span className="lowercase font-bold italic ml-0.5">koleksi</span>
                    </Button>
                  </div>
                </div>

                <div className="bg-surface2 rounded-[2.5rem] border border-surface4/10 shadow-xl overflow-hidden">
                  <div className="p-4 border-b border-surface4/10 flex flex-col md:flex-row gap-4 items-center justify-between bg-surface1/30">
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text2/40" />
                      <input
                        type="text"
                        placeholder="Cari judul atau URL..."
                        value={searchQueryCol}
                        onChange={(e) => setSearchQueryCol(e.target.value)}
                        className="w-full bg-surface2 border border-surface4/10 rounded-xl pl-11 pr-4 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex bg-surface1 p-1 rounded-xl border border-surface4/10">
                        {['ALL', 'PUBLIC', 'MEMBER'].map(v => (
                          <button
                            key={v}
                            onClick={() => setFilterVisibilityCol(v)}
                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black tracking-widest transition-all ${filterVisibilityCol === v ? 'bg-brand text-white shadow-md' : 'text-text2 hover:text-text1'}`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      <span className="text-[10px] font-black text-text2/40 uppercase tracking-widest">{filteredCollections.length} ITEMS TOTAL</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-surface4/10 bg-surface1/50">
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Asset Title</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Visibility</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Aset</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Kategori</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60">Last Update</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text2/60 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface4/5">
                        {isLoading ? (
                          <tr><td colSpan="6" className="py-12 text-center text-text2/40 font-bold uppercase text-[10px] tracking-widest"><Loader2 className="w-6 h-6 animate-spin mx-auto text-brand" /></td></tr>
                        ) : filteredCollections.length === 0 ? (
                          <tr><td colSpan="6" className="py-12 text-center text-text2/40 font-bold uppercase text-[10px] tracking-widest">Belum ada koleksi template.</td></tr>
                        ) : filteredCollections.map((col) => (
                          <tr key={col.id} className="hover:bg-surface1/30 transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-surface1 rounded-xl flex items-center justify-center text-brand border border-surface4/20 shadow-sm">
                                  <Folder className="w-5 h-5" />
                                </div>
                                <div>
                                  <p className="text-sm font-black tracking-tight">{col.name}</p>
                                  <p className="text-[9px] font-bold text-text2 opacity-60 uppercase">{col.type}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${col.visibility === 'PUBLIC' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                {col.visibility === 'PUBLIC' ? <Globe className="w-2.5 h-2.5" /> : <Shield className="w-2.5 h-2.5" />}
                                {col.visibility}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                {col.links?.slice(0, 3).map(link => (
                                  <div key={link.id} className={`w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-black ${!link.color?.startsWith('#') ? (link.color || 'bg-brand') : ''}`} style={link.color?.startsWith('#') ? { backgroundColor: link.color } : {}}>
                                    {link.title.charAt(0)}
                                  </div>
                                ))}
                                {col._count?.links > 3 && (
                                  <span className="text-[10px] font-bold text-text2/60">+{col._count.links - 3}</span>
                                )}
                                <button
                                  onClick={() => setPickerColId(col.id)}
                                  className="w-7 h-7 rounded-lg bg-surface3 flex items-center justify-center text-text2 hover:bg-brand hover:text-white transition-all shadow-sm border border-surface4/10"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm font-black text-text1">{col.parent?.name || col.type === 'CATEGORY' ? 'Self' : '-'}</p>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-[11px] font-black text-text2">{new Date(col.updatedAt).toLocaleDateString()}</p>
                              <p className="text-[9px] font-bold text-text2/40">{new Date(col.updatedAt).toLocaleTimeString()}</p>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setSelectedCol(col); setIsColModalOpen(true); }} className="p-2 hover:bg-brand/10 text-text2/40 hover:text-brand rounded-xl transition-all">
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteCol(col.id)} className="p-2 hover:bg-red-500/10 text-text2/40 hover:text-red-500 rounded-xl transition-all">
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
              </section>

            </div>
          </div>
        </main>

        <AssetFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialData={selectedLink}
          isMasterMode={true}
          onSuccess={() => {
            setIsModalOpen(false);
            fetchLinks();
          }}
        />

        <MasterCollectionFormModal
          isOpen={isColModalOpen}
          onClose={() => setIsColModalOpen(false)}
          initialData={selectedCol}
          onSuccess={() => {
            setIsColModalOpen(false);
            fetchCollections();
          }}
        />

        <LinkPickerModal
          isOpen={!!pickerColId}
          onClose={() => setPickerColId(null)}
          collectionId={pickerColId}
          allLinks={links}
          onAddExistingLink={handleAddExistingLink}
          onAddNewLink={() => { setPickerColId(null); setIsModalOpen(true); }}
        />
      </div>
    </div>
  );
}
