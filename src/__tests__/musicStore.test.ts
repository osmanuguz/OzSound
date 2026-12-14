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
    const testId = 'test-track-1';
    useMusicStore.getState().publishTrack({
      id: testId,
      title: 'Test Şarkı',
      artist: 'Osman Uğuz',
      genre: 'Akustik',
      coverGradient: 'bg-neutral-800',
      durationSec: 150,
      plays: 1,
      likes: 0,
      audioType: 'synth',
      waveform: [0.3, 0.6, 0.4],
      comments: [],
      createdAt: '2026-12-14',
      isUserUploaded: true,
    });
    const beforeLikes = useMusicStore.getState().tracks.find((t) => t.id === testId)!.likes;
    useMusicStore.getState().toggleLike(testId);
    expect(useMusicStore.getState().tracks.find((t) => t.id === testId)!.likes).toBe(beforeLikes + 1);

    useMusicStore.getState().addComment(testId, 'Osman', 'Harika mix!', 30);
    expect(useMusicStore.getState().tracks.find((t) => t.id === testId)!.comments[0].text).toBe('Harika mix!');
  });
});
