import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { startSoundtrack, type Soundtrack } from '../lib/soundtrack';

declare const TRACKS: Record<'cinematic' | 'game', string>;
const recordings = TRACKS;

export function Sound({
  cue,
  heartbeat,
}: {
  cue: Soundtrack;
  heartbeat: boolean;
}) {
  const [context, setContext] = useState<AudioContext>();
  const [error, setError] = useState(false);
  const [volume, adjust] = useState(0.32);
  const cache = useRef(new Map<string, Promise<AudioBuffer>>());
  const bus = useRef<GainNode | null>(null);
  const effectLevel = cue === 'game' || cue === 'cinematic' ? 0 : volume;
  useEffect(() => {
    if (!context || cue === 'silence') return;
    if (cue !== 'game' && cue !== 'cinematic')
      return startSoundtrack(context, cue, effectLevel);
    const gain = context.createGain();
    bus.current = gain;
    gain.gain.value = 0;
    gain.connect(context.destination);
    let active = true;
    let source: AudioBufferSourceNode | undefined;
    if (!cache.current.has(cue)) {
      const bytes = Uint8Array.from(atob(recordings[cue]), (c) =>
        c.charCodeAt(0),
      );
      cache.current.set(cue, context.decodeAudioData(bytes.buffer));
    }
    void cache.current
      .get(cue)!
      .then((buffer) => {
        if (!active) return;
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
      })
      .catch(() => {
        cache.current.delete(cue);
        if (active) setError(true);
      });
    return () => {
      active = false;
      source?.stop();
      gain.disconnect();
      bus.current = null;
    };
  }, [context, cue, effectLevel]);
  useEffect(() => {
    if (bus.current)
      bus.current.gain.setTargetAtTime(
        volume,
        bus.current.context.currentTime,
        0.03,
      );
  }, [context, cue, volume]);
  useEffect(
    () => () => {
      void context?.close();
    },
    [context],
  );
  useEffect(() => {
    if (context && heartbeat && cue !== 'silence' && cue !== 'heartbeat')
      return startSoundtrack(context, 'heartbeat', volume * 0.38);
  }, [context, heartbeat, cue, volume]);
  const toggle = async () => {
    setError(false);
    if (context) {
      setContext(undefined);
      return;
    }
    try {
      const audio = new AudioContext();
      await audio.resume();
      setContext(audio);
    } catch {
      setError(true);
    }
  };
  return (
    <div className="sound">
      {context && (
        <input
          aria-label="Music volume"
          type="range"
          min=".01"
          max=".65"
          step=".01"
          value={volume}
          onChange={(e) => adjust(Number(e.target.value))}
        />
      )}
      <button
        aria-pressed={!!context}
        aria-label={context ? 'Mute music' : 'Enable music'}
        title={context ? 'Mute music' : 'Enable music'}
        onClick={toggle}
      >
        {context ? <Volume2 /> : <VolumeX />}
        <span>
          {error
            ? 'Audio unavailable'
            : context
              ? cue === 'game'
                ? 'Countdown'
                : cue
              : 'Sound off'}
        </span>
      </button>
      {error && <small role="alert">Audio unavailable in this browser</small>}
    </div>
  );
}
