'use client';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, Link as LinkIcon, ExternalLink, Shield, Key, Loader2 } from 'lucide-react';
import NewAssetCard from './NewAssetCard';

export default function SearchResultsModal({ isOpen, onClose, query, links: initialLinks, onRefresh }) {
  const [mounted, setMounted] = useState(false);
  const [links, setLinks] = useState(initialLinks || []);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (isOpen && !initialLinks) {
      fetchUserLinks();
    } else if (initialLinks) {
      setLinks(initialLinks);
    }
  }, [isOpen, initialLinks]);

  const fetchUserLinks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/links');
      const data = await res.json();
      setLinks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Gagal mengambil data pencarian", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !mounted || !query) return null;

  const filteredLinks = links.filter(link => 
    link.title.toLowerCase().includes(query.toLowerCase()) ||
    link.url.toLowerCase().includes(query.toLowerCase()) ||
    link.tags?.toLowerCase().includes(query.toLowerCase())
  );

  return createPortal(
    <>
      <div className="fixed top-[81px] inset-x-0 bottom-0 z-[60] bg-surface1/20 backdrop-blur-sm" onClick={onClose}></div>
      <div className="fixed inset-x-4 top-[81px] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 w-full max-w-4xl max-h-[calc(100vh-120px)] bg-surface2/95 backdrop-blur-2xl rounded-b-[2.5rem] shadow-2xl border-x border-b border-surface4/20 overflow-hidden flex flex-col z-[70] animate-in slide-in-from-top-4 duration-300">
        
        {/* Header Modal */}
        <div className="p-6 border-b border-surface4/10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-brand/10 flex items-center justify-center text-brand">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-text1 tracking-tight">Hasil Pencarian</h2>
              <p className="text-xs text-text2 font-bold uppercase tracking-widest opacity-60">
                Menampilkan hasil untuk: <span className="text-brand">"{query}"</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 rounded-full hover:bg-red-500/10 text-text2 hover:text-red-500 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center gap-4">
              <Loader2 className="w-10 h-10 text-brand animate-spin" />
              <p className="text-text2 font-bold uppercase tracking-widest text-[10px]">Mencari dalam Vault Anda...</p>
            </div>
          ) : filteredLinks.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="w-20 h-20 bg-surface3 rounded-full flex items-center justify-center mx-auto opacity-20">
                <Search className="w-10 h-10 text-text1" />
              </div>
              <div>
                <p className="text-xl font-black text-text1">Tidak ada hasil ditemukan</p>
                <p className="text-text2 text-sm mt-1">Coba kata kunci lain atau periksa ejaan Anda.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLinks.map(link => (
                <NewAssetCard 
                  key={link.id} 
                  linkData={link} 
                  onEdited={onRefresh}
                  onDeleted={onRefresh}
                  readOnly={true}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface3/30 border-t border-surface4/10 text-center">
          <p className="text-[10px] font-black text-text2 uppercase tracking-widest opacity-40">
            Ditemukan {filteredLinks.length} aset yang cocok
          </p>
        </div>
      </div>
    </>,
    document.body
  );
}
