// file: src/app/api/links/[id]/route.js
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
const IV_LENGTH = 16;

function encryptText(text) {
  if (!text) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.slice(0, 32)), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

// Helper: verifikasi kepemilikan link
async function verifyLinkOwnership(linkId, user) {
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    select: { userId: true, isTemplate: true }
  });
  if (!link) return { error: "Link tidak ditemukan", status: 404 };

  // Khusus Template Master: Hanya Admin yang bisa edit/hapus (walau userId null)
  if (link.isTemplate) {
    if (user.role !== 'ADMIN') return { error: "Akses ditolak: Hanya Admin yang dapat mengelola master template", status: 403 };
    return { ok: true };
  }

  // Aset Biasa/Clone: Harus milik user yang login
  if (link.userId !== user.id) return { error: "Akses ditolak: bukan milik Anda", status: 403 };
  return { ok: true };
}

// PUT: Update link — hanya pemilik link
export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const idInt = parseInt(id);

    // Verifikasi kepemilikan
    const ownership = await verifyLinkOwnership(idInt, user);
    if (ownership.error) {
      return NextResponse.json({ error: ownership.error }, { status: ownership.status });
    }

    // Tangani aksi relasi many-to-many
    if (body.action === 'add_collection' && body.collectionId) {
      await prisma.link.update({
        where: { id: idInt },
        data: { collections: { connect: [{ id: parseInt(body.collectionId) }] } }
      });
      return NextResponse.json({ success: true });
    }

    if (body.action === 'remove_collection' && body.collectionId) {
      await prisma.link.update({
        where: { id: idInt },
        data: { collections: { disconnect: [{ id: parseInt(body.collectionId) }] } }
      });
      return NextResponse.json({ success: true });
    }

    if (body.action === 'restore') {
      await prisma.link.update({
        where: { id: idInt },
        data: { deletedAt: null }
      });
      return NextResponse.json({ success: true, message: "Link berhasil dipulihkan" });
    }

    if (body.action === 'sync_master' && body.masterLinkId) {
      const mode = body.mode || 'reset'; // 'reset' or 'sync'
      
      const master = await prisma.link.findUnique({
        where: { id: parseInt(body.masterLinkId) },
        include: { credentials: true }
      });

      if (!master) return NextResponse.json({ error: "Master tidak ditemukan" }, { status: 404 });
      if (!master.isTemplate) return NextResponse.json({ error: "Aset ini bukan merupakan template master" }, { status: 400 });

      if (mode === 'reset') {
        // RESET TOTAL: Timpa semuanya
        const updatedLink = await prisma.link.update({
          where: { id: idInt },
          data: {
            title: master.title,
            url: master.url,
            color: master.color,
            tags: master.tags,
            noteContent: master.noteContent,
            lastSyncedAt: new Date(),
            credentials: {
              deleteMany: {},
              create: master.credentials.map(c => ({
                label: c.label,
                username: c.username,
                password: c.password,
                isDefault: c.isDefault
              }))
            }
          },
          include: { credentials: true }
        });
        return NextResponse.json({ success: true, message: "Aset berhasil di-reset ke versi Master", data: updatedLink });
      } else {
        // SYNC (MERGE): Update metadata, simpan data user
        const currentLink = await prisma.link.findUnique({
          where: { id: idInt },
          include: { credentials: true }
        });

        await prisma.link.update({
          where: { id: idInt },
          data: {
            title: master.title,
            url: master.url,
            color: master.color,
            tags: master.tags,
            // Keep user note if it exists, otherwise use master note
            noteContent: currentLink.noteContent || master.noteContent,
            lastSyncedAt: new Date(),
          }
        });

        // Sync Credentials (Smart Merge)
        for (const mCred of master.credentials) {
          const existing = currentLink.credentials.find(c => 
            c.label === mCred.label && c.username === mCred.username
          );

          if (existing) {
            // Update existing credential if it matches master
            await prisma.credential.update({
              where: { id: existing.id },
              data: {
                password: mCred.password,
                isDefault: mCred.isDefault
              }
            });
          } else {
            // Add new credential from master
            await prisma.credential.create({
              data: {
                linkId: idInt,
                label: mCred.label,
                username: mCred.username,
                password: mCred.password,
                isDefault: mCred.isDefault
              }
            });
          }
        }

        const updatedLink = await prisma.link.findUnique({
          where: { id: idInt },
          include: { credentials: true }
        });

        return NextResponse.json({ success: true, message: "Aset berhasil disinkronkan (Data user tetap terjaga)", data: updatedLink });
      }
    }

    let updateData = { ...body };
    delete updateData.credentials;
    delete updateData.id;
    delete updateData.noteUsername; // Legacy
    delete updateData.notePassword; // Legacy
    delete updateData.collectionId; // Diabaikan di update normal, gunakan connect/disconnect
    delete updateData.currentCollectionId; // Metadata frontend, bukan field DB
    delete updateData.action;
    delete updateData.clones;
    delete updateData.masterLink;

    if (body.noteContent !== undefined) {
      updateData.noteContent = body.noteContent ? encryptText(body.noteContent) : null;
    }

    // Logika Pin Per Koleksi
    if (body.isCategoryPinned !== undefined && body.currentCollectionId) {
      const existingLink = await prisma.link.findUnique({ 
        where: { id: idInt },
        select: { pinnedCollectionIds: true }
      });
      let pinnedIds = existingLink?.pinnedCollectionIds || "";
      const targetId = `,${body.currentCollectionId},`;

      if (body.isCategoryPinned) {
        // Tambah ke daftar pin
        if (!pinnedIds.includes(targetId)) {
          if (pinnedIds === "") pinnedIds = targetId;
          else {
             // Pastikan format tetap konsisten ,id1,id2,
             if (!pinnedIds.endsWith(',')) pinnedIds += ',';
             pinnedIds += `${body.currentCollectionId},`;
             if (!pinnedIds.startsWith(',')) pinnedIds = ',' + pinnedIds;
          }
        }
      } else {
        // Hapus dari daftar pin
        pinnedIds = pinnedIds.replace(targetId, ",");
        if (pinnedIds === "," || pinnedIds === "") pinnedIds = "";
      }
      updateData.pinnedCollectionIds = pinnedIds;
      // Removed: updateData.isCategoryPinned = pinnedIds !== ""; // Legacy sync - removing this to prevent global pin visual everywhere
    } else if (body.isCategoryPinned !== undefined) {
       // Jika tidak ada context collectionId, gunakan behavior lama (global category pin)
       updateData.isCategoryPinned = body.isCategoryPinned;
    }

    // Sync Credentials jika ada
    if (body.credentials && Array.isArray(body.credentials)) {
      const existingLink = await prisma.link.findUnique({
        where: { id: idInt },
        include: { credentials: true }
      });

      const oldCredsMap = {};
      if (existingLink?.credentials) {
        existingLink.credentials.forEach(c => oldCredsMap[c.id] = c);
      }

      const credentialsPayload = body.credentials.map(cred => {
        const oldCred = oldCredsMap[cred.id];
        let finalPassword = oldCred ? oldCred.password : null;
        if (cred.password && cred.password.trim() !== '') {
          finalPassword = encryptText(cred.password);
        }
        return {
          id: cred.id || undefined,
          label: cred.label || 'Akun Utama',
          username: cred.username || null,
          password: finalPassword,
          isDefault: cred.isDefault || false
        };
      });

      const incomingIds = credentialsPayload.filter(c => c.id).map(c => c.id);

      await prisma.$transaction([
        prisma.credential.deleteMany({
          where: { linkId: idInt, id: { notIn: incomingIds } }
        }),
        ...credentialsPayload.map(cred => {
          if (cred.id) {
            return prisma.credential.update({
              where: { id: cred.id },
              data: {
                label: cred.label,
                username: cred.username,
                password: cred.password,
                isDefault: cred.isDefault
              }
            });
          } else {
            return prisma.credential.create({
              data: {
                linkId: idInt,
                label: cred.label,
                username: cred.username,
                password: cred.password,
                isDefault: cred.isDefault
              }
            });
          }
        })
      ]);
    }

    const updatedLink = await prisma.link.update({
      where: { id: idInt },
      data: updateData,
      include: { credentials: true }
    });

    return NextResponse.json({ message: "Link berhasil diperbarui", data: updatedLink });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Hapus link — hanya pemilik link
export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const idInt = parseInt(id);
    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get('permanent') === 'true';

    // Verifikasi kepemilikan
    const ownership = await verifyLinkOwnership(idInt, user);
    if (ownership.error) {
      return NextResponse.json({ error: ownership.error }, { status: ownership.status });
    }

    if (permanent) {
      await prisma.link.delete({ where: { id: idInt } });
      return NextResponse.json({ message: "Link berhasil dihapus secara permanen" });
    } else {
      await prisma.link.update({
        where: { id: idInt },
        data: { deletedAt: new Date() }
      });
      return NextResponse.json({ message: "Link dipindahkan ke tempat sampah" });
    }
  } catch (error) {
    return NextResponse.json({ error: "Gagal memproses penghapusan link" }, { status: 500 });
  }
}