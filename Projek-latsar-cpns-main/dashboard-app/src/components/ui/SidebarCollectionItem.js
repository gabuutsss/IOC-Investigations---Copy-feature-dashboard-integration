"use client";
import React, { useState, useRef, useEffect } from 'react';
import { 
  Folder, FolderOpen, ChevronRight, ChevronDown, MoreHorizontal, Plus, 
  Edit2, Trash2, ArrowUp, ArrowDown, X, Link as LinkIcon
} from 'lucide-react';
import Link from 'next/link';

export default function SidebarCollectionItem({ 
  collection, 
  collapsed, 
  onRename, 
  onDelete, 
  onMoveUp, 
  onMoveDown, 
  onAddChild,
  onAddLink,
  onRemoveLink,
  allLinks,
  activeCollectionId,
  setIsInteracting, // Callback to sidebar to keep it open
  readOnly = false
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Auto-expand if active collection is a descendant of this one
  useEffect(() => {
    const hasActiveDescendant = (col) => {
      if (!col.children || col.children.length === 0) return false;
      return col.children.some(child => 
        child.id === activeCollectionId || hasActiveDescendant(child)
      );
    };
    
    const shouldExpand = hasActiveDescendant(collection) || (collection.id === activeCollectionId && collection.parentId === null);
    
    if (shouldExpand) {
      setIsExpanded(true);
    }
  }, [activeCollectionId, collection]);

  const isActive = collection.id === activeCollectionId;
  const [showMenu, setShowMenu] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [editName, setEditName] = useState(collection.name);
  
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [childName, setChildName] = useState('');

  const menuRef = useRef(null);

  useEffect(() => {
    if (setIsInteracting) {
      setIsInteracting(isRenaming || isAddingChild);
    }
  }, [isRenaming, isAddingChild, setIsInteracting]);

  // Klik di luar untuk menutup menu dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    }
    if (showMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMenu]);

  // Tutup menu dan input jika sidebar terminimize
  useEffect(() => {
    if (collapsed) {
      setShowMenu(false);
      setIsAddingChild(false);
      setIsRenaming(false);
    }
  }, [collapsed]);

  const handleRenameSubmit = () => {
    if (editName.trim() && editName !== collection.name) {
      onRename(collection.id, editName.trim());
    } else {
      setEditName(collection.name);
    }
    setIsRenaming(false);
  };

  const handleAddChildSubmit = () => {
    if (childName.trim()) {
      // Jika ini adalah sub-collection (punya parent), tambahkan sebagai sibling di parent yang sama
      const targetParentId = collection.parentId != null ? collection.parentId : collection.id;
      onAddChild(targetParentId, childName.trim());
      setIsExpanded(true);
    }
    setIsAddingChild(false);
    setChildName('');
  };

  if (isRenaming) {
    return (
      <div className="pl-4 pr-2 py-1 flex items-center">
        <Folder className="w-4 h-4 text-[#4E6778] mr-2 flex-shrink-0" />
        <input
          autoFocus
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onBlur={handleRenameSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRenameSubmit();
            if (e.key === 'Escape') { setIsRenaming(false); setEditName(collection.name); }
          }}
          className="flex-1 min-w-0 bg-slate-100 dark:bg-surface4/20 text-[#4E6778] dark:text-slate-400 text-[13px] px-1.5 py-1 rounded outline-none border border-[#4E6778] dark:border-slate-400"
        />
      </div>
    );
  }

  const hasChildren = collection.children && collection.children.length > 0;
  const myLinks = (allLinks || []).filter(l => l.collections?.some(c => c.id === collection.id));

  return (
    <div className="relative">
      <div 
        className={`group relative flex items-center px-2 py-1.5 rounded-md cursor-pointer transition-all duration-300 ${isActive ? 'bg-surface4/30 text-brand font-semibold' : 'text-text2 hover:bg-slate-200/70 dark:hover:bg-surface4/40 hover:text-text1 font-medium'}`}
        title={collection.name}
      >
        
        <div className="flex items-center flex-1 min-w-0" onClick={() => !collapsed && setIsExpanded(!isExpanded)}>
          {/* Tanda panah expand/collapse - Animated Width */}
          <div className={`overflow-hidden transition-all duration-300 flex items-center justify-center ${collapsed ? 'w-0 opacity-0' : 'w-5 opacity-100 mr-1'}`}>
            <button className="p-0.5 rounded-sm hover:bg-slate-300 dark:hover:bg-surface4/30 transition-colors">
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
          
          <div className="flex items-center flex-1 min-w-0 transition-all duration-300">
            {/* Icon Container - Fixed Width */}
            <div className={`flex-shrink-0 flex items-center justify-center transition-all duration-300 ${collapsed ? 'w-12' : 'w-6 mr-1'}`}>
              {isExpanded && !collapsed ? <FolderOpen className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
            </div>
            
            <div className={`overflow-hidden transition-all duration-300 ${collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100 flex-1 ml-1'}`}>
              <Link 
                href={`/collection/${collection.id}`} 
                title={collection.name}
                className={`text-[13px] truncate leading-tight block whitespace-nowrap ${isActive ? 'text-brand' : ''}`} 
                onClick={(e) => e.stopPropagation()}
              >
                {collection.name}
              </Link>
            </div>
          </div>
        </div>

        {/* Floating Tooltip saat collapsed */}
        {collapsed && (
          <div className="fixed left-[105px] px-3 py-1.5 bg-text1 text-surface1 text-[12px] font-bold rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 translate-x-[-10px] group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-surface4/20">
            {collection.name}
            {/* Arrow Tooltip */}
            <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-text1 rotate-45"></div>
          </div>
        )}

        {/* Action Buttons */}
        {!collapsed && !readOnly && (
          <div className="opacity-0 group-hover:opacity-100 flex items-center transition-opacity flex-shrink-0 ml-1">
            <button 
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }} 
              className="p-1 rounded text-slate-400 hover:bg-slate-300 dark:hover:bg-surface4/30 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              title=""
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                if (collection.parentId != null && onAddLink) {
                  onAddLink(collection.id);
                } else {
                  setIsAddingChild(true); 
                  setIsExpanded(true); 
                }
              }} 
              className="p-1 rounded text-slate-400 hover:bg-slate-300 dark:hover:bg-surface4/30 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              title=""
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Dropdown Menu */}
        {showMenu && (
          <div ref={menuRef} className="absolute right-0 top-full mt-1 w-48 bg-surface2 border border-surface4/20 rounded-xl shadow-2xl z-50 py-2 text-[13px] backdrop-blur-xl">
            <button onClick={() => { setShowMenu(false); setIsRenaming(true); }} className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-surface4/40 flex items-center gap-3 text-text1 transition-colors">
              <Edit2 className="w-4 h-4 text-text2" /> Rename
            </button>
            <button onClick={() => { setShowMenu(false); onMoveUp(collection.id); }} className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-surface4/40 flex items-center gap-3 text-text1 transition-colors">
              <ArrowUp className="w-4 h-4 text-text2" /> Pindah Naik
            </button>
            <button onClick={() => { setShowMenu(false); onMoveDown(collection.id); }} className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-surface4/40 flex items-center gap-3 text-text1 transition-colors">
              <ArrowDown className="w-4 h-4 text-text2" /> Pindah Turun
            </button>
            <div className="h-px bg-surface4/20 my-1.5 mx-2"></div>
            <button 
              onClick={() => { setShowMenu(false); setIsAddingChild(true); setIsExpanded(true); }} 
              className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-surface4/40 flex items-center gap-3 text-text1 transition-colors"
            >
              <Plus className="w-4 h-4 text-brand" /> Tambah Sub-koleksi
            </button>
            <button 
              onClick={() => { setShowMenu(false); onAddLink(collection.id); }} 
              className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-surface4/40 flex items-center gap-3 text-text1 transition-colors"
            >
              <LinkIcon className="w-4 h-4 text-brand" /> Tambah Link ke Sini
            </button>
            <div className="h-px bg-surface4/20 my-1.5 mx-2"></div>
            <button onClick={() => { setShowMenu(false); onDelete(collection.id, collection.name); }} className="w-full text-left px-4 py-2 hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 flex items-center gap-3 transition-colors">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Children List & Links */}
      {isExpanded && !collapsed && (
        <div className="pl-6 space-y-0.5 border-l ml-3 border-slate-200 dark:border-[#414a4c]">
          
          {/* Render children recursively (level 2) */}
          {hasChildren && collection.children.map(child => (
            <SidebarCollectionItem
              key={child.id}
              collection={child}
              allLinks={allLinks}
              collapsed={collapsed}
              activeCollectionId={activeCollectionId}
              onRename={onRename}
              onDelete={onDelete}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
              onAddChild={onAddChild}
              onAddLink={onAddLink}
              onRemoveLink={onRemoveLink}
              setIsInteracting={setIsInteracting}
              readOnly={readOnly}
            />
          ))}

          {/* Render Links di dalam koleksi ini */}
          {myLinks.map(link => (
            <div key={link.id} className="group/link pr-2 py-1 flex items-center mt-0.5 cursor-pointer rounded-md hover:bg-slate-200/50 dark:hover:bg-surface4/30 transition-colors">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 mr-2 flex-shrink-0" />
              <span className="text-[12px] text-text2 truncate flex-1 leading-tight group-hover/link:text-text1 transition-colors">
                {link.title}
              </span>
              {!readOnly && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRemoveLink(link.id, collection.id, link.title); }}
                  className="opacity-0 group-hover/link:opacity-100 p-0.5 rounded text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-all flex-shrink-0 ml-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {/* Inline Input for New Child (Hanya untuk Parent Collection) */}
          {isAddingChild && collection.parentId == null && (
            <div className="pr-2 py-1 flex items-center mt-0.5">
              <Folder className="w-3.5 h-3.5 text-[#4E6778] mr-2 flex-shrink-0" />
              <input
                autoFocus
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                onBlur={handleAddChildSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddChildSubmit();
                  if (e.key === 'Escape') { setIsAddingChild(false); setChildName(''); }
                }}
                className="flex-1 min-w-0 bg-slate-100 dark:bg-surface4/20 text-[#4E6778] dark:text-slate-400 text-[12px] px-1.5 py-1 rounded outline-none border border-[#4E6778] dark:border-slate-400"
                placeholder="Sub-collection..."
              />
            </div>
          )}
        </div>
      )}

      {/* Inline Input for New Sibling (Hanya untuk Sub-collection) */}
      {isAddingChild && collection.parentId != null && !collapsed && (
        <div className="pr-2 py-1 flex items-center mt-0.5">
          <Folder className="w-3.5 h-3.5 text-[#4E6778] mr-2 flex-shrink-0" />
          <input
            autoFocus
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            onBlur={handleAddChildSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddChildSubmit();
              if (e.key === 'Escape') { setIsAddingChild(false); setChildName(''); }
            }}
            className="flex-1 min-w-0 bg-slate-100 dark:bg-surface4/20 text-[#4E6778] dark:text-slate-400 text-[12px] px-1.5 py-1 rounded outline-none border border-[#4E6778] dark:border-slate-400"
            placeholder="Sub-collection..."
          />
        </div>
      )}
    </div>
  );
}
