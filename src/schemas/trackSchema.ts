import { z } from 'zod';

export const publishTrackSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Şarkı adı en az 2 karakter olmalıdır')
    .max(70, 'Şarkı adı en fazla 70 karakter olabilir'),
  artist: z
    .string()
    .trim()
    .min(2, 'Sanatçı / Grup adı en az 2 karakter olmalıdır')
    .max(50, 'Sanatçı adı en fazla 50 karakter olabilir'),
  genre: z.enum([
    'Türkçe Pop',
    'Indie / Alternatif',
    'Rap / Hip-Hop',
    'Anadolu Rock',
    'Lo-Fi / Beat',
    'Akustik',
  ]),
  description: z.string().trim().max(260, 'Açıklama en fazla 260 karakter olabilir').optional().default(''),
  lyrics: z.string().trim().max(3000, 'Şarkı sözleri çok uzun').optional().default(''),
});

export type PublishTrackFormValues = z.infer<typeof publishTrackSchema>;

export const commentSchema = z.object({
  author: z.string().trim().min(2, 'Ad en az 2 karakter olmalıdır').max(30),
  text: z.string().trim().min(2, 'Yorum en az 2 karakter olmalıdır').max(220),
});
