import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Square, Volume2 } from 'lucide-react';
import { auth } from '../firebase';
import { GLOBAL_VOICE_COPY, type AppLanguage } from '../utils/i18n';

interface ReadAloudButtonProps {
  text?: string;
  getText?: () => string;
  resetKey?: string;
  lang?: AppLanguage;
  label?: string;
  stopLabel?: string;
  loadingLabel?: string;
  noVoiceMessage?: string;
  unsupportedMessage?: string;
  audioErrorMessage?: string;
  useServerSpeech?: boolean;
  nightMode?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
  tone?: 'default' | 'inverted';
  className?: string;
}

const PCM_SAMPLE_RATE = 24000;

function findBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  lang: AppLanguage
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const lowerMatch = (v: SpeechSynthesisVoice, prefix: string, keyword: string) =>
    v.lang.toLowerCase().startsWith(prefix) ||
    v.name.toLowerCase().includes(keyword);

  const localPool = voices.filter((v) => v.localService);
  const searchOrder = localPool.length > 0 ? [localPool, voices] : [voices];

  for (const list of searchOrder) {
    if (lang === 'te') {
      const match = list.find((v) => lowerMatch(v, 'te', 'telugu'));
      if (match) return match;
    } else if (lang === 'hi') {
      const match = list.find((v) => lowerMatch(v, 'hi', 'hindi'));
      if (match) return match;
    } else {
      const exactIn = list.find((v) => v.lang.toLowerCase() === 'en-in');
      if (exactIn) return exactIn;
      const anyEn = list.find((v) => lowerMatch(v, 'en', 'english'));
      if (anyEn) return anyEn;
    }
  }
  return null;
}

