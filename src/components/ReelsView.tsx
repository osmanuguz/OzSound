import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Heart,
  ListPlus,
  Music2,
  Pause,
  Play,
  Share2,
  Upload,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TRACK_GENRE_LIST, type Track, type TrackGenre } from '../types/music';
import type { AppLang } from '../lib/i18n';
import { formatTime } from '../store/useMusicStore';
import { getActiveLyricIndex, parseTimedLyricsWithInterludes } from '../lib/timedLyrics';
import { getAudioBlob, saveAudioBlob } from '../lib/audioDb';
import { fetchCommunityAudio } from '../lib/cloudSync';

interface ReelsViewProps {
  tracks: Track[];
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  followedArtists: string[];
  darkMode: boolean;
  lang: AppLang;
  canUploadVideo: boolean;
  isArtistVerified: (artistName?: string | null) => boolean;
  onPlayTrackAt: (track: Track, startSec: number) => void;
  onPauseAudio: () => void;
  onTogglePlayPause: () => void;
  onToggleLike: (trackId: string) => void;
  onToggleFollow: (artist: string) => void;
  onOpenPlaylistPicker: (track: Track) => void;
  onCopyLink: (track: Track) => void;
  onOpenDetail: (track: Track) => void;
  onSelectArtist: (artist: string) => void;
  onUploadVideoReel: (payload: {
    title: string;
    genre: Exclude<TrackGenre, 'Tümü'>;
    description: string;
    durationSec: number;
    file: File;
  }) => Promise<void>;
}

const isVideoReelTrack = (tr: Track) => Boolean(tr.tags?.includes('reel-video'));

