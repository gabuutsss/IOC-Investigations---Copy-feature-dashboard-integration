import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

// POST: Install/Clone a master asset into user's vault
export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { masterLinkId } = await request.json();
    if (!masterLinkId) return NextResponse.json({ error: "Master Link ID required" }, { status: 400 });

    // 1. Ambil data master link
    const masterLink = await prisma.link.findUnique({
      where: { id: masterLinkId },
      include: { credentials: true }
    });

    if (!masterLink || !masterLink.isTemplate) {
      return NextResponse.json({ error: "Master Link tidak ditemukan" }, { status: 404 });
    }

    // 2. Cek apakah user sudah punya clone ini (opsional, tapi bagus untuk mencegah duplikat)
    const existingClone = await prisma.link.findFirst({
      where: { 
        userId: user.id, 
        masterLinkId: masterLinkId,
        deletedAt: null 
      }
    });

    if (existingClone) {
      return NextResponse.json({ error: "Aset ini sudah ada di Vault Anda" }, { status: 400 });
    }

    // 3. Clone data ke vault user
    const newLink = await prisma.link.create({
      data: {
        title: masterLink.title,
        url: masterLink.url,
        color: masterLink.color,
        tags: masterLink.tags,
        noteContent: masterLink.noteContent,
        userId: user.id,
        isTemplate: false,
        visibility: 'PRIVATE',
        masterLinkId: masterLink.id,
        lastSyncedAt: new Date(),
        credentials: {
          create: masterLink.credentials.map(c => ({
            label: c.label,
            username: c.username,
            password: c.password,
            isDefault: c.isDefault
          }))
        }
      }
    });

    return NextResponse.json({
      message: "Aset berhasil di-install ke Vault Anda!",
      data: newLink
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
