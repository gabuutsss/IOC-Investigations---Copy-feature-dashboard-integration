"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Plus, X, Check } from 'lucide-react';

export default function LinkPickerModal({
  isOpen,
  onClose,
  collectionId,
  allLinks,
  onAddExistingLink,
  onAddNewLink
}) {
  const [search, setSearch] = useState('');
  const [animatingIds, setAnimatingIds] = useState(new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setAnimatingIds(new Set());
      setSearch('');
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const availableLinks = allLinks.filter(link => {
    // Tetap tampilkan jika sedang dianimasikan, agar transisinya selesai
    if (link.collections?.some(c => c.id === collectionId) && !animatingIds.has(link.id)) return false;

    if (search) {
      return link.title.toLowerCase().includes(search.toLowerCase()) ||
        link.url.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  const handleAdd = (linkId) => {
    setAnimatingIds(prev => new Set(prev).add(linkId));
    onAddExistingLink(linkId, collectionId);

    // Hapus dari state animasi setelah durasi transisi (1000ms) agar elemen diremove dari DOM
    setTimeout(() => {
      setAnimatingIds(prev => {
        const next = new Set(prev);
        next.delete(linkId);
        return next;
      });
    }, 1000);
  };

  return createPortal(
    <>
      {/* Invisible Overlay for click-outside */}
      <div className="fixed inset-0 z-40" onClick={onClose}></div>

      {/* Popover Card posisinya di samping sidebar */}
      <div className="fixed left-[280px] top-[15vh] z-50 flex items-start">
        <div className="bg-surface2/90 backdrop-blur-xl rounded-[2.5rem] w-[320px] shadow-2xl relative flex flex-col max-h-[60vh] overflow-hidden border border-surface4/20">

          <button onClick={onClose} className="absolute -top-3 -right-3 bg-surface4/20 rounded-full p-1.5 shadow-md text-text2 hover:text-brand z-30">
            <X className="w-4 h-4" />
          </button>

          {/* Sticky Header with Search */}
          <div className="sticky top-0 z-20 p-5 pb-3 bg-surface2/40 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-surface3 rounded-full px-4 py-2 flex items-center gap-2 shadow-sm border border-surface4/20 focus-within:border-brand">
                <span className="text-text1 font-bold text-sm">Search Link</span>
                <input
                  autoFocus
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 bg-transparent w-full outline-none text-sm ml-1 text-text1"
                />
                <Search className="w-4 h-4 text-text2 flex-shrink-0" />
              </div>

              <button
                onClick={() => onAddNewLink(collectionId)}
                className="w-10 h-10 rounded-full bg-brand text-white flex items-center justify-center shadow-md flex-shrink-0 hover:bg-brand/90 transition-colors"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 px-5 pb-5 pt-2">
            {availableLinks.length === 0 ? (
              <p className="text-center text-sm text-slate-500 my-8">Tidak ada link ditemukan.</p>
            ) : (
              availableLinks.map(link => {
                const isAdding = animatingIds.has(link.id);
                return (
                  <div
                    key={link.id}
                    className={`bg-surface3 rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-sm transition-all duration-1000 ease-out transform ${isAdding ? 'translate-x-8 opacity-0 scale-95' : 'translate-x-0 opacity-100 scale-100'}`}
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <h4 className="font-bold text-text1 text-[15px] leading-tight break-words mb-0.5">{link.title}</h4>
                      <p className="text-xs text-text2 break-words leading-snug">{link.url}</p>
                    </div>
                    <button
                      onClick={() => handleAdd(link.id)}
                      disabled={isAdding}
                      className={`p-1 rounded-md flex-shrink-0 transition-colors ${isAdding ? 'text-green-500' : 'text-text1 hover:bg-surface4/40'}`}
                    >
                      {isAdding ? <Check className="w-5 h-5 stroke-[3]" /> : <Plus className="w-5 h-5 stroke-[3]" />}
                    </button>
                  </div>
                );
              })
            )}
          </div>

        </div>
      </div>
    </>,
    document.body
  );
}
