// file: src/app/api/collections/[id]/route.js
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

// ── Helper: ambil session user ─────────────────────────────────
async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

// ── Helper: verifikasi kepemilikan koleksi ─────────────────────
async function verifyOwnership(collectionId, user) {
  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    select: { userId: true, isTemplate: true }
  });
  if (!collection) return { error: "Koleksi tidak ditemukan", status: 404 };
  
  // Master Template: Hanya Admin yang bisa kelola
  if (collection.isTemplate) {
    if (user.role !== 'ADMIN') return { error: "Akses ditolak: Hanya Admin yang dapat mengelola master template", status: 403 };
    return { ok: true };
  }

  // Koleksi Biasa: Harus milik user tersebut
  if (collection.userId !== user.id) return { error: "Akses ditolak: bukan milik Anda", status: 403 };
  return { ok: true };
}

// GET: Ambil satu koleksi beserta children dan links-nya (publik, tanpa auth)
export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    const { id } = await params;

    // Visibility filter untuk links di dalam koleksi
    let linkVisibility = {};
    if (!user) {
      linkVisibility = { visibility: 'PUBLIC' };
    } else if (user.role !== 'ADMIN') {
      linkVisibility = { visibility: { in: ['PUBLIC', 'MEMBER'] } };
    }

    const collection = await prisma.collection.findUnique({
      where: { id: parseInt(id) },
      include: {
        links: {
          where: linkVisibility,
          orderBy: [{ isGlobalPinned: 'desc' }, { isCategoryPinned: 'desc' }, { createdAt: 'desc' }],
          include: { credentials: true, collections: true }
        },
        children: {
          orderBy: { position: 'asc' },
          include: {
            links: {
              where: linkVisibility,
              orderBy: [{ isGlobalPinned: 'desc' }, { isCategoryPinned: 'desc' }, { createdAt: 'desc' }],
              include: { credentials: true, collections: true }
            }
          }
        },
        parent: { select: { id: true, name: true } }
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksi tidak ditemukan" }, { status: 404 });
    }

    // Ambil Global Pins milik owner koleksi ini
    const globalPins = await prisma.link.findMany({
      where: {
        userId: collection.userId,
        isGlobalPinned: true,
        ...linkVisibility
      },
      include: { credentials: true, collections: true }
    });

    // Gabungkan dengan links koleksi (hindari duplikasi)
    const existingIds = new Set(collection.links.map(l => l.id));
    const mergedLinks = [...collection.links];
    
    globalPins.forEach(gp => {
      if (!existingIds.has(gp.id)) {
        mergedLinks.push(gp);
      }
    });

    // Sortir hasil gabungan: Pinned Global > Pinned di Koleksi Ini > Terbaru
    mergedLinks.sort((a, b) => {
      // Prioritas 1: Global Pin
      if (a.isGlobalPinned !== b.isGlobalPinned) return b.isGlobalPinned ? 1 : -1;
      
      // Prioritas 2: Pin Spesifik Koleksi (Contextual)
      const aPinnedHere = (a.pinnedCollectionIds || "").includes(`,${id},`);
      const bPinnedHere = (b.pinnedCollectionIds || "").includes(`,${id},`);
      if (aPinnedHere !== bPinnedHere) return bPinnedHere ? 1 : -1;

      // Prioritas 3: Waktu Pembuatan
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    collection.links = mergedLinks;

    return NextResponse.json(collection);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Rename atau pindahkan posisi — hanya pemilik koleksi
export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const collectionId = parseInt(id);
    const body = await request.json();

    // Verifikasi kepemilikan
    const ownership = await verifyOwnership(collectionId, user);
    if (ownership.error) {
      return NextResponse.json({ error: ownership.error }, { status: ownership.status });
    }

    // Handle reorder: move_up / move_down
    if (body.action === 'move_up' || body.action === 'move_down') {
      const current = await prisma.collection.findUnique({ where: { id: collectionId } });

      const siblings = await prisma.collection.findMany({
        where: {
          parentId: current.parentId,
          userId: user.id
        },
        orderBy: { position: 'asc' }
      });

      const currentIdx = siblings.findIndex(s => s.id === collectionId);
      const targetIdx = body.action === 'move_up' ? currentIdx - 1 : currentIdx + 1;

      if (targetIdx < 0 || targetIdx >= siblings.length) {
        return NextResponse.json({ message: "Posisi sudah di batas" });
      }

      const target = siblings[targetIdx];

      await prisma.$transaction([
        prisma.collection.update({ where: { id: collectionId }, data: { position: target.position } }),
        prisma.collection.update({ where: { id: target.id }, data: { position: current.position } }),
      ]);

      return NextResponse.json({ message: "Posisi berhasil diperbarui" });
    }

    // Handle update fields
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Nama tidak boleh kosong" }, { status: 400 });
    }

    const updated = await prisma.collection.update({
      where: { id: collectionId },
      data: { 
        name: body.name.trim(),
        type: body.type || undefined,
        parentId: body.parentId !== undefined ? body.parentId : undefined,
        visibility: body.visibility || undefined
      }
    });

    return NextResponse.json({ message: "Koleksi berhasil diperbarui", data: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Hapus koleksi — hanya pemilik koleksi
export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const collectionId = parseInt(id);

    // Verifikasi kepemilikan
    const ownership = await verifyOwnership(collectionId, user);
    if (ownership.error) {
      return NextResponse.json({ error: ownership.error }, { status: ownership.status });
    }

    // Hapus (children ikut terhapus karena onDelete: Cascade di schema)
    await prisma.collection.delete({ where: { id: collectionId } });
    return NextResponse.json({ message: "Koleksi berhasil dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Gagal menghapus koleksi" }, { status: 500 });
  }
}