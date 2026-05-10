// file: src/app/api/collections/route.js
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

// ── Helper: ambil session user yang sedang login ───────────────
async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

// GET: Ambil koleksi berdasarkan visibilitas dan status login
export async function GET(request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const hierarchical = searchParams.get('hierarchical') === 'true';
    const isTrash = searchParams.get('isTrash') === 'true';
    const isTemplateOnly = searchParams.get('isTemplate') === 'true';

    let whereClause = {
      deletedAt: isTrash ? { not: null } : null
    };

    if (isTemplateOnly) {
      whereClause.isTemplate = true;
      if (!user) {
        whereClause.visibility = 'PUBLIC';
      } else if (user.role !== 'ADMIN') {
        whereClause.visibility = { in: ['PUBLIC', 'MEMBER'] };
      }
      
      const collections = await prisma.collection.findMany({
        where: whereClause,
        orderBy: { position: 'asc' },
        include: {
          links: {
            select: { id: true, title: true, color: true }
          },
          parent: {
            select: { id: true, name: true }
          },
          _count: { select: { links: true } }
        }
      });
      return NextResponse.json(collections);
    } else if (!user) {
      // Guest: Hanya PUBLIC Template Collection
      whereClause.visibility = 'PUBLIC';
      whereClause.isTemplate = true;
    } else {
      // User: Koleksi milik sendiri (Non-Template)
      whereClause.userId = user.id;
      whereClause.isTemplate = false;
    }

    if (hierarchical) {
      whereClause.parentId = null; // Hanya root untuk level pertama hierarki

      // Filter visibility untuk count
      let linkCountFilter = {};
      if (!user) {
        linkCountFilter = { where: { visibility: 'PUBLIC' } };
      } else if (user.role !== 'ADMIN') {
        linkCountFilter = { where: { visibility: { in: ['PUBLIC', 'MEMBER'] } } };
      }

      const collections = await prisma.collection.findMany({
        where: whereClause,
        orderBy: { position: 'asc' },
        include: {
          children: {
            where: { deletedAt: isTrash ? { not: null } : null },
            orderBy: { position: 'asc' },
            include: {
              _count: { 
                select: { 
                  links: linkCountFilter 
                } 
              }
            }
          },
          _count: { 
            select: { 
              links: linkCountFilter 
            } 
          }
        }
      });
      return NextResponse.json(collections);
    }

    // Flat list
    const collections = await prisma.collection.findMany({
      where: whereClause,
      orderBy: [{ position: 'asc' }, { id: 'asc' }]
    });
    return NextResponse.json(collections);

  } catch (error) {
    return NextResponse.json({ error: "Gagal mengambil data koleksi" }, { status: 500 });
  }
}

// POST: Buat koleksi baru atas nama user yang sedang login
export async function POST(request) {
  try {
    const user = await getSessionUser();
    // Middleware sudah memblokir non-login, tapi double-check di sini
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Nama koleksi tidak boleh kosong" }, { status: 400 });
    }

    // Hitung position berikutnya dalam scope yang sama (parentId yang sama)
    const lastCollection = await prisma.collection.findFirst({
      where: {
        userId: user.id,
        parentId: body.parentId ?? null
      },
      orderBy: { position: 'desc' }
    });
    const nextPosition = lastCollection ? lastCollection.position + 1 : 0;

    const newCollection = await prisma.collection.create({
      data: {
        name: body.name.trim(),
        type: body.type || 'GROUP',
        parentId: body.parentId ?? null,
        position: nextPosition,
        // Jika ini adalah Master Template, jangan hubungkan ke user tertentu (isolate)
        userId: body.isTemplate ? null : user.id,
        visibility: body.visibility || 'PRIVATE',
        isTemplate: body.isTemplate || false
      }
    });

    return NextResponse.json({
      message: "Koleksi berhasil dibuat!",
      data: newCollection
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}