// file: src/components/ui/SearchBar.js
import { Search, SlidersHorizontal } from 'lucide-react';

export default function SearchBar({ value = "", placeholder = "Cari aset...", onSearch, onFilter, hideFilter = false }) {
  return (
    <div className="flex items-center w-full max-w-md bg-surface3 border border-surface4/20 rounded-full shadow-sm focus-within:ring-2 focus-within:ring-brand transition-all">
      <div className="pl-4 text-text2">
        <Search className="w-4 h-4" />
      </div>
      <input 
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onSearch && onSearch(e.target.value)}
        className="w-full bg-transparent text-sm text-text1 py-2.5 px-3 outline-none"
      />
      {!hideFilter && (
        <button 
          onClick={onFilter}
          className="pr-4 pl-2 text-text2 hover:text-brand transition-colors border-l border-surface4/20"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}