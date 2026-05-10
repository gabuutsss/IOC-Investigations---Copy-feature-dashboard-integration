"use client";
import React, { useState, useRef, useEffect } from 'react';
import { Plus, LogIn, SlidersHorizontal, ChevronDown, Check } from 'lucide-react';
import Logo from './Logo';
import SearchBar from './SearchBar';
import Button from './Button';
import Link from 'next/link';

export default function DashboardHeader({
  username,
  searchQuery,
  setSearchQuery,
  sortOption,
  setSortOption,
  onAddNewLink,
  isGuest = false,
  hideFilter = false,
  hideSearch = false,
  hideAddButton = false
}) {
  const [showSort, setShowSort] = useState(false);
  const sortRef = useRef(null);

  const sortLabels = {
    'az': 'Nama (A-Z)',
    'za': 'Nama (Z-A)',
    'newest': 'Terbaru',
    'oldest': 'Terlama'
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setShowSort(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="flex items-center justify-between px-8 py-5 border-b border-surface4/20 bg-surface2/80 backdrop-blur-md sticky top-0 z-[80] transition-colors duration-500">

      <div className="flex items-center gap-4 flex-shrink-0">
        <Logo collapsed={true} />
        <div className="hidden sm:block w-px h-6 bg-surface4/20"></div>
        <h1 className="text-xl md:text-2xl font-black text-text1 tracking-tight hidden sm:block">
          {isGuest ? 'Public Vault' : `Halo, ${username || 'User'}!`}
        </h1>
      </div>

      <div className="flex-1 max-w-md mx-6 hidden md:flex items-center gap-2">
        {!hideSearch && (
          <>
            <SearchBar
              placeholder="Cari aset kredensial..."
              value={searchQuery}
              onSearch={(val) => setSearchQuery && setSearchQuery(val)}
              onFilter={() => setShowSort(!showSort)}
              hideFilter={hideFilter}
            />

            {/* Sort Popover */}
            <div className="relative" ref={sortRef}>
              {showSort && !hideFilter && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-surface2 border border-surface4/20 rounded-2xl shadow-xl p-2 z-50 overflow-hidden">
                  <p className="px-3 py-2 text-[10px] font-black text-text2 uppercase tracking-widest border-b border-surface4/10 mb-1">Urutkan Berdasarkan</p>
                  {Object.entries(sortLabels).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setSortOption && setSortOption(key);
                        setShowSort(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl transition-colors ${sortOption === key ? 'bg-surface3 text-brand font-bold' : 'text-text2 hover:bg-surface4/10'}`}
                    >
                      {label}
                      {sortOption === key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        {!hideAddButton && (
          <>
            {isGuest ? (
              <Link href="/login">
                <Button variant="primary" className="rounded-full px-6">
                  <LogIn className="w-4 h-4 mr-2" /> Login / Register
                </Button>
              </Link>
            ) : (
              <Button onClick={onAddNewLink} variant="primary">
                <Plus className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">New Asset</span>
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
