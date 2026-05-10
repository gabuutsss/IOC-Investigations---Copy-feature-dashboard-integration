import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// PUT: Untuk meng-ACC user (Ubah status ke ACTIVE)
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json(); // Mengirim { status: "ACTIVE" }

    const updatedUser = await prisma.user.update({
      where: { id: id },
      data: { 
        status: body.status,
        role: body.role
      }
    });

    return NextResponse.json({ message: `User ${updatedUser.username} berhasil di-${body.status}` });
  } catch (error) {
    return NextResponse.json({ error: "Gagal memperbarui user" }, { status: 500 });
  }
}

// DELETE: Untuk menghapus user
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await prisma.user.delete({ where: { id: id } });
    return NextResponse.json({ message: "User berhasil dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Gagal menghapus user" }, { status: 500 });
  }
}