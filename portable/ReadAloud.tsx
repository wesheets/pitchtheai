import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';

// Offer read-aloud only when the device has a local English voice.
export function ReadAloud({ line, seat }: { line?: string; seat: number }) {
  const [voice, select] = useState<SpeechSynthesisVoice>();
  const [speaking, set] = useState(false);
  useEffect(() => {
    if (!window.speechSynthesis) return;
    const service = window.speechSynthesis;
    const sync = () => {
      const voices = service
        .getVoices()
        .filter((v) => v.localService && /^en(-|$)/i.test(v.lang));
      select(voices[seat % voices.length]);
    };
    sync();
    service.addEventListener('voiceschanged', sync);
    return () => service.removeEventListener('voiceschanged', sync);
  }, [seat]);
  useEffect(() => {
    if (!line || !voice || !speaking) return;
    const service = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(line);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = utterance.onerror = () => set(false);
    service.speak(utterance);
    return () => {
      utterance.onend = utterance.onerror = null;
      service.cancel();
    };
  }, [voice, speaking, line]);
  if (!voice || !line) return null;
  return (
    <button
      className="text"
      onClick={() => set(!speaking)}
      aria-label={speaking ? 'Stop reading' : 'Read question aloud'}
    >
      <Volume2 />
    </button>
  );
}
