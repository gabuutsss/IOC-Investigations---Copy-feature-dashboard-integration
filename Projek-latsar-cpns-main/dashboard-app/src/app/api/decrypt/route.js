// file: src/app/api/decrypt/route.js
import { NextResponse } from 'next/server';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

export async function POST(request) {
  try {
    const { encryptedText } = await request.json();
    
    if (!encryptedText) {
      return NextResponse.json({ error: "Tidak ada teks untuk didekripsi" }, { status: 400 });
    }

    // Memecah teks format (iv:encrypted_data)
    const textParts = encryptedText.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedData = Buffer.from(textParts.join(':'), 'hex');
    
    // Proses Dekripsi
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.slice(0, 32)), iv);
    let decrypted = decipher.update(encryptedData);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    return NextResponse.json({ decryptedText: decrypted.toString() });

  } catch (error) {
    return NextResponse.json({ error: "Kunci salah atau data rusak" }, { status: 500 });
  }
}