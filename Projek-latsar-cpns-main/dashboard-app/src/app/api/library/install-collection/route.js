import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { masterCollectionId } = await request.json();
    if (!masterCollectionId) return NextResponse.json({ error: "Master Collection ID required" }, { status: 400 });

    const masterId = parseInt(masterCollectionId);

    // 1. Ambil data master yang akan di-install (bisa Kategori atau Group)
    const targetMaster = await prisma.collection.findUnique({
      where: { id: masterId },
      include: {
        links: { include: { credentials: true } },
        parent: true,
        children: {
          include: {
            links: { include: { credentials: true } }
          }
        }
      }
    });

    if (!targetMaster || !targetMaster.isTemplate) {
      return NextResponse.json({ error: "Master Collection tidak ditemukan" }, { status: 404 });
    }

    // 2. Cek apakah root dari instalasi ini sudah pernah di-install
    const alreadyInstalledRoot = await prisma.collection.findFirst({
      where: { 
        userId: user.id, 
        masterCollectionId: targetMaster.id,
        deletedAt: null 
      }
    });

    if (alreadyInstalledRoot) {
      return NextResponse.json({ error: "Paket ini sudah terpasang di Vault Anda" }, { status: 400 });
    }

    // 3. Fungsi Helper untuk mendapatkan atau membuat link tanpa redundansi
    const installLinkToCollection = async (mLink, userColId) => {
      // Cek apakah user sudah punya link ini (berdasarkan masterLinkId)
      const existingUserLink = await prisma.link.findFirst({
        where: { userId: user.id, masterLinkId: mLink.id, deletedAt: null }
      });

      if (existingUserLink) {
        // Jika sudah ada, cukup hubungkan ke koleksi baru ini (jika belum terhubung)
        await prisma.link.update({
          where: { id: existingUserLink.id },
          data: {
            collections: {
              connect: { id: userColId }
            }
          }
        });
      } else {
        // Jika belum ada, buat clone baru
        await prisma.link.create({
          data: {
            title: mLink.title,
            url: mLink.url,
            color: mLink.color,
            tags: mLink.tags,
            noteContent: mLink.noteContent,
            userId: user.id,
            isTemplate: false,
            visibility: 'PRIVATE',
            masterLinkId: mLink.id,
            lastSyncedAt: new Date(),
            collections: {
              connect: { id: userColId }
            },
            credentials: {
              create: mLink.credentials.map(c => ({
                label: c.label,
                username: c.username,
                password: c.password,
                isDefault: c.isDefault
              }))
            }
          }
        });
      }
    };

    // 4. Fungsi Helper untuk menginstall koleksi tunggal (Category atau Group)
    const installSingleCollection = async (mCol, parentId = null) => {
      // Cek apakah koleksi ini sudah ada di user
      let userCol = await prisma.collection.findFirst({
        where: { 
          userId: user.id, 
          masterCollectionId: mCol.id, 
          parentId: parentId,
          deletedAt: null 
        }
      });

      if (!userCol) {
        // Tentukan posisi baru
        const lastCol = await prisma.collection.findFirst({
          where: { userId: user.id, parentId: parentId },
          orderBy: { position: 'desc' }
        });
        const nextPos = lastCol ? lastCol.position + 1 : 0;

        // Buat koleksi baru
        userCol = await prisma.collection.create({
          data: {
            name: mCol.name,
            type: mCol.type,
            userId: user.id,
            parentId: parentId,
            isTemplate: false,
            masterCollectionId: mCol.id,
            visibility: 'PRIVATE',
            position: nextPos
          }
        });
      }

      // Install links milik koleksi ini
      if (mCol.links && mCol.links.length > 0) {
        for (const l of mCol.links) {
          await installLinkToCollection(l, userCol.id);
        }
      }

      return userCol;
    };

    // 5. ALUR UTAMA INSTALASI
    if (targetMaster.type === 'CATEGORY') {
      // KASUS A: Install Kategori (Root)
      // 1. Install Kategorinya sendiri
      const userCat = await installSingleCollection(targetMaster, null);

      // 2. Install semua Children (Group) di bawahnya
      if (targetMaster.children && targetMaster.children.length > 0) {
        for (const childGroup of targetMaster.children) {
          await installSingleCollection(childGroup, userCat.id);
        }
      }
    } else {
      // KASUS B: Install Group
      // 1. Pastikan Parent Category ter-install (jika ada)
      let parentId = null;
      if (targetMaster.parent) {
        const userCat = await installSingleCollection(targetMaster.parent, null);
        parentId = userCat.id;
      }

      // 2. Install Group-nya
      await installSingleCollection(targetMaster, parentId);
    }

    // 6. Update Stats Clone Count untuk Master
    await prisma.collection.update({
      where: { id: targetMaster.id },
      data: { clones: { increment: 1 } }
    });

    return NextResponse.json({
      message: "Paket berhasil ditambahkan ke Vault Anda!",
      success: true
    }, { status: 201 });

  } catch (error) {
    console.error("Install Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
