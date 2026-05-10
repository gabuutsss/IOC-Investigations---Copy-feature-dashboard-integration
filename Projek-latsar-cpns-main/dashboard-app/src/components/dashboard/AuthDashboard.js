"use client";

import React, { useState, useEffect } from 'react';
import { signOut } from "next-auth/react";
import {
  Loader2, Plus
} from 'lucide-react';
import { useTheme } from "@/components/Providers";

import Logo from "@/components/ui/Logo";
import SearchBar from "@/components/ui/SearchBar";
import DashboardHeader from "@/components/ui/DashboardHeader";
import Button from "@/components/ui/Button";
import NewAssetCard from "@/components/ui/NewAssetCard";
import AssetFormModal from "@/components/ui/AssetFormModal";
import AssetDetailModal from "@/components/ui/AssetDetailModal";

import Sidebar from "@/components/ui/Sidebar";

export default function AuthDashboard({ session }) {
  const { theme, toggleTheme } = useTheme();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [modalConfig, setModalConfig] = useState({ isOpen: false, data: null });
  const [detailModalConfig, setDetailModalConfig] = useState({ isOpen: false, linkData: null });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState('az');
 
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

  const [links, setLinks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLinks = async (background = false) => {
    if (!background) setIsLoading(true);
    try {
      const res = await fetch('/api/links');
      if (res.ok) {
        const data = await res.json();
        setLinks(data);
      }
    } catch (error) {
      console.error("Sync Error:", error);
    } finally {
      if (!background) setIsLoading(false);
    }
  };

  // Refresh data lalu update linkData di modal agar tetap terbuka dengan data baru
  const refreshAndKeepModal = async () => {
    try {
      const res = await fetch('/api/links');
      if (res.ok) {
        const data = await res.json();
        setLinks(data);
        // Update linkData di modal yang sedang terbuka
        setDetailModalConfig(prev => {
          if (!prev.isOpen || !prev.linkData) return prev;
          const updated = data.find(l => l.id === prev.linkData.id);
          return updated ? { ...prev, linkData: updated } : prev;
        });
      }
    } catch (error) {
      console.error("Refresh Error:", error);
    }
  };

  const fetchCollections = async (background = false) => {
    try {
      const res = await fetch('/api/collections?hierarchical=true');
      if (res.ok) {
        const data = await res.json();
        setCollections(data);
      }
    } catch (error) {
      console.error("Fetch collections error:", error);
    }
  };

  const handleAddCollection = async (name) => {
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type: 'GROUP' })
      });
      if (res.ok) fetchCollections(true);
    } catch (error) { console.error(error); }
  };

  const handleAddChild = async (parentId, childName) => {
    try {
      await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: childName, type: 'GROUP', parentId })
      });
      fetchCollections(true);
    } catch (e) { console.error(e); }
  };

  const handleRenameCollection = async (id, name) => {
    try {
      await fetch(`/api/collections/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      fetchCollections(true);
    } catch (e) { console.error(e); }
  };

  const handleDeleteCollectionAPI = async (id) => {
    await fetch(`/api/collections/${id}`, { method: 'DELETE' });
  };

  const handleMoveUpCollection = async (id) => {
    try {
      await fetch(`/api/collections/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'move_up' })
      });
      fetchCollections(true);
    } catch (e) { console.error(e); }
  };

  const handleMoveDownCollection = async (id) => {
    try {
      await fetch(`/api/collections/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'move_down' })
      });
      fetchCollections(true);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchLinks();
    fetchCollections();
  }, []);

  return (
    <div className="flex flex-col h-screen bg-surface1 font-sans">
      <DashboardHeader
        username={session?.user?.username}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortOption={sortOption}
        setSortOption={handleSetSortOption}
        onAddNewLink={() => setModalConfig({ isOpen: true, data: null })}
      />

      <div className="flex flex-1 overflow-hidden">

        {/* 1. SIDEBAR KIRI (Sekarang Terenkapsulasi) */}
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          theme={theme}
          toggleTheme={toggleTheme}
          collections={collections}
          links={links}
          onRefreshLinks={() => fetchLinks(true)}
          onRefreshCollections={() => fetchCollections(true)}
          onAddCollection={handleAddCollection}
          onRenameCollection={handleRenameCollection}
          onDeleteCollection={handleDeleteCollectionAPI}
          onMoveUpCollection={handleMoveUpCollection}
          onMoveDownCollection={handleMoveDownCollection}
          onAddChildCollection={handleAddChild}
          onAddNewLink={(collectionId) => setModalConfig({ isOpen: true, data: { collectionId } })}
        />

        {/* 2. MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto">

          {/* Page Header */}
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <h1 className="text-3xl font-black text-text1 tracking-tight mb-2">All Links</h1>
            <p className="text-text2 font-medium">Ringkasan aktivitas dan seluruh aset di dalam Vault Anda.</p>
          </div>

          {/* Content Body */}
          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-12">
              <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6 ml-1">Secure Vault Assets</h3>

              <div className="columns-[350px] gap-9">
              {isLoading ? (
                <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400">
                  <Loader2 className="animate-spin w-10 h-10 mb-3 text-[#4E6778]" />
                  <p className="text-sm font-bold tracking-widest uppercase">Mendekripsi Data...</p>
                </div>
              ) : links.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white dark:bg-[#232b2b] rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-[#353839] text-slate-400">
                  <p className="font-medium">Vault kosong. Klik "New Asset" untuk memasukkan kredensial perdana Anda.</p>
                </div>
              ) : (
                links
                  .filter(link => link.title.toLowerCase().includes(searchQuery.toLowerCase()))
                  .sort((a, b) => {
                    // Prioritas 1: Pin (Hanya Global Pin untuk All Links)
                    const aPinned = a.isGlobalPinned;
                    const bPinned = b.isGlobalPinned;
                    if (aPinned && !bPinned) return -1;
                    if (!aPinned && bPinned) return 1;

                    // Prioritas 2: Relevansi Pencarian (jika sedang mencari)
                    if (searchQuery.trim() !== "") {
                      const aTitle = a.title.toLowerCase();
                      const bTitle = b.title.toLowerCase();
                      const query = searchQuery.toLowerCase();

                      const aStarts = aTitle.startsWith(query);
                      const bStarts = bTitle.startsWith(query);

                      if (aStarts && !bStarts) return -1;
                      if (!aStarts && bStarts) return 1;
                    }

                    // Prioritas 3: Sort Option (User Preference)
                    switch (sortOption) {
                      case 'az': return a.title.localeCompare(b.title);
                      case 'za': return b.title.localeCompare(a.title);
                      case 'oldest': return new Date(a.createdAt) - new Date(b.createdAt);
                      case 'newest':
                      default: return new Date(b.createdAt) - new Date(a.createdAt);
                    }
                  })
                  .map((link) => (
                    <NewAssetCard
                      key={link.id}
                      linkData={link}
                      onDeleted={() => fetchLinks(true)}
                      onPinChanged={() => {
                        fetchLinks(true);
                        // Refresh detail modal if open
                        if (detailModalConfig.isOpen && detailModalConfig.linkData?.id === link.id) {
                          setDetailModalConfig(prev => ({ ...prev, linkData: link }));
                        }
                      }}
                      onEdited={(data) => setModalConfig({ isOpen: true, data })}
                      onClick={() => setDetailModalConfig({ isOpen: true, linkData: link })}
                    />
                  ))
              )}
            </div>
          </div>

          {/* 3. MODAL FORM ASSET (Add & Edit) */}
          <AssetFormModal
            isOpen={modalConfig.isOpen}
            initialData={modalConfig.data}
            onClose={() => setModalConfig({ isOpen: false, data: null })}
            onSuccess={() => {
              setModalConfig({ isOpen: false, data: null });
              fetchLinks(true);
            }}
          />

          {/* 4. MODAL DETAIL ASSET */}
          <AssetDetailModal
            isOpen={detailModalConfig.isOpen}
            linkData={detailModalConfig.linkData}
            onClose={() => setDetailModalConfig({ isOpen: false, linkData: null })}
            onEdit={() => setModalConfig({ isOpen: true, data: detailModalConfig.linkData })}
            onRefresh={refreshAndKeepModal}
            onDelete={async () => {
              try {
                await fetch(`/api/links/${detailModalConfig.linkData.id}`, { method: 'DELETE' });
                setDetailModalConfig({ isOpen: false, linkData: null });
                fetchLinks(true);
              } catch (e) { }
            }}
          />
          </div>
        </main>
      </div>
    </div>
  );
}