function splitIntoSpeechChunks(rawText: string, maxChunkChars = 170): string[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length > maxChunkChars) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const subParts = sentence.split(/(?<=[,;:])\s+/);
      let sub = '';
      for (const part of subParts) {
        if ((sub + ' ' + part).trim().length <= maxChunkChars) {
          sub = (sub + ' ' + part).trim();
        } else {
          if (sub) chunks.push(sub);
          sub = part;
        }
      }
      if (sub) chunks.push(sub);
      continue;
    }

    if ((current + ' ' + sentence).trim().length <= maxChunkChars) {
      current = (current + ' ' + sentence).trim();
    } else {
      if (current) chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function pcm16BytesToFloat32(bytes: Uint8Array): Float32Array<ArrayBuffer> {
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const out = new Float32Array(new ArrayBuffer(sampleCount * 4));
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

async function buildOptionalAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const user = auth.currentUser;
  if (user) {
    try {
      const idToken = await user.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    } catch {
      // Proceed cleanly without auth header (server allows guest playback)
    }
  }
  return headers;
}

export function ReadAloudButton({
  text = '',
  getText,
  resetKey,
  lang = 'en',
  label,
  stopLabel,
  loadingLabel,
  noVoiceMessage,
  unsupportedMessage,
  audioErrorMessage,
  useServerSpeech = true,
  nightMode = false,
  compact = false,
  iconOnly = false,
  tone = 'default',
  className = '',
}: ReadAloudButtonProps) {
  const voiceCopy = GLOBAL_VOICE_COPY[lang];
  const resolvedLabel = label ?? voiceCopy.readPageLabel;
  const resolvedStopLabel = stopLabel ?? voiceCopy.stopReadingLabel;
  const resolvedLoadingLabel = loadingLabel ?? voiceCopy.startingAudioLabel;
  const resolvedUnsupported = unsupportedMessage ?? voiceCopy.speechUnsupported;
  const resolvedAudioError = audioErrorMessage ?? voiceCopy.audioError;

  const [speaking, setSpeaking] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const htmlAudioUrlRef = useRef<string | null>(null);
  const pcmCacheRef = useRef<Map<string, Uint8Array>>(new Map());
  const wavCacheRef = useRef<Map<string, Blob>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const playbackSessionRef = useRef(0);

  const stopAllPlayback = () => {
    playbackSessionRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    for (const source of activeSourcesRef.current) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();

    if (htmlAudioRef.current) {
      try {
        htmlAudioRef.current.onended = null;
        htmlAudioRef.current.onerror = null;
        htmlAudioRef.current.pause();
        htmlAudioRef.current.src = '';
      } catch {
        // Ignore cleanup errors
      }
      htmlAudioRef.current = null;
    }
    if (htmlAudioUrlRef.current) {
      URL.revokeObjectURL(htmlAudioUrlRef.current);
      htmlAudioUrlRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setLoadingAudio(false);
  };

  useEffect(() => {
    const isSupported =
      typeof window !== 'undefined' && 'speechSynthesis' in window;
    setSupported(isSupported);

    const pcmCache = pcmCacheRef.current;
    const wavCache = wavCacheRef.current;

    return () => {
      stopAllPlayback();
      pcmCache.clear();
      wavCache.clear();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Stop playback and clear notices when language, text, or page resetKey changes
  useEffect(() => {
    stopAllPlayback();
    setErrorNotice(null);
  }, [lang, text, resetKey]);

  const langName = lang === 'te' ? 'Telugu' : lang === 'hi' ? 'Hindi' : 'English';
  const missingVoiceText = noVoiceMessage || voiceCopy.noVoiceAvailable(langName);

  const ensureAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      try {
        audioCtxRef.current = new AudioCtx({ sampleRate: PCM_SAMPLE_RATE });
      } catch {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playCachedPcm = (
    ctx: AudioContext,
    pcmBytes: Uint8Array,
    sessionId: number
  ): boolean => {
    if (pcmBytes.byteLength < 2) return false;
    const samples = pcm16BytesToFloat32(pcmBytes);
    const buffer = ctx.createBuffer(1, samples.length, PCM_SAMPLE_RATE);
    buffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (
        playbackSessionRef.current === sessionId &&
        activeSourcesRef.current.size === 0
      ) {
        setSpeaking(false);
      }
    };
    setLoadingAudio(false);
    setSpeaking(true);
    source.start(ctx.currentTime + 0.02);
    return true;
  };

  const playStreamingServerAudio = async (
    ctx: AudioContext | null,
    spokenText: string
  ): Promise<boolean> => {
    if (!useServerSpeech || !ctx) return false;

    const sessionId = ++playbackSessionRef.current;
    const boundedText = spokenText.slice(0, 3500);
    if (!boundedText.trim()) return false;
    const cacheKey = `${lang}::${boundedText}`;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Continue; browser will play if unlocked
      }
    }

    const cachedPcm = pcmCacheRef.current.get(cacheKey);
    if (cachedPcm) {
      return playCachedPcm(ctx, cachedPcm, sessionId);
    }

    setLoadingAudio(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const headers = await buildOptionalAuthHeaders();
      const response = await fetch('/api/speak-text-stream', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: boundedText,
          lang,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        return false;
      }

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Ignore resume errors
        }
      }

      const reader = response.body.getReader();
      let leftoverByte: number | null = null;
      let nextPlayTime = ctx.currentTime + 0.05;
      let startedSpeaking = false;
      let streamFinished = false;
      const recordedChunks: Uint8Array[] = [];
      let totalRecordedBytes = 0;

      const schedulePcmChunk = (rawChunk: Uint8Array) => {
        if (playbackSessionRef.current !== sessionId) return;

        let aligned: Uint8Array;
        if (leftoverByte !== null) {
          const combined = new Uint8Array(rawChunk.byteLength + 1);
          combined[0] = leftoverByte;
          combined.set(rawChunk, 1);
          leftoverByte = null;
          aligned = combined;
        } else {
          aligned = rawChunk;
        }

        if (aligned.byteLength % 2 === 1) {
          leftoverByte = aligned[aligned.byteLength - 1];
          aligned = aligned.subarray(0, aligned.byteLength - 1);
        }

        if (aligned.byteLength < 2) return;

        recordedChunks.push(new Uint8Array(aligned));
        totalRecordedBytes += aligned.byteLength;

        const samples = pcm16BytesToFloat32(aligned);
        const audioBuffer = ctx.createBuffer(1, samples.length, PCM_SAMPLE_RATE);
        audioBuffer.copyToChannel(samples, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        activeSourcesRef.current.add(source);

        const now = ctx.currentTime;
        if (nextPlayTime < now + 0.02) {
          nextPlayTime = now + 0.03;
        }

        source.onended = () => {
          activeSourcesRef.current.delete(source);
          if (
            playbackSessionRef.current === sessionId &&
            streamFinished &&
            activeSourcesRef.current.size === 0
          ) {
            setSpeaking(false);
          }
        };

        source.start(nextPlayTime);
        nextPlayTime += audioBuffer.duration;

        if (!startedSpeaking) {
          startedSpeaking = true;
          setLoadingAudio(false);
          setSpeaking(true);
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (playbackSessionRef.current !== sessionId) {
          void reader.cancel().catch(() => {});
          return true;
        }
        if (done) break;
        if (value && value.byteLength > 0) {
          schedulePcmChunk(value);
        }
      }

      streamFinished = true;

      if (!startedSpeaking) {
        return false;
      }

      // Cache full PCM buffer client-side for instant 0ms replays
      if (totalRecordedBytes > 0 && totalRecordedBytes <= 8 * 1024 * 1024) {
        const merged = new Uint8Array(totalRecordedBytes);
        let offset = 0;
        for (const c of recordedChunks) {
          merged.set(c, offset);
          offset += c.byteLength;
        }
        if (pcmCacheRef.current.size >= 8) {
          const oldestKey = pcmCacheRef.current.keys().next().value;
          if (oldestKey) pcmCacheRef.current.delete(oldestKey);
        }
        pcmCacheRef.current.set(cacheKey, merged);
      }

      if (
        playbackSessionRef.current === sessionId &&
        activeSourcesRef.current.size === 0
      ) {
        setSpeaking(false);
      }

      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return true; // User cancelled intentionally
      }
      return false;
    } finally {
      setLoadingAudio(false);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const playUnaryServerAudio = async (spokenText: string): Promise<boolean> => {
    if (!useServerSpeech) return false;

    const sessionId = ++playbackSessionRef.current;
    const boundedText = spokenText.slice(0, 3500);
    if (!boundedText.trim()) return false;
    const cacheKey = `${lang}::${boundedText}`;

    const playBlob = async (blob: Blob): Promise<boolean> => {
      if (playbackSessionRef.current !== sessionId) return true;
      const url = URL.createObjectURL(blob);
      htmlAudioUrlRef.current = url;
      const audio = new Audio(url);
      htmlAudioRef.current = audio;

      audio.onended = () => {
        if (playbackSessionRef.current === sessionId) {
          setSpeaking(false);
        }
        if (htmlAudioUrlRef.current === url) {
          URL.revokeObjectURL(url);
          htmlAudioUrlRef.current = null;
        }
      };
      audio.onerror = () => {
        if (playbackSessionRef.current === sessionId) {
          setSpeaking(false);
        }
      };

      setLoadingAudio(false);
      setSpeaking(true);
      try {
        await audio.play();
        return true;
      } catch {
        setSpeaking(false);
        return false;
      }
    };

    const cachedWav = wavCacheRef.current.get(cacheKey);
    if (cachedWav) {
      return playBlob(cachedWav);
    }

    setLoadingAudio(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const headers = await buildOptionalAuthHeaders();
      const response = await fetch('/api/speak-text', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: boundedText,
          lang,
        }),
        signal: controller.signal,
      });

      if (!response.ok) return false;
      const blob = await response.blob();
      if (blob.size < 44) return false;

      if (wavCacheRef.current.size >= 6) {
        const oldestKey = wavCacheRef.current.keys().next().value;
        if (oldestKey) wavCacheRef.current.delete(oldestKey);
      }
      wavCacheRef.current.set(cacheKey, blob);
      return await playBlob(blob);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return true;
      }
      return false;
    } finally {
      setLoadingAudio(false);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const speakWithBrowserVoice = (voice: SpeechSynthesisVoice, spokenText: string) => {
    const sessionId = ++playbackSessionRef.current;
    window.speechSynthesis.cancel();

    const chunks = splitIntoSpeechChunks(spokenText);
    if (chunks.length === 0) return;

    setSpeaking(true);
    let idx = 0;

    const speakNext = () => {
      if (playbackSessionRef.current !== sessionId) return;
      if (idx >= chunks.length) {
        setSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.94;
      utterance.pitch = 1.0;
      utterance.onend = () => {
        idx += 1;
        speakNext();
      };
      utterance.onerror = () => {
        if (playbackSessionRef.current === sessionId) {
          setSpeaking(false);
        }
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  };

  const handleToggle = async () => {
    if (speaking || loadingAudio) {
      stopAllPlayback();
      return;
    }

    const spokenText = (getText ? getText() : text).trim();
    if (!spokenText) {
      setErrorNotice(resolvedAudioError);
      return;
    }

    setErrorNotice(null);

    // Unlock AudioContext synchronously inside user click so streaming audio plays immediately
    const ctx = ensureAudioContext();

    // 1. Always prioritize authentic native-speaker Gemini TTS streaming for en, te, and hi
    const streamed = await playStreamingServerAudio(ctx, spokenText);
    if (streamed) return;

    // 2. Fallback to unary WAV server audio if WebAudio streaming is unavailable
    const unaryPlayed = await playUnaryServerAudio(spokenText);
    if (unaryPlayed) return;

    // 3. Offline fallback: matching-language browser voice only if server is unreachable
    const currentVoices = supported ? window.speechSynthesis.getVoices() : [];
    const matchedBrowserVoice = findBestBrowserVoice(currentVoices, lang);
    if (matchedBrowserVoice) {
      speakWithBrowserVoice(matchedBrowserVoice, spokenText);
      return;
    }

    setErrorNotice(supported ? missingVoiceText : resolvedUnsupported);
  };

  if (iconOnly) {
    const iconBtnStyle =
      tone === 'inverted'
        ? speaking || loadingAudio
          ? 'bg-[#103F85] text-[#60A5FA]'
          : 'text-[#D6ECE7] hover:bg-[#103F85] hover:text-white'
        : speaking || loadingAudio
        ? 'bg-[#EAF2FC] text-[#1652A8]'
        : 'text-[#64748B] hover:bg-[#EAF2FC] hover:text-[#1652A8]';

    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={speaking}
        aria-busy={loadingAudio}
        aria-label={speaking ? resolvedStopLabel : resolvedLabel}
        title={speaking ? resolvedStopLabel : resolvedLabel}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${iconBtnStyle} ${className}`}
      >
        {loadingAudio ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : speaking ? (
          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    );
  }

  const buttonClasses = nightMode
    ? speaking
      ? 'border-[#2DD4BF] bg-[#132D42] text-[#5EEAD4]'
      : 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7] hover:border-[#2DD4BF]'
    : speaking
    ? 'border-[#1652A8] bg-[#EAF2FC] text-[#1652A8]'
    : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#1652A8]';

  const iconColor = nightMode ? 'text-[#2DD4BF]' : 'text-[#1652A8]';

  return (
    <div className={`inline-flex flex-col items-start gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={speaking}
        aria-busy={loadingAudio}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[38px] px-3 py-1.5 text-xs sm:text-sm'
            : 'min-h-[44px] px-4 py-2 text-sm'
        } ${buttonClasses}`}
      >
        {loadingAudio ? (
          <>
            <Loader2 className={`h-4 w-4 animate-spin ${iconColor}`} aria-hidden="true" />
            {resolvedLoadingLabel}
          </>
        ) : speaking ? (
          <>
            <Square className={`h-3.5 w-3.5 fill-current ${iconColor}`} aria-hidden="true" />
            {resolvedStopLabel}
          </>
        ) : (
          <>
            <Volume2 className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />
            {resolvedLabel}
          </>
        )}
      </button>

      {errorNotice && (
        <p
          role="status"
          className={`flex max-w-md items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold leading-snug ${
            nightMode
              ? 'border-[#5C4724] bg-[#292112] text-[#EAB96B]'
              : 'border-[#FDE68A] bg-[#FEF7E6] text-[#6B3F0B]'
          }`}
        >
          <AlertCircle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              nightMode ? 'text-[#EAB96B]' : 'text-[#B45309]'
            }`}
            aria-hidden="true"
          />
          <span>{errorNotice}</span>
        </p>
      )}
    </div>
  );
}
