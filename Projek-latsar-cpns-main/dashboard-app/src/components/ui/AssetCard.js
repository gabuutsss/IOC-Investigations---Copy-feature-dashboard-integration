// file: src/components/ui/AssetCard.js
import { ExternalLink, Pin, Eye } from 'lucide-react';

export default function AssetCard({ 
  title, 
  url, 
  color = 'bg-[#4E6778]', // Default Deep Teal
  icon: Icon = ExternalLink, // Default Icon
  badgeText,
  isPinned = false,
  hasViewAction = false,
  onView,
  onClick
}) {
  return (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-[#232b2b] border border-slate-200 dark:border-[#353839] p-6 rounded-[1.5rem] shadow-sm hover:shadow-md dark:hover:shadow-black/40 hover:-translate-y-1 transition-all duration-300 group flex flex-col cursor-pointer"
    >
      <div className="flex justify-between items-start mb-5">
        <div className={`p-3 rounded-xl text-white shadow-md transition-transform group-hover:scale-110 ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {isPinned && <Pin className="w-4 h-4 text-[#91AC4F] fill-[#91AC4F]" />}
      </div>
      
      <h4 className="text-lg font-black text-[#17203D] dark:text-slate-200 mb-1 truncate">{title}</h4>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6 truncate">{url}</p>
      
      <div className="mt-auto pt-4 border-t border-slate-100 dark:border-[#353839] flex justify-between items-center">
        {badgeText && (
          <span className="px-3 py-1 bg-slate-50 dark:bg-[#353839] text-slate-500 dark:text-slate-300 text-[10px] font-black rounded-lg uppercase tracking-wider">
            {badgeText}
          </span>
        )}
        
        {hasViewAction && (
          <button 
            onClick={(e) => { 
              e.stopPropagation(); // Mencegah onClick kartu terpanggil saat mengklik tombol mata
              onView && onView(); 
            }}
            className="text-slate-400 hover:text-[#4E6778] dark:hover:text-slate-400 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#353839] transition-colors ml-auto"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}