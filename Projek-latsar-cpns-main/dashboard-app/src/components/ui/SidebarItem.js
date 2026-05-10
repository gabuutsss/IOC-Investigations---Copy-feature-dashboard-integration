// file: src/components/ui/SidebarItem.js
import { MoreHorizontal, Plus } from 'lucide-react';

export default function SidebarItem({ icon: Icon, label, isActive, collapsed, hasActions, onAdd, onOptions }) {
  return (
    <div 
      className={`group relative flex items-center px-2 py-1.5 rounded-md cursor-pointer transition-all duration-300 ${isActive ? 'bg-surface4/30 text-brand font-semibold' : 'text-text2 hover:bg-slate-200/70 dark:hover:bg-surface4/40 hover:text-text1 font-medium'}`}
      title={label}
    >
      
      {/* Icon Container - Fixed Width to prevent jumping */}
      <div className="w-12 flex-shrink-0 flex items-center justify-center transition-all duration-300">
        {Icon && <Icon className="w-5 h-5" />}
      </div>

      {/* Label Container - Animated Width */}
      <div className={`flex-1 min-w-0 overflow-hidden transition-all duration-300 ${collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100 ml-1'}`}>
        <span className="text-[13px] truncate leading-tight block whitespace-nowrap">{label}</span>
      </div>

      {/* Floating Tooltip saat collapsed */}
      {collapsed && (
        <div className="fixed left-[105px] px-3 py-1.5 bg-text1 text-surface1 text-[12px] font-bold rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 translate-x-[-10px] group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-surface4/20">
          {label}
          {/* Arrow Tooltip */}
          <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-text1 rotate-45"></div>
        </div>
      )}

      {/* Action Buttons (Muncul saat Hover) */}
      {!collapsed && hasActions && (
        <div className="opacity-0 group-hover:opacity-100 flex items-center transition-opacity flex-shrink-0 ml-1">
          {onOptions && (
            <button 
              onClick={(e) => { e.stopPropagation(); onOptions(); }} 
              className="p-1 rounded text-slate-400 hover:bg-slate-200 dark:hover:bg-surface4/20 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              title=""
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          )}
          {onAdd && (
            <button 
              onClick={(e) => { e.stopPropagation(); onAdd(); }} 
              className="p-1 rounded text-slate-400 hover:bg-slate-200 dark:hover:bg-surface4/20 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              title=""
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}