import { supabase } from './supabase';

/** Зменшує фото до maxSize пікселів (щоб не витрачати безкоштовне сховище) */
async function shrink(file: File, maxSize: number, type: 'image/jpeg' | 'image/png'): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Не вдалося обробити фото'))), type, 0.85),
  );
}

/** Завантажує зображення у сховище й повертає публічну адресу */
export async function uploadImage(
  bucket: 'avatars' | 'branding',
  folder: string,
  file: File,
  opts: { maxSize?: number; keepTransparency?: boolean } = {},
): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Оберіть файл зображення');
  const png = opts.keepTransparency ?? false;
  const blob = await shrink(file, opts.maxSize ?? 512, png ? 'image/png' : 'image/jpeg');
  const path = `${folder}/${Date.now()}.${png ? 'png' : 'jpg'}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: png ? 'image/png' : 'image/jpeg',
    upsert: true,
  });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