export const ReelsView: React.FC<ReelsViewProps> = ({
  tracks,
  activeTrackId,
  isPlaying,
  currentTime,
  duration,
  followedArtists,
  darkMode,
  lang,
  canUploadVideo,
  isArtistVerified,
  onPlayTrackAt,
  onPauseAudio,
  onTogglePlayPause,
  onToggleLike,
  onToggleFollow,
  onOpenPlaylistPicker,
  onCopyLink,
  onOpenDetail,
  onSelectArtist,
  onUploadVideoReel,
}) => {
  const isEn = lang === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const lastAutoStartedRef = useRef<string | null>(null);

  const [visibleIndex, setVisibleIndex] = useState(0);
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoPausedMap, setVideoPausedMap] = useState<Record<string, boolean>>({});

  // Video yükleme modalı
  const [uploadOpen, setUploadOpen] = useState(false);
  const [reelTitle, setReelTitle] = useState('');
  const [reelGenre, setReelGenre] = useState<Exclude<TrackGenre, 'Tümü'>>('Akustik');
  const [reelDesc, setReelDesc] = useState('');
  const [reelFile, setReelFile] = useState<File | null>(null);
  const [reelPreviewUrl, setReelPreviewUrl] = useState<string | null>(null);
  const [reelDurationSec, setReelDurationSec] = useState<number>(30);
  const [reelError, setReelError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Video Reels en üstte, ardından sözlü & kapaklı şarkılar
  const reelTracks = useMemo(() => {
    return [...tracks].sort((a, b) => {
      const vidA = isVideoReelTrack(a) ? 10 : 0;
      const vidB = isVideoReelTrack(b) ? 10 : 0;
      if (vidB !== vidA) return vidB - vidA;
      const scoreA = (a.lyrics ? 2 : 0) + (a.coverImageUrl ? 1 : 0);
      const scoreB = (b.lyrics ? 2 : 0) + (b.coverImageUrl ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.plays - a.plays;
    });
  }, [tracks]);

  const chorusStartFor = (tr: Track) => {
    if (tr.durationSec < 45) return 0;
    return Math.min(Math.max(15, Math.round(tr.durationSec * 0.28)), tr.durationSec - 20);
  };

  // Görünür video reel için Blob URL'sini IndexedDB veya Firestore'dan yükle
  useEffect(() => {
    const tr = reelTracks[visibleIndex];
    if (!tr || !isVideoReelTrack(tr)) return;
    if (videoUrls[tr.id]) return;

    let cancelled = false;
    (async () => {
      try {
        let blob = await getAudioBlob(tr.id);
        if (!blob && tr.hasCloudAudio) {
          blob = await fetchCommunityAudio(tr.id);
          if (blob) {
            await saveAudioBlob(tr.id, blob).catch(() => {});
          }
        }
        if (blob && !cancelled) {
          const url = URL.createObjectURL(blob);
          setVideoUrls((prev) => ({ ...prev, [tr.id]: url }));
        }
      } catch {
        // sessizce geç
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visibleIndex, reelTracks, videoUrls]);

  // Görünür Reel değiştiğinde video veya nakarat sesini otomatik oynat
  useEffect(() => {
    const current = reelTracks[visibleIndex];
    if (!current) return;

    // Diğer tüm videoları duraklat
    Object.entries(videoRefs.current).forEach(([id, vid]) => {
      if (vid && id !== current.id) {
        vid.pause();
      }
    });

    if (isVideoReelTrack(current)) {
      onPauseAudio();
      lastAutoStartedRef.current = current.id;
      const vid = videoRefs.current[current.id];
      if (vid) {
        vid.muted = videoMuted;
        vid.play().catch(() => {
          // Tarayıcı otomatik sesli oynatmayı engellerse sessiz başlat
          vid.muted = true;
          setVideoMuted(true);
          vid.play().catch(() => {});
        });
        setVideoPausedMap((prev) => ({ ...prev, [current.id]: false }));
      }
    } else {
      if (lastAutoStartedRef.current === current.id) return;
      lastAutoStartedRef.current = current.id;
      onPlayTrackAt(current, chorusStartFor(current));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIndex, reelTracks, videoUrls]);

  // Dikey kaydırmada aktif Reel'i algıla
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) {
              setVisibleIndex(idx);
            }
          }
        }
      },
      { root, threshold: [0.6, 0.85] }
    );

    reelTracks.forEach((tr) => {
      const el = itemRefs.current[tr.id];
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [reelTracks]);

  const scrollToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(reelTracks.length - 1, nextIdx));
    const tr = reelTracks[clamped];
    if (!tr) return;
    itemRefs.current[tr.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleVideoFileChange = (file: File | null) => {
    setReelError(null);
    if (reelPreviewUrl) {
      URL.revokeObjectURL(reelPreviewUrl);
      setReelPreviewUrl(null);
    }
    if (!file) {
      setReelFile(null);
      return;
    }
    if (!file.type.startsWith('video/')) {
      setReelError(isEn ? 'Please select an MP4/WebM video file.' : 'Lütfen MP4 veya WebM video seç.');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      setReelError(
        isEn
          ? 'Video must be under 18 MB (ideal: 15-45s vertical clip).'
          : 'Video en fazla 18 MB olabilir (ideal: 15-45 sn dikey performans).'
      );
      return;
    }
    setReelFile(file);
    const preview = URL.createObjectURL(file);
    setReelPreviewUrl(preview);
    if (!reelTitle.trim()) {
      setReelTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 60));
    }
  };

  const handleSubmitVideoReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelFile) {
      setReelError(isEn ? 'Please choose a video first.' : 'Önce bir video seç.');
      return;
    }
    const cleanTitle = reelTitle.trim();
    if (!cleanTitle) {
      setReelError(isEn ? 'Please enter a title.' : 'Lütfen bir başlık yaz.');
      return;
    }
    setUploading(true);
    setReelError(null);
    try {
      await onUploadVideoReel({
        title: cleanTitle,
        genre: reelGenre,
        description: reelDesc.trim(),
        durationSec: Math.max(5, Math.round(reelDurationSec || 30)),
        file: reelFile,
      });
      setUploadOpen(false);
      setReelTitle('');
      setReelDesc('');
      setReelFile(null);
      if (reelPreviewUrl) {
        URL.revokeObjectURL(reelPreviewUrl);
        setReelPreviewUrl(null);
      }
      setVisibleIndex(0);
      setTimeout(() => scrollToIndex(0), 150);
    } catch (err) {
      setReelError(err instanceof Error ? err.message : 'Video yüklenemedi.');
    } finally {
      setUploading(false);
    }
  };

  if (reelTracks.length === 0) {
    return (
      <div className="flex h-[70vh] items-center justify-center text-sm text-neutral-500">
        {isEn ? 'No tracks available for Reels yet.' : 'Reels akışı için henüz parça bulunmuyor.'}
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center">
      {/* Üst Hızlı Çubuk: Video Reel Paylaş */}
      {canUploadVideo && (
        <div className="mb-3 flex w-full items-center justify-between rounded-2xl border border-[#242429] bg-[#131316] px-3.5 py-2.5 text-white">
          <div className="min-w-0">
            <div className="text-xs font-bold">
              {isEn ? 'Share your performance' : 'Gitar / Sahne Performansı Paylaş'}
            </div>
            <div className="truncate text-[11px] text-neutral-400">
              {isEn ? 'Upload a vertical video reel (max 18 MB)' : 'Kısa dikey video klip yükle (maks. 18 MB)'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
          >
            <Video className="h-3.5 w-3.5" />
            {isEn ? '+ Video Reel' : '+ Video Paylaş'}
          </button>
        </div>
      )}

      {/* Masaüstü yukarı/aşağı hızlı geçiş butonları */}
      <div className="pointer-events-none fixed right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 md:flex lg:right-[22rem]">
        <button
          type="button"
          onClick={() => scrollToIndex(visibleIndex - 1)}
          disabled={visibleIndex <= 0}
          title={isEn ? 'Previous Reel' : 'Önceki Reel'}
          className={`pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-30 ${
            darkMode
              ? 'border-[#242429] bg-[#131316]/90 text-neutral-200 hover:border-[#ff5500] hover:text-[#ff5500]'
              : 'border-neutral-300 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
          }`}
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToIndex(visibleIndex + 1)}
          disabled={visibleIndex >= reelTracks.length - 1}
          title={isEn ? 'Next Reel' : 'Sonraki Reel'}
          className={`pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-30 ${
            darkMode
              ? 'border-[#242429] bg-[#131316]/90 text-neutral-200 hover:border-[#ff5500] hover:text-[#ff5500]'
              : 'border-neutral-300 bg-white/90 text-neutral-800 hover:border-[#ff5500]'
          }`}
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Dikey Snap-Scroll Reels Akışı */}
      <div
        ref={containerRef}
        className="h-[calc(100vh-14.5rem)] w-full snap-y snap-mandatory overflow-y-auto scroll-smooth rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {reelTracks.map((tr, idx) => {
          const isVideo = isVideoReelTrack(tr);
          const videoUrl = videoUrls[tr.id];
          const isVideoPaused = Boolean(videoPausedMap[tr.id]);
          const isCurr = activeTrackId === tr.id;
          const playingThis = isVideo ? !isVideoPaused && visibleIndex === idx : isCurr && isPlaying;
          const isFollowed = followedArtists.includes(tr.artist);
          const totalSec = isCurr && duration > 0 ? duration : tr.durationSec;
          const shownSec = isCurr ? currentTime : chorusStartFor(tr);
          const pct = totalSec > 0 ? Math.min(100, (shownSec / totalSec) * 100) : 0;

          const parsedLyrics = parseTimedLyricsWithInterludes(tr.lyrics, totalSec);
          const activeLineIdx =
            isCurr && parsedLyrics.length > 0
              ? getActiveLyricIndex(parsedLyrics, shownSec)
              : -1;
          const activeLine = activeLineIdx >= 0 ? parsedLyrics[activeLineIdx] : null;
          const nextLine =
            activeLineIdx >= 0 && activeLineIdx + 1 < parsedLyrics.length
              ? parsedLyrics[activeLineIdx + 1]
              : parsedLyrics.find((l) => !l.isInterlude) ?? null;

          return (
            <div
              key={`reel-${tr.id}`}
              ref={(el) => {
                itemRefs.current[tr.id] = el;
              }}
              data-reel-index={idx}
              className="relative flex h-[calc(100vh-14.5rem)] w-full snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[#242429] bg-[#0B0B0D] text-white"
            >
              {/* Video Reel ise Tam Ekran <video>, değilse Bulanık Kapak */}
              {isVideo && videoUrl ? (
                <video
                  ref={(el) => {
                    videoRefs.current[tr.id] = el;
                  }}
                  src={videoUrl}
                  playsInline
                  loop
                  muted={videoMuted}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : tr.coverImageUrl ? (
                <img
                  src={tr.coverImageUrl}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2b1408] via-[#121216] to-[#0B0B0D]" />
              )}
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
                  isVideo && videoUrl
                    ? 'from-black/45 via-transparent to-black/85'
                    : 'from-black/55 via-black/35 to-black/90'
                }`}
              />

              {/* Üst Bar: Video Reel / Nakarat Akışı Rozeti + Ses & Sıra */}
              <div className="relative z-10 flex items-center justify-between px-4 pt-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] font-bold tracking-wide text-neutral-100 backdrop-blur-md">
                  {isVideo ? (
                    <Video className="h-3.5 w-3.5 text-[#ff5500]" />
                  ) : (
                    <Disc3
                      className={`h-3.5 w-3.5 text-[#ff5500] ${playingThis ? 'animate-spin' : ''}`}
                    />
                  )}
                  {isVideo
                    ? isEn
                      ? 'Video Reel'
                      : 'Video Performans'
                    : isEn
                      ? 'Chorus Reels'
                      : 'Nakarat Reels'}
                </span>
                <div className="flex items-center gap-2">
                  {isVideo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextMuted = !videoMuted;
                        setVideoMuted(nextMuted);
                        const vid = videoRefs.current[tr.id];
                        if (vid) vid.muted = nextMuted;
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md"
                      title={videoMuted ? 'Sesi Aç' : 'Sessize Al'}
                    >
                      {videoMuted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-neutral-300 backdrop-blur-md">
                    {idx + 1} / {reelTracks.length}
                  </span>
                </div>
              </div>

              {/* Orta Dokunma Alanı */}
              <div
                onClick={() => {
                  if (isVideo) {
                    const vid = videoRefs.current[tr.id];
                    if (!vid) return;
                    if (vid.paused) {
                      onPauseAudio();
                      vid.play().catch(() => {});
                      setVideoPausedMap((prev) => ({ ...prev, [tr.id]: false }));
                    } else {
                      vid.pause();
                      setVideoPausedMap((prev) => ({ ...prev, [tr.id]: true }));
                    }
                  } else if (isCurr) {
                    onTogglePlayPause();
                  } else {
                    onPlayTrackAt(tr, chorusStartFor(tr));
                  }
                }}
                className="relative z-10 flex flex-1 cursor-pointer flex-col items-center justify-center px-6 text-center"
              >
                {isVideo ? (
                  !videoUrl ? (
                    <div className="rounded-full bg-black/60 px-4 py-2 text-xs font-semibold text-neutral-300 backdrop-blur-md">
                      {isEn ? 'Loading video...' : 'Video yükleniyor...'}
                    </div>
                  ) : isVideoPaused ? (
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ff5500]/90 text-white shadow-xl">
                      <Play className="ml-0.5 h-7 w-7 fill-current" />
                    </span>
                  ) : null
                ) : (
                  <>
                    <div
                      className={`relative h-44 w-44 overflow-hidden rounded-2xl border border-white/15 shadow-2xl transition-transform duration-300 sm:h-52 sm:w-52 ${
                        playingThis ? 'scale-100' : 'scale-95 opacity-85'
                      }`}
                    >
                      {tr.coverImageUrl ? (
                        <img
                          src={tr.coverImageUrl}
                          alt={tr.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ff5500] to-[#1e100a] text-4xl font-black text-white">
                          {tr.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      {!playingThis && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-lg">
                            <Play className="ml-0.5 h-6 w-6 fill-current" />
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 min-h-[64px] max-w-[300px] space-y-1.5">
                      {activeLine && !activeLine.isInterlude ? (
                        <>
                          <p className="text-base font-extrabold leading-snug text-white drop-shadow">
                            {activeLine.text}
                          </p>
                          {nextLine &&
                            !nextLine.isInterlude &&
                            nextLine.text !== activeLine.text && (
                              <p className="text-xs font-medium text-white/50">{nextLine.text}</p>
                            )}
                        </>
                      ) : nextLine && !nextLine.isInterlude ? (
                        <p className="text-sm font-semibold text-white/75">{nextLine.text}</p>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55">
                          <Music2 className="h-3.5 w-3.5 text-[#ff5500]" />
                          {tr.genre} · {formatTime(tr.durationSec)}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Sağ Dikey Aksiyon Şeridi */}
              <div className="absolute bottom-24 right-3.5 z-20 flex flex-col items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleLike(tr.id)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition ${
                      tr.likedByMe
                        ? 'border-[#ff5500] bg-[#ff5500]/25 text-[#ff5500]'
                        : 'border-white/15 bg-black/45 text-white hover:border-[#ff5500]'
                    }`}
                  >
                    <Heart className={`h-5 w-5 ${tr.likedByMe ? 'fill-current' : ''}`} />
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-neutral-200">
                    {tr.likes}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPlaylistPicker(tr)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:border-[#ff5500] hover:text-[#ff5500]">
                    <ListPlus className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isEn ? 'List' : 'Liste'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFollow(tr.artist)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition ${
                      isFollowed
                        ? 'border-[#ff5500] bg-[#ff5500]/25 text-[#ff5500]'
                        : 'border-white/15 bg-black/45 text-white hover:border-[#ff5500]'
                    }`}
                  >
                    {isFollowed ? (
                      <UserCheck className="h-5 w-5" />
                    ) : (
                      <UserPlus className="h-5 w-5" />
                    )}
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isFollowed
                      ? isEn
                        ? 'Following'
                        : 'Takipte'
                      : isEn
                        ? 'Follow'
                        : 'Takip'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onCopyLink(tr)}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:border-[#ff5500]">
                    <Share2 className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-300">
                    {isEn ? 'Share' : 'Paylaş'}
                  </span>
                </button>
              </div>

              {/* Alt Bilgi + Tamamını Dinle */}
              <div className="relative z-10 space-y-2.5 px-4 pb-4 pr-16">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectArtist(tr.artist)}
                    className="cursor-pointer truncate text-sm font-extrabold text-white hover:text-[#ff5500]"
                  >
                    {tr.artist}
                  </button>
                  {isArtistVerified(tr.artist) && (
                    <span
                      title="OzSound Doğrulandı"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-[10px] font-black text-white"
                    >
                      ✓
                    </span>
                  )}
                  <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-200">
                    {tr.genre}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-base font-bold text-white">{tr.title}</div>
                    {isVideo && tr.description ? (
                      <div className="truncate text-[11px] text-neutral-300">{tr.description}</div>
                    ) : (
                      <div className="text-[11px] tabular-nums text-neutral-400">
                        {formatTime(shownSec)} / {formatTime(totalSec)} ·{' '}
                        {tr.plays.toLocaleString('tr-TR')} {isEn ? 'plays' : 'dinlenme'}
                      </div>
                    )}
                  </div>
                  {!isVideo && (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(tr)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      {playingThis ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                      {isEn ? 'Full Track' : 'Tamamını Dinle'}
                    </button>
                  )}
                </div>

                {!isVideo && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-[#ff5500] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Video Reel Yükleme Modalı (Mat 2A) */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !uploading && setUploadOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#242429] bg-[#131316] p-5 text-neutral-100 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Video className="h-4 w-4 text-[#ff5500]" />
                {isEn ? 'Upload Video Reel' : 'Video Performans Reel Yükle'}
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
                className="cursor-pointer rounded-full p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitVideoReel} className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#34343B] bg-[#0B0B0D] p-4 text-center transition hover:border-[#ff5500]">
                <Upload className="h-5 w-5 text-[#ff5500]" />
                <span className="text-xs font-semibold">
                  {reelFile
                    ? `${reelFile.name} (${(reelFile.size / (1024 * 1024)).toFixed(1)} MB)`
                    : isEn
                      ? 'Select vertical MP4 / WebM video (max 18 MB)'
                      : 'Gitar / sahne videosu seç (MP4 / WebM, maks. 18 MB)'}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => handleVideoFileChange(e.target.files?.[0] ?? null)}
                />
              </label>

              {reelPreviewUrl && (
                <video
                  src={reelPreviewUrl}
                  controls
                  playsInline
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) setReelDurationSec(dur);
                  }}
                  className="max-h-48 w-full rounded-xl bg-black object-contain"
                />
              )}

              <input
                type="text"
                value={reelTitle}
                onChange={(e) => setReelTitle(e.target.value)}
                placeholder={
                  isEn
                    ? 'Title (e.g. Acoustic Guitar Improv)'
                    : 'Başlık (örn. Akustik Gitar Doğaçlama)'
                }
                className="w-full rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
              />

              <select
                value={reelGenre}
                onChange={(e) => setReelGenre(e.target.value as Exclude<TrackGenre, 'Tümü'>)}
                className="w-full rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
              >
                {TRACK_GENRE_LIST.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={reelDesc}
                onChange={(e) => setReelDesc(e.target.value)}
                placeholder={
                  isEn ? 'Short caption (optional)...' : 'Kısa açıklama (isteğe bağlı)...'
                }
                className="w-full rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 text-xs text-white focus:border-[#ff5500] focus:outline-none"
              />

              {reelError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-300">
                  {reelError}
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full cursor-pointer rounded-full bg-[#ff5500] py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {uploading
                  ? isEn
                    ? 'Uploading Video Reel...'
                    : 'Video Reel Yükleniyor...'
                  : isEn
                    ? 'Publish Video Reel'
                    : 'Video Reel Yayınla'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
