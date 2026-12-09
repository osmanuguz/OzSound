import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Compass,
  Headphones,
  Heart,
  ListMusic,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatTime, useMusicStore } from './store/useMusicStore';
import { SynthTrackPlayer } from './lib/audioEngine';
import { deleteAudioBlob, getAudioBlob } from './lib/audioDb';
import { WaveformBars } from './components/WaveformBars';
import { UploadTrackModal } from './components/UploadTrackModal';
import { PlayerBar, type SpatialMode } from './components/PlayerBar';
import type { Track, TrackGenre } from './types/music';

const GENRES: TrackGenre[] = [
  'Tümü',
  'Türkçe Pop',
  'Indie / Alternatif',
  'Rap / Hip-Hop',
  'Anadolu Rock',
  'Lo-Fi / Beat',
  'Akustik',
];

type NavTab = 'kesfet' | 'listeler' | 'studyo';

export default function App() {
  const {
    tracks,
    playlists,
    activeTrackId,
    isPlaying,
    selectedGenre,
    searchQuery,
    setSelectedGenre,
    setSearchQuery,
    playTrack,
    togglePlayPause,
    playNext,
    playPrev,
    toggleLike,
    addComment,
    publishTrack,
    deleteTrack,
    createPlaylist,
    toggleTrackInPlaylist,
  } = useMusicStore();

  const [tab, setTab] = useState<NavTab>('kesfet');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailTrackId, setDetailTrackId] = useState<string | null>(null);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [spatialMode, setSpatialMode] = useState<SpatialMode>('atmos_hrtf');

  const synthRef = useRef<SynthTrackPlayer | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const spatialNodesRef = useRef<{
    panner: PannerNode;
    bass: BiquadFilterNode;
    treble: BiquadFilterNode;
  } | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeTrackId) || null,
    [tracks, activeTrackId]
  );

  const detailTrack = useMemo(
    () => tracks.find((t) => t.id === detailTrackId) || null,
    [tracks, detailTrackId]
  );

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (selectedGenre !== 'Tümü' && t.genre !== selectedGenre) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.artist.toLowerCase().includes(q) &&
        !t.genre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tracks, selectedGenre, searchQuery]);

  // Web Audio 3D Spatial (HRTF) + EQ effect node updates
  useEffect(() => {
    if (!synthRef.current) synthRef.current = new SynthTrackPlayer();
    synthRef.current.setVolume(volume);
    if (htmlAudioRef.current) htmlAudioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const nodes = spatialNodesRef.current;
    if (!nodes || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    if (spatialMode === 'atmos_hrtf') {
      nodes.panner.positionX.setTargetAtTime(0.4, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-1.2, now, 0.1);
      nodes.bass.gain.setTargetAtTime(3.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(2.5, now, 0.1);
    } else if (spatialMode === 'concert') {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-2.6, now, 0.1);
      nodes.bass.gain.setTargetAtTime(4.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(3.0, now, 0.1);
    } else if (spatialMode === 'bass_boost') {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(-0.5, now, 0.1);
      nodes.bass.gain.setTargetAtTime(7.5, now, 0.1);
      nodes.treble.gain.setTargetAtTime(1.0, now, 0.1);
    } else {
      nodes.panner.positionX.setTargetAtTime(0, now, 0.1);
      nodes.panner.positionZ.setTargetAtTime(0, now, 0.1);
      nodes.bass.gain.setTargetAtTime(0, now, 0.1);
      nodes.treble.gain.setTargetAtTime(0, now, 0.1);
    }
  }, [spatialMode]);

  // Playback engine (uploaded MP3/WAV via HTML5 Audio + HRTF Spatial Node, or Synth loop)
  useEffect(() => {
    let cancelled = false;
    synthRef.current?.stop();

    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }

    if (!activeTrack || !isPlaying) return;

    if (activeTrack.audioType === 'uploaded') {
      (async () => {
        const blob = await getAudioBlob(activeTrack.id);
        if (cancelled) return;
        if (!blob) {
          synthRef.current?.start('indie');
          return;
        }
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;

        if (!htmlAudioRef.current) {
          const audio = new Audio();
          audio.crossOrigin = 'anonymous';
          htmlAudioRef.current = audio;

          // Wire real Web Audio HRTF 3D Spatial Panner + EQ to uploaded audio
          try {
            const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new Ctx();
            audioCtxRef.current = ctx;
            const src = ctx.createMediaElementSource(audio);
            const bass = ctx.createBiquadFilter();
            bass.type = 'lowshelf';
            bass.frequency.value = 180;
            const treble = ctx.createBiquadFilter();
            treble.type = 'highshelf';
            treble.frequency.value = 3500;
            const panner = ctx.createPanner();
            panner.panningModel = 'HRTF';
            panner.distanceModel = 'inverse';
            src.connect(bass);
            bass.connect(treble);
            treble.connect(panner);
            panner.connect(ctx.destination);
            spatialNodesRef.current = { panner, bass, treble };
          } catch {}
        }

        const audio = htmlAudioRef.current;
        if (audioCtxRef.current?.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
        audio.src = url;
        audio.volume = volume;
        audio.currentTime = 0;
        audio.play().catch(() => {});
      })();
    } else {
      synthRef.current?.start(activeTrack.synthPreset || 'lofi');
    }

    return () => {
      cancelled = true;
      synthRef.current?.stop();
    };
  }, [activeTrack?.id, isPlaying]);

  // Progress timer
  useEffect(() => {
    if (!isPlaying || !activeTrack) return;
    const id = window.setInterval(() => {
      if (activeTrack.audioType === 'uploaded' && htmlAudioRef.current) {
        setCurrentTime(htmlAudioRef.current.currentTime);
        if (htmlAudioRef.current.ended) playNext();
      } else {
        setCurrentTime((prev) => {
          if (prev + 1 >= activeTrack.durationSec) {
            playNext();
            return 0;
          }
          return prev + 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying, activeTrack, playNext]);

  const handleTrackPlayClick = (track: Track) => {
    if (activeTrackId === track.id) {
      togglePlayPause();
    } else {
      setCurrentTime(0);
      playTrack(track.id);
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (activeTrack?.audioType === 'uploaded' && htmlAudioRef.current) {
      htmlAudioRef.current.currentTime = sec;
    }
  };

  const studioStats = useMemo(() => {
    const totalPlays = tracks.reduce((sum, t) => sum + t.plays, 0);
    const totalLikes = tracks.reduce((sum, t) => sum + t.likes, 0);
    const myTracks = tracks.filter((t) => t.isUserUploaded);
    return { totalPlays, totalLikes, myTracks };
  }, [tracks]);

  return (
    <div className="min-h-screen bg-zinc-950 pb-32 text-zinc-100">
      {/* Üst Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-lg font-black text-white shadow-lg shadow-orange-500/20">
              ♫
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">OzSound</div>
              <div className="text-[11px] text-zinc-400">Ücretsiz Bağımsız Müzik Platformu</div>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/70 p-1 sm:flex">
            <button
              type="button"
              onClick={() => setTab('kesfet')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'kesfet' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" /> Keşfet
            </button>
            <button
              type="button"
              onClick={() => setTab('listeler')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'listeler' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ListMusic className="h-3.5 w-3.5" /> Çalma Listeleri
            </button>
            <button
              type="button"
              onClick={() => setTab('studyo')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'studyo' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Sanatçı Stüdyosu
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-orange-500/20 transition hover:opacity-95"
          >
            <Upload className="h-3.5 w-3.5" /> Şarkı Yayınla
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 via-zinc-900 to-orange-950/40 p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
                <Headphones className="h-3.5 w-3.5" /> 3D Uzamsal Ses (Atmos HRTF) Destekli • %100 Ücretsiz
              </div>
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                Şarkını Sınırsız &amp; Ücretsiz Yayınla
              </h1>
              <p className="max-w-xl text-sm text-zinc-400">
                Bağımsız şarkıcılar ve beatmaker&apos;lar için sıfır komisyonlu Türkçe müzik sahnesi.
                MP3/WAV dosyanı yükle, dalga formlu oynatıcıyla paylaş, 3D Uzamsal Ses ile dinlet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Sparkles className="h-4 w-4 text-orange-600" /> Hemen İlk Şarkını Yükle
            </button>
          </div>
        </section>

        {/* Mobil Sekme Çubuğu */}
        <div className="flex gap-1.5 sm:hidden">
          {(['kesfet', 'listeler', 'studyo'] as NavTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 cursor-pointer rounded-lg py-2 text-xs font-semibold ${
                tab === t ? 'bg-orange-500 text-white' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              {t === 'kesfet' ? 'Keşfet' : t === 'listeler' ? 'Listeler' : 'Stüdyo'}
            </button>
          ))}
        </div>

        {/* 1. KEŞFET SEKMESİ */}
        {tab === 'kesfet' && (
          <section className="space-y-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Şarkı, sanatçı veya tür ara..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {GENRES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGenre(g)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedGenre === g
                        ? 'bg-orange-500 text-white'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {filteredTracks.map((track) => {
                const isCurrent = activeTrackId === track.id;
                const progress = isCurrent ? currentTime / Math.max(track.durationSec, 1) : 0;

                return (
                  <article
                    key={track.id}
                    className={`rounded-2xl border p-4 transition ${
                      isCurrent
                        ? 'border-orange-500/50 bg-zinc-900'
                        : 'border-zinc-800/80 bg-zinc-900/60 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      {/* Kapak + Oynat */}
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                        {track.coverImageUrl ? (
                          <img
                            src={track.coverImageUrl}
                            alt={track.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${track.coverGradient} text-2xl text-white`}
                          >
                            ♫
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTrackPlayClick(track)}
                          aria-label={`${track.title} oynat`}
                          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/35 text-white transition hover:bg-black/50"
                        >
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 shadow-lg">
                            {isCurrent && isPlaying ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="ml-0.5 h-4 w-4" />
                            )}
                          </span>
                        </button>
                      </div>

                      {/* Başlık + Waveform */}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-white">{track.title}</h3>
                            <p className="text-xs text-zinc-400">
                              {track.artist} • <span className="text-orange-400">{track.genre}</span>
                              {track.isUserUploaded && (
                                <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                                  SENİN YÜKLEMEN
                                </span>
                              )}
                            </p>
                          </div>
                          <span className="text-xs text-zinc-500">
                            {formatTime(track.durationSec)} • {track.plays.toLocaleString('tr-TR')} dinlenme
                          </span>
                        </div>

                        <WaveformBars
                          bars={track.waveform}
                          progressRatio={progress}
                          isActive={isCurrent}
                          onSeek={(ratio) => {
                            if (!isCurrent) playTrack(track.id);
                            handleSeek(Math.round(ratio * track.durationSec));
                          }}
                        />

                        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-zinc-400">
                          <button
                            type="button"
                            onClick={() => toggleLike(track.id)}
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-rose-400"
                          >
                            <Heart
                              className={`h-3.5 w-3.5 ${
                                track.likedByMe ? 'fill-rose-500 text-rose-500' : ''
                              }`}
                            />
                            {track.likes}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDetailTrackId(detailTrackId === track.id ? null : track.id)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Sözler &amp; Yorumlar ({track.comments.length})
                          </button>
                          {playlists[0] && (
                            <button
                              type="button"
                              onClick={() => toggleTrackInPlaylist(playlists[0].id, track.id)}
                              className="inline-flex cursor-pointer items-center gap-1 hover:text-orange-400"
                            >
                              <ListMusic className="h-3.5 w-3.5" />
                              {playlists[0].trackIds.includes(track.id)
                                ? 'Listede ✓'
                                : 'Listeye Ekle'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Açılır Sözler & Yorumlar */}
                    {detailTrackId === track.id && detailTrack && (
                      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-zinc-800 pt-4 md:grid-cols-2">
                        <div>
                          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                            Şarkı Sözleri &amp; Hikaye
                          </h4>
                          {detailTrack.description && (
                            <p className="mb-2 text-xs text-zinc-300">{detailTrack.description}</p>
                          )}
                          <pre className="whitespace-pre-wrap rounded-xl bg-zinc-950 p-3 font-sans text-xs leading-relaxed text-zinc-300">
                            {detailTrack.lyrics || 'Bu parça için henüz şarkı sözü eklenmemiş.'}
                          </pre>
                        </div>

                        <div className="space-y-3">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                            Dinleyici Yorumları
                          </h4>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!commentAuthor.trim() || !commentText.trim()) return;
                              addComment(detailTrack.id, commentAuthor, commentText, Math.floor(currentTime));
                              setCommentText('');
                            }}
                            className="flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              value={commentAuthor}
                              onChange={(e) => setCommentAuthor(e.target.value)}
                              placeholder="Adın"
                              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white sm:w-28"
                            />
                            <input
                              type="text"
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              placeholder="Yorum yaz..."
                              className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                            />
                            <button
                              type="submit"
                              className="cursor-pointer rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Gönder
                            </button>
                          </form>

                          <div className="max-h-40 space-y-2 overflow-y-auto">
                            {detailTrack.comments.length === 0 ? (
                              <p className="text-xs text-zinc-500">İlk yorumu sen yap!</p>
                            ) : (
                              detailTrack.comments.map((c) => (
                                <div key={c.id} className="rounded-lg bg-zinc-950 p-2.5 text-xs">
                                  <div className="flex justify-between text-[11px] text-zinc-400">
                                    <strong className="text-zinc-200">{c.author}</strong>
                                    <span>{c.createdAt}</span>
                                  </div>
                                  <p className="mt-1 text-zinc-300">{c.text}</p>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. ÇALMA LİSTELERİ */}
        {tab === 'listeler' && (
          <section className="space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlaylistName.trim()) return;
                createPlaylist(newPlaylistName);
                setNewPlaylistName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="Yeni çalma listesi adı..."
                className="flex-1 max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Liste Oluştur
              </button>
            </form>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {playlists.map((pl) => {
                const plTracks = tracks.filter((t) => pl.trackIds.includes(t.id));
                return (
                  <div key={pl.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                    <h3 className="text-base font-bold text-white">🎵 {pl.name}</h3>
                    <p className="mb-3 text-xs text-zinc-400">{plTracks.length} şarkı</p>
                    {plTracks.length === 0 ? (
                      <p className="text-xs text-zinc-500">Keşfet sekmesinden şarkı ekleyebilirsin.</p>
                    ) : (
                      <div className="space-y-2">
                        {plTracks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-lg bg-zinc-950 px-3 py-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleTrackPlayClick(t)}
                              className="cursor-pointer font-semibold text-white hover:text-orange-400"
                            >
                              ▶ {t.title} — <span className="text-zinc-400">{t.artist}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTrackInPlaylist(pl.id, t.id)}
                              className="cursor-pointer text-zinc-500 hover:text-rose-400"
                            >
                              Çıkar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. SANATÇI STÜDYOSU */}
        {tab === 'studyo' && (
          <section className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
                <p className="text-xs text-zinc-400">Toplam Dinlenme</p>
                <p className="mt-1 text-2xl font-extrabold text-orange-400">
                  {studioStats.totalPlays.toLocaleString('tr-TR')}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
                <p className="text-xs text-zinc-400">Toplam Beğeni</p>
                <p className="mt-1 text-2xl font-extrabold text-rose-400">
                  {studioStats.totalLikes.toLocaleString('tr-TR')}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
                <p className="text-xs text-zinc-400">Senin Yayınladığın Şarkılar</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                  {studioStats.myTracks.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Yayınladığın Parçalar</h3>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="cursor-pointer rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white"
                >
                  + Yeni Parça Yükle
                </button>
              </div>
              {studioStats.myTracks.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Henüz kendi şarkını yüklemedin. &quot;Şarkı Yayınla&quot; butonuna basıp MP3/WAV dosyanı ücretsiz yayınlayabilirsin.
                </p>
              ) : (
                <div className="space-y-2">
                  {studioStats.myTracks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl bg-zinc-950 px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-bold text-white">{t.title}</div>
                        <div className="text-xs text-zinc-400">
                          {t.artist} • {t.genre} • {t.plays} dinlenme • {t.likes} beğeni
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAudioBlob(t.id).catch(() => {});
                          deleteTrack(t.id);
                        }}
                        aria-label="Şarkıyı sil"
                        className="cursor-pointer rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <UploadTrackModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onPublished={(track) => {
          setCurrentTime(0);
          publishTrack(track);
        }}
      />

      <PlayerBar
        track={activeTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={activeTrack?.durationSec || 180}
        volume={volume}
        spatialMode={spatialMode}
        onTogglePlay={togglePlayPause}
        onPrev={() => {
          setCurrentTime(0);
          playPrev();
        }}
        onNext={() => {
          setCurrentTime(0);
          playNext();
        }}
        onSeek={handleSeek}
        onVolumeChange={setVolume}
        onSpatialModeChange={setSpatialMode}
        onToggleLike={toggleLike}
      />
    </div>
  );
}
