"use client";
import React, { useState } from 'react';
import {
  LayoutDashboard, FolderKanban, Moon, Sun, LogOut, ChevronsLeft, ChevronsRight, Plus, Settings, Users, Library, Trash2, ShieldCheck
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import Logo from './Logo';
import SidebarItem from './SidebarItem';
import SidebarCollectionItem from './SidebarCollectionItem';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import LinkPickerModal from './LinkPickerModal';

export default function Sidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  theme,
  toggleTheme,
  collections = [],
  links = [],
  onRefreshLinks,
  onRefreshCollections,
  onAddCollection,
  onRenameCollection,
  onDeleteCollection,
  onMoveUpCollection,
  onMoveDownCollection,
  onAddChildCollection,
  onAddNewLink, // function to open AssetFormModal
  isGuest = false
}) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const [isAddingCollection, setIsAddingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [isHovered, setIsHovered] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isMoving, setIsMoving] = useState(false);

  // Deteksi Collection Aktif dari URL: /collection/[id]
  const activeCollectionId = pathname.startsWith('/collection/')
    ? parseInt(pathname.split('/').pop())
    : null;

  // Modal states
  const [collectionToDelete, setCollectionToDelete] = useState(null);
  const [isDeletingCollection, setIsDeletingCollection] = useState(false);
  const [pickerCollectionId, setPickerCollectionId] = useState(null);
  const [linkToRemove, setLinkToRemove] = useState(null); // { linkId, collectionId, title }
  const [isRemovingLink, setIsRemovingLink] = useState(false);

  const isInteracting = isAddingCollection || !!pickerCollectionId || !!collectionToDelete || !!linkToRemove || isRenaming || isMoving;
  const isOpen = isSidebarOpen || isHovered || isInteracting;

  const handleAddCollectionSubmit = async () => {
    if (newCollectionName.trim()) {
      await onAddCollection(newCollectionName.trim());
    }
    setIsAddingCollection(false);
    setNewCollectionName("");
  };

  const confirmDeleteCollection = async () => {
    if (!collectionToDelete) return;
    setIsDeletingCollection(true);
    try {
      await onDeleteCollection(collectionToDelete.id);
      onRefreshCollections();
    } catch (e) { console.error(e); } finally {
      setIsDeletingCollection(false);
      setCollectionToDelete(null);
    }
  };

  const handleAddExistingLink = async (linkId, collectionId) => {
    try {
      await fetch(`/api/links/${linkId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_collection', collectionId })
      });
      onRefreshLinks();
    } catch (e) { console.error(e); }
  };

  const confirmRemoveLinkFromCollection = async () => {
    if (!linkToRemove) return;
    setIsRemovingLink(true);
    try {
      await fetch(`/api/links/${linkToRemove.linkId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove_collection', collectionId: linkToRemove.collectionId })
      });
      onRefreshLinks();
    } catch (e) { console.error(e); } finally {
      setIsRemovingLink(false);
      setLinkToRemove(null);
    }
  };

  return (
    <>
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative ${isOpen ? 'w-64' : 'w-[80px]'} m-4 rounded-[2rem] bg-surface2/90 backdrop-blur-xl border border-surface4/20 flex flex-col justify-between py-8 transition-all duration-300 z-20 whitespace-nowrap shadow-2xl overflow-visible`}
      >
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Header Sidebar: Lock/Unlock Button */}
          <div className="px-5 mb-2 group/lock relative">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`flex items-center justify-center p-2 rounded-xl transition-all duration-300 ${isSidebarOpen ? 'bg-brand/10 text-brand' : 'text-text2 hover:bg-surface4/20'}`}
            >
              {isSidebarOpen ? <ChevronsLeft className="w-5 h-5" /> : <ChevronsRight className="w-5 h-5" />}
              {isOpen && (
                <span className={`ml-2 text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                  {isSidebarOpen ? 'Locked' : 'Unlock'}
                </span>
              )}
            </button>
            {!isSidebarOpen && (
              <div className="fixed left-[105px] px-3 py-1.5 bg-text1 text-surface1 text-[10px] font-bold rounded-lg opacity-0 group-hover/lock:opacity-100 pointer-events-none transition-all duration-200 translate-x-[-10px] group-hover/lock:translate-x-0 whitespace-nowrap z-[110] shadow-xl border border-surface4/20 uppercase tracking-tighter">
                {isSidebarOpen ? 'Unlock Sidebar' : 'Lock Sidebar'}
                <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-text1 rotate-45"></div>
              </div>
            )}
          </div>

          <div className={`flex-1 overflow-y-auto px-2 py-4 space-y-6 custom-scrollbar`}>
            {/* Main Navigation */}
            <div className="space-y-0.5">
              <h3 className={`text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-4 transition-opacity duration-300 ${!isOpen ? 'opacity-0' : 'opacity-100'}`}>
                Vault Explorer
              </h3>
              <div onClick={() => router.push('/')}>
                <SidebarItem
                  icon={LayoutDashboard}
                  label="All Links"
                  collapsed={!isOpen}
                  isActive={pathname === '/'}
                />
              </div>
              {!isGuest && (
                <div onClick={() => router.push('/dashboard')}>
                  <SidebarItem
                    icon={FolderKanban}
                    label="Dashboard"
                    collapsed={!isOpen}
                    isActive={pathname === '/dashboard'}
                  />
                </div>
              )}
              <div onClick={() => router.push('/ioc')}>
                <SidebarItem
                  icon={ShieldCheck}
                  label="IOC Investigator"
                  collapsed={!isOpen}
                  isActive={pathname === '/ioc'}
                />
              </div>
              {!isGuest && (
                <div onClick={() => router.push('/library')}>
                  <SidebarItem
                    icon={Library}
                    label="Preset Store"
                    collapsed={!isOpen}
                    isActive={pathname === '/library'}
                  />
                </div>
              )}
              {!isGuest && (
                <div onClick={() => router.push('/trash')}>
                  <SidebarItem
                    icon={Trash2}
                    label="Trash"
                    collapsed={!isOpen}
                    isActive={pathname === '/trash'}
                  />
                </div>
              )}
              {session?.user?.role === 'ADMIN' && (
                <>
                  <div onClick={() => router.push('/admin/users')}>
                    <SidebarItem
                      icon={Users}
                      label="User Management"
                      collapsed={!isOpen}
                      isActive={pathname === '/admin/users'}
                    />
                  </div>
                  <div onClick={() => router.push('/admin/library')}>
                    <SidebarItem
                      icon={Library}
                      label="Master Manager"
                      collapsed={!isOpen}
                      isActive={pathname === '/admin/library'}
                    />
                  </div>
                </>
              )}
            </div>

            {/* My Vaults Section */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between px-4 mb-2 group/title">
                <h3 className={`text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-opacity duration-300 ${!isOpen ? 'opacity-0' : 'opacity-100'}`}>
                  My Vaults
                </h3>
                {isOpen && !isGuest && (
                  <button
                    onClick={() => setIsAddingCollection(true)}
                    className="p-1 rounded bg-slate-100 dark:bg-surface4/20 text-slate-400 hover:text-brand transition-all opacity-0 group-hover/title:opacity-100"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {isAddingCollection && isOpen && (
                  <div className="px-2 mb-2">
                    <input
                      autoFocus
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      onBlur={handleAddCollectionSubmit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddCollectionSubmit();
                        if (e.key === 'Escape') setIsAddingCollection(false);
                      }}
                      className="w-full bg-slate-100 dark:bg-surface4/20 text-text1 text-[13px] px-3 py-2 rounded-xl outline-none border border-brand/30 shadow-inner"
                      placeholder="Nama koleksi..."
                    />
                  </div>
                )}

                {collections.map((col) => (
                  <SidebarCollectionItem
                    key={col.id}
                    collection={col}
                    allLinks={links}
                    collapsed={!isOpen}
                    activeCollectionId={activeCollectionId}
                    setIsInteracting={setIsRenaming}
                    onRename={onRenameCollection}
                    onDelete={(id, name) => setCollectionToDelete({ id, name })}
                    onMoveUp={async (id) => {
                      setIsMoving(true);
                      await onMoveUpCollection(id);
                      setIsMoving(false);
                    }}
                    onMoveDown={async (id) => {
                      setIsMoving(true);
                      await onMoveDownCollection(id);
                      setIsMoving(false);
                    }}
                    onAddChild={onAddChildCollection}
                    onAddLink={(id) => setPickerCollectionId(id)}
                    onRemoveLink={(linkId, collectionId, title) => setLinkToRemove({ linkId, collectionId, title })}
                    readOnly={isGuest}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Section */}
        <div className="border-t border-surface4/20 pt-2 px-2 space-y-0.5 mt-auto">
          {!isGuest && (
            <div onClick={() => router.push('/settings')}>
              <SidebarItem 
                icon={Settings} 
                label="Settings" 
                collapsed={!isOpen} 
                isActive={pathname === '/settings'} 
              />
            </div>
          )}
          <div onClick={toggleTheme}>
            <SidebarItem icon={theme === 'light' ? Moon : Sun} label="Tema Sistem" collapsed={!isOpen} />
          </div>
          {session && (
            <div onClick={() => signOut({ callbackUrl: '/' })}>
              <SidebarItem icon={LogOut} label="Sign Out" collapsed={!isOpen} />
            </div>
          )}
        </div>
      </aside>

      {/* Modals */}
      <ConfirmDeleteModal
        isOpen={!!collectionToDelete}
        title={`Hapus koleksi "${collectionToDelete?.name}"?`}
        description="Semua sub-koleksi di dalamnya juga akan terhapus. Tindakan ini tidak dapat dibatalkan."
        isDeleting={isDeletingCollection}
        onCancel={() => setCollectionToDelete(null)}
        onConfirm={confirmDeleteCollection}
      />

      <ConfirmDeleteModal
        isOpen={!!linkToRemove}
        title={`Keluarkan "${linkToRemove?.title}"?`}
        description="Link ini akan dikeluarkan dari sub-collection ini, namun tidak akan dihapus dari sistem."
        isDeleting={isRemovingLink}
        onCancel={() => setLinkToRemove(null)}
        onConfirm={confirmRemoveLinkFromCollection}
      />

      <LinkPickerModal
        isOpen={!!pickerCollectionId}
        onClose={() => setPickerCollectionId(null)}
        collectionId={pickerCollectionId}
        allLinks={links}
        onAddExistingLink={handleAddExistingLink}
        onAddNewLink={(id) => {
          setPickerCollectionId(null);
          onAddNewLink(id);
        }}
      />
    </>
  );
}