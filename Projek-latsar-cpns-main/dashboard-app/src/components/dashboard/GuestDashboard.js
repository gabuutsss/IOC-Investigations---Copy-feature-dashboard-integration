// file: src/components/dashboard/GuestDashboard.js
"use client";

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useTheme } from "@/components/Providers";

import DashboardHeader from "@/components/ui/DashboardHeader";
import NewAssetCard from "@/components/ui/NewAssetCard";
import AssetDetailModal from "@/components/ui/AssetDetailModal";
import Sidebar from "@/components/ui/Sidebar";

export default function GuestDashboard() {
  const { theme, toggleTheme } = useTheme();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [detailModalConfig, setDetailModalConfig] = useState({ isOpen: false, linkData: null });
  const [searchQuery, setSearchQuery] = useState("");
  
  const [links, setLinks] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [linkRes, colRes] = await Promise.all([
        fetch('/api/links'),
        fetch('/api/collections?hierarchical=true')
      ]);
      if (linkRes.ok) setLinks(await linkRes.json());
      if (colRes.ok) setCollections(await colRes.json());
    } catch (error) {
      console.error("Fetch Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCardClick = (linkData) => {
    setDetailModalConfig({ isOpen: true, linkData });
  };

  // Search filter
  const filteredLinks = links.filter(link => {
    const searchLower = searchQuery.toLowerCase();
    return (
      link.title.toLowerCase().includes(searchLower) ||
      link.url.toLowerCase().includes(searchLower) ||
      (link.tags && link.tags.toLowerCase().includes(searchLower))
    );
  });

  if (isLoading) {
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
        isGuest={true}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        hideFilter={true} // Guests don't need sorting per requirement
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
          isGuest={true}
          onRefreshCollections={fetchData}
          onRefreshLinks={fetchData}
        />

        {/* 3. MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-8 pb-4 max-w-[1600px] mx-auto w-full">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-9">
              <div>
                <h1 className="text-4xl font-black text-text1 tracking-tight italic">Public Vault</h1>
                <p className="text-text2 text-sm mt-2 font-medium">Menampilkan sumber daya publik yang tersedia untuk tamu.</p>
              </div>
            </div>
          </div>

          <div className="px-8 pb-12 max-w-[1600px] mx-auto w-full">
            <div className="xl:pl-8 space-y-12">
              
              {/* Assets Grid */}
              <div className="mt-8">
                <h3 className="text-[11px] font-black text-text2 uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                  <span className="w-8 h-px bg-surface4/30"></span>
                  Public Resources ({filteredLinks.length})
                </h3>

                {filteredLinks.length > 0 ? (
                  <div className="columns-[350px] gap-9 space-y-9">
                    {filteredLinks.map((link) => (
                      <NewAssetCard 
                        key={link.id} 
                        linkData={link} 
                        readOnly={true}
                        onClick={() => handleCardClick(link)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 bg-surface2/50 rounded-[3rem] border border-dashed border-surface4/20">
                    <div className="w-16 h-16 bg-surface3 rounded-2xl flex items-center justify-center mb-4">
                      <Loader2 className="w-8 h-8 text-text2 opacity-20" />
                    </div>
                    <p className="text-text2 font-bold uppercase tracking-widest text-xs">Tidak ada aset publik ditemukan</p>
                  </div>
                )}
              </div>

            </div>
          </div>
        </main>
      </div>

      {/* Detail Modal */}
      {detailModalConfig.isOpen && (
        <AssetDetailModal 
          isOpen={detailModalConfig.isOpen}
          linkData={detailModalConfig.linkData}
          onClose={() => setDetailModalConfig({ isOpen: false, linkData: null })}
          readOnly={true}
        />
      )}
    </div>
  );
}