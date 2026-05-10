import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const idInt = parseInt(id);

    // Cari link asli (bisa jadi template atau personal)
    const link = await prisma.link.findUnique({
      where: { id: idInt }
    });

    if (!link) {
      return NextResponse.json({ error: "Link tidak ditemukan" }, { status: 404 });
    }

    // Update clicks pada link itu sendiri
    await prisma.link.update({
      where: { id: idInt },
      data: { clicks: { increment: 1 } }
    });

    // JIKA ini adalah link hasil clone, kita juga ingin menambah clicks pada Master-nya
    if (link.masterLinkId) {
      await prisma.link.update({
        where: { id: link.masterLinkId },
        data: { clicks: { increment: 1 } }
      }).catch(() => {}); // Abaikan jika master sudah dihapus
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
