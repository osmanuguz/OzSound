import { describe, it, expect } from 'vitest';
import { formatTime, useMusicStore } from '../store/useMusicStore';
import { publishTrackSchema } from '../schemas/trackSchema';

describe('OzSound Müzik Platformu', () => {
  it('süre formatlamasını doğru yapar', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(194)).toBe('3:14');
  });

  it('Zod şarkı yayınlama şemasını doğrular', () => {
    expect(
      publishTrackSchema.safeParse({ title: 'A', artist: 'B', genre: 'Akustik' }).success
    ).toBe(false);
    expect(
      publishTrackSchema.safeParse({
        title: 'Gece Yarısı',
        artist: 'Osman Uğuz',
        genre: 'Indie / Alternatif',
      }).success
    ).toBe(true);
  });

  it('beğeni ve yorum ekleme işlemlerini günceller', () => {
    const firstId = useMusicStore.getState().tracks[0].id;
    const beforeLikes = useMusicStore.getState().tracks[0].likes;
    useMusicStore.getState().toggleLike(firstId);
    expect(useMusicStore.getState().tracks[0].likes).toBe(beforeLikes + 1);

    useMusicStore.getState().addComment(firstId, 'Osman', 'Harika mix!', 30);
    expect(useMusicStore.getState().tracks[0].comments[0].text).toBe('Harika mix!');
  });
});
