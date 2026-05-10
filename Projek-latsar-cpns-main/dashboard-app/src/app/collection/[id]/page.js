"use client";
import React, { useState, useEffect } from 'react';
import { useSession } from "next-auth/react";
import { useParams, useRouter } from 'next/navigation';
import { Loader2, ArrowLeft, Shield } from 'lucide-react';
import { useTheme } from "@/components/Providers";
import Sidebar from "@/components/ui/Sidebar";
import DashboardHeader from "@/components/ui/DashboardHeader";
import NewAssetCard from "@/components/ui/NewAssetCard";
import GalleryCard from "@/components/ui/GalleryCard";
import AssetFormModal from "@/components/ui/AssetFormModal";
import AssetDetailModal from "@/components/ui/AssetDetailModal";

export default function CollectionPage() {
  const { data: session, status } = useSession();
  const { theme, toggleTheme } = useTheme();
  const params = useParams();
  const router = useRouter();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [collection, setCollection] = useState(null);
  const [collections, setCollections] = useState([]);
  const [links, setLinks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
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

  const [modalConfig, setModalConfig] = useState({ isOpen: false, data: null });
  const [detailModalConfig, setDetailModalConfig] = useState({ isOpen: false, linkData: null });

  const fetchCollection = async () => {
    try {
      const res = await fetch(`/api/collections/${params.id}`);
      if (!res.ok) throw new Error('Collection not found');
      const data = await res.json();
      setCollection(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchSidebarData = async () => {
    try {
      // Fetch collections for sidebar
      const colRes = await fetch('/api/collections?hierarchical=true');
      if (colRes.ok) setCollections(await colRes.json());

      // Fetch all links for sidebar counts
      const linkRes = await fetch('/api/links');
      if (linkRes.ok) setLinks(await linkRes.json());
    } catch (e) { console.error(e); }
  };

  const initialLoad = async () => {
    setIsLoading(true);
    await Promise.all([fetchCollection(), fetchSidebarData()]);
    setIsLoading(false);
  };

  useEffect(() => {
    if (params.id) {
      initialLoad();
    }
  }, [params.id]);

  const handleRefresh = async () => {
    await Promise.all([fetchCollection(), fetchSidebarData()]);
  };

  if (isLoading || status === "loading") {
    return (
      <div className="h-screen flex items-center justify-center bg-surface1">
        <Loader2 className="animate-spin text-brand w-10 h-10" />
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-surface1 text-text1">
        <h1 className="text-4xl font-black mb-4">404</h1>
        <p className="text-text2 mb-8">Koleksi tidak ditemukan atau tidak tersedia.</p>
        <button onClick={() => router.push('/')} className="px-8 py-4 bg-brand text-white rounded-2xl font-bold transition-all hover:scale-105 shadow-lg shadow-brand/20">Kembali ke Beranda</button>
      </div>
    );
  }

  const isGuest = status === 'unauthenticated';
  const isOwner = session?.user?.id === collection.userId;
  const readOnly = !isOwner || isGuest;

  const handleCardClick = (linkData) => {
    if (!readOnly) {
      setDetailModalConfig({ isOpen: true, linkData });
    }
  };

  return (
    <div className="flex flex-col h-screen bg-surface1 transition-colors duration-300">
      {/* 1. HEADER */}
      <DashboardHeader
        username={session?.user?.username}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortOption={sortOption}
        setSortOption={handleSetSortOption}
        onAddNewLink={() => setModalConfig({ isOpen: true, data: { collectionId: params.id } })}
        isGuest={isGuest}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* 2. SIDEBAR KIRI */}
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          theme={theme}
          toggleTheme={toggleTheme}
          collections={collections}
          links={links}
          onRefreshLinks={handleRefresh}
          onRefreshCollections={handleRefresh}
          onAddCollection={async (name) => {
            await fetch('/api/collections', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, type: 'GROUP' })
            });
            handleRefresh();
          }}
          onRenameCollection={async (id, name) => {
            await fetch(`/api/collections/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name })
            });
            handleRefresh();
          }}
          onDeleteCollection={async (id) => {
            await fetch(`/api/collections/${id}`, { method: 'DELETE' });
            handleRefresh();
          }}
          onMoveUpCollection={async (id) => {
            await fetch(`/api/collections/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'move_up' })
            });
            handleRefresh();
          }}
          onMoveDownCollection={async (id) => {
            await fetch(`/api/collections/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'move_down' })
            });
            handleRefresh();
          }}
          onAddChildCollection={async (parentId, name) => {
            await fetch('/api/collections', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, type: 'GROUP', parentId })
            });
            handleRefresh();
          }}
          onAddNewLink={(collectionId) => setModalConfig({ isOpen: true, data: { collectionId } })}
          isGuest={isGuest}
        />

        {/* 3. MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-9">
              <div>

                <h1 className="text-4xl font-black text-text1 tracking-tight">{collection.name}</h1>
                <p className="text-text2 text-sm mt-2 font-medium">Menampilkan {collection.links?.length || 0} aset terenkripsi dalam koleksi ini.</p>
              </div>


            </div>
          </div>

          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-12">

            {/* Sub-collections Gallery OR Assets Grid */}
            <div className="mt-6 ">
              {collection.children && collection.children.length > 0 ? (
                /* Mode Parent: Tampilkan Gallery Card untuk setiap sub-collection */
                  (() => {
                    const visibleChildren = (collection.children || []).filter(child => {
                      const filteredChildLinks = (child.links || []).filter(link => 
                        link.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (link.url && link.url.toLowerCase().includes(searchQuery.toLowerCase())) ||
                        (link.tags && link.tags.toLowerCase().includes(searchQuery.toLowerCase()))
                      );
                      // Hanya anggap visible jika ada link yang cocok (saat cari) atau memang punya link
                      return filteredChildLinks.length > 0;
                    });

                    const filteredDirectLinks = (collection.links || [])
                      .filter(link => 
                        link.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (link.url && link.url.toLowerCase().includes(searchQuery.toLowerCase())) ||
                        (link.tags && link.tags.toLowerCase().includes(searchQuery.toLowerCase()))
                      )
                      .sort((a, b) => {
                        // Prioritas 1: Pin Spesifik Koleksi Ini
                        const aPinnedHere = (a.pinnedCollectionIds || "").includes(`,${params.id},`);
                        const bPinnedHere = (b.pinnedCollectionIds || "").includes(`,${params.id},`);
                        if (aPinnedHere && !bPinnedHere) return -1;
                        if (!aPinnedHere && bPinnedHere) return 1;

                        // Prioritas 2: User Sort Preference
                        switch (sortOption) {
                          case 'az': return a.title.localeCompare(b.title);
                          case 'za': return b.title.localeCompare(a.title);
                          case 'oldest': return new Date(a.createdAt) - new Date(b.createdAt);
                          case 'newest':
                          default: return new Date(b.createdAt) - new Date(a.createdAt);
                        }
                      });

                    return (
                      <>
                        {/* 1. Grid Gallery Card untuk Sub-Koleksi */}
                        {visibleChildren.length > 0 && (
                          <div className="columns-[400px] gap-10 pt-2 mb-10">
                            {visibleChildren.map(child => {
                              const filteredChildLinks = (child.links || [])
                                .filter(link => 
                                  link.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                  (link.url && link.url.toLowerCase().includes(searchQuery.toLowerCase())) ||
                                  (link.tags && link.tags.toLowerCase().includes(searchQuery.toLowerCase()))
                                )
                                .sort((a, b) => {
                                  // Prioritas 1: Pin Spesifik Sub-Koleksi Ini
                                  const aPinnedHere = (a.pinnedCollectionIds || "").includes(`,${child.id},`);
                                  const bPinnedHere = (b.pinnedCollectionIds || "").includes(`,${child.id},`);
                                  if (aPinnedHere && !bPinnedHere) return -1;
                                  if (!aPinnedHere && bPinnedHere) return 1;

                                  // Prioritas 2: User Sort Preference
                                  switch (sortOption) {
                                    case 'az': return a.title.localeCompare(b.title);
                                    case 'za': return b.title.localeCompare(a.title);
                                    case 'oldest': return new Date(a.createdAt) - new Date(b.createdAt);
                                    case 'newest':
                                    default: return new Date(b.createdAt) - new Date(a.createdAt);
                                  }
                                });

                              return (
                                <GalleryCard
                                  key={child.id}
                                  title={child.name}
                                  collectionId={child.id}
                                  links={filteredChildLinks}
                                  readOnly={readOnly}
                                  onCardClick={handleCardClick}
                                  onEdited={(data) => setModalConfig({ isOpen: true, data })}
                                  onDeleted={handleRefresh}
                                  onPinChanged={handleRefresh}
                                />
                              );
                            })}
                          </div>
                        )}

                        {/* 2. Daftar Aset Langsung (DI BAWAH Gallery Cards) */}
                        {filteredDirectLinks.length > 0 && (
                          <div className={visibleChildren.length > 0 ? "pt-10 border-t border-surface4/10 mt-10" : "pt-2"}>
                            {visibleChildren.length > 0 && (
                              <h2 className="text-xl font-black text-text1 mb-6 flex items-center gap-2">
                                Direct Assets <span className="text-xs font-medium text-text2 opacity-60">(Uncategorized in this vault)</span>
                              </h2>
                            )}
                            <div className="columns-[350px] gap-9">
                              {filteredDirectLinks.map(link => (
                                <NewAssetCard
                                  key={link.id}
                                  linkData={link}
                                  currentCollectionId={params.id}
                                  readOnly={readOnly}
                                  onDeleted={handleRefresh}
                                  onPinChanged={handleRefresh}
                                  onEdited={(data) => setModalConfig({ isOpen: true, data })}
                                  onClick={() => handleCardClick(link)}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()
              ) : (
                /* Mode Leaf: Tampilkan grid aset seperti biasa */
                <div className="columns-[350px] gap-9">
                  {collection.links?.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-surface2 rounded-[2.5rem] border-2 border-dashed border-surface4/20 text-text2 w-full">
                      <p className="font-medium">Koleksi ini belum memiliki aset.</p>
                    </div>
                  ) : (
                    collection.links
                      .filter(link => link.title.toLowerCase().includes(searchQuery.toLowerCase()))
                      .sort((a, b) => {
                        // Prioritas 1: Pin Spesifik Koleksi Ini
                        const aPinnedHere = (a.pinnedCollectionIds || "").includes(`,${params.id},`);
                        const bPinnedHere = (b.pinnedCollectionIds || "").includes(`,${params.id},`);
                        if (aPinnedHere && !bPinnedHere) return -1;
                        if (!aPinnedHere && bPinnedHere) return 1;

                        // Prioritas 3: User Sort Preference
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
                          currentCollectionId={params.id}
                          readOnly={readOnly}
                          isGuest={isGuest}
                          onDeleted={handleRefresh}
                          onPinChanged={handleRefresh}
                          onEdited={(data) => setModalConfig({ isOpen: true, data })}
                          onClick={() => handleCardClick(link)}
                        />
                      ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 4. MODALS */}
          {!readOnly && (
            <AssetFormModal
              isOpen={modalConfig.isOpen}
              onClose={() => setModalConfig({ isOpen: false, data: null })}
              onSuccess={() => {
                setModalConfig({ isOpen: false, data: null });
                handleRefresh();
              }}
              initialData={modalConfig.data}
            />
          )}

          <AssetDetailModal
            isOpen={detailModalConfig.isOpen}
            linkData={detailModalConfig.linkData}
            onClose={() => setDetailModalConfig({ isOpen: false, linkData: null })}
            onEdit={() => {
              setDetailModalConfig({ isOpen: false, linkData: null });
              setModalConfig({ isOpen: true, data: detailModalConfig.linkData });
            }}
            onDelete={async () => {
              try {
                await fetch(`/api/links/${detailModalConfig.linkData.id}`, { method: 'DELETE' });
                setDetailModalConfig({ isOpen: false, linkData: null });
                handleRefresh();
              } catch (e) { }
            }}
            onRefresh={handleRefresh}
            readOnly={readOnly}
          />
        </div>
      </main>
      </div>
    </div>
  );
}
