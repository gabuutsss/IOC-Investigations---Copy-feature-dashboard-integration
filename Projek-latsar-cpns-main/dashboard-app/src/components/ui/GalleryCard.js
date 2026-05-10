"use client";

import React from 'react';
import Link from 'next/link';
import { ChevronsRight } from 'lucide-react';
import NewAssetCard from './NewAssetCard';

export default function GalleryCard({
  title,
  collectionId,
  links = [],
  readOnly = false,
  onCardClick,
  onEdited,
  onDeleted,
  onPinChanged
}) {
  if (!links || links.length === 0) return null;

  return (
    <div className="group/card relative w-full max-w-[30vw] min-w-[380px] mx-auto pt-6 pb-6">
      {/* Outer Container with Size Constraints */}
      <div className="bg-[#EAEFF2] dark:bg-surface2/50 rounded-[2.5rem] p-6 pr-4 pt-8 pb-12 shadow-inner border border-white/20 dark:border-surface4/10 relative transition-all duration-500 hover:shadow-2xl hover:shadow-brand/5 overflow-visible">

        {/* Scrollable Area - Height Constraint */}
        <div className="max-h-[30vh] overflow-y-auto pr-4 custom-scrollbar flex flex-col gap-2">
          {links.map((link) => (
            <NewAssetCard
              key={link.id}
              linkData={link}
              currentCollectionId={collectionId}
              variant="compact"
              readOnly={readOnly}
              onClick={() => onCardClick && onCardClick(link)}
              onEdited={onEdited}
              onDeleted={onDeleted}
              onPinChanged={onPinChanged}
            />
          ))}
        </div>

        {/* Action Button: View All (Top Right) */}
        {collectionId && (
          <Link
            href={`/collection/${collectionId}`}
            className="absolute -top-4 -right-4 w-12 h-12 bg-[#58B9FF] text-black rounded-full shadow-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 z-10 group/btn border-4 border-surface1"
          >
            <ChevronsRight className="w-6 h-6 group-hover/btn:translate-x-1 transition-transform" strokeWidth={3} />
          </Link>
        )}

        {/* Title Badge (Bottom Left) */}
        <div className="absolute -bottom-4 left-6 bg-[#87A2B0] text-[#0A1217] px-6 py-3 rounded-[1.5rem] shadow-xl z-10 border-[3px] border-surface1 transform -rotate-1 hover:rotate-0 transition-transform duration-300">
          <span className="text-xs font-black uppercase tracking-[0.1em] whitespace-nowrap">
            {title}
          </span>
        </div>
      </div>
    </div>
  );
}
