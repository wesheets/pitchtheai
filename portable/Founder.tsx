import { useState, useRef } from 'react';
import { Camera, X } from 'lucide-react';
import { room, retake, type Photo } from './room';

async function prepare(file: File, limit = 480): Promise<Photo> {
  if (
    file.size > 10 * 1024 * 1024 ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  )
    throw Error('Choose a JPEG, PNG or WebP up to 10 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let light = 0;
    for (let i = 0; i < data.length; i += 4)
      light += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    light /= data.length / 4;
    const ratio = canvas.width / canvas.height;
    return {
      url: canvas.toDataURL('image/jpeg', 0.76),
      lighting: light < 58 ? 'dim' : light > 211 ? 'very bright' : 'moderate',
      aspect: ratio > 1.2 ? 'landscape' : ratio < 0.83 ? 'portrait' : 'square',
    };
  } finally {
    bitmap.close();
  }
}
export function Founder({
  replacement = false,
  slide = false,
}: {
  replacement?: boolean;
  slide?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState<Photo>();
  const photo = slide ? room.slide : next || room.photo;
  const select = async (file?: File) => {
    if (!file) return;
    const state = room.state;
    setBusy(true);
    setError('');
    try {
      const result = await prepare(file, slide ? 960 : 480);
      if (state !== room.state || (!replacement && room.submitted)) return;
      if (slide) {
        room.slide = result;
        room.notify();
      } else if (replacement) setNext(result);
      else {
        room.photo = result;
        room.sharePhoto = false;
        room.notify();
      }
    } catch (e) {
      setError(
        e instanceof Error && e.message.startsWith('Choose')
          ? e.message
          : 'Could not read this image. Try a JPEG or PNG.',
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="founder">
      <input
        hidden
        ref={input}
        type="file"
        aria-label={slide ? 'Pitch slide' : 'Founder photo'}
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          void select(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <div className="photo-row">
        {photo && (
          // oxlint-disable-next-line next/no-img-element -- local canvas preview in the offline player
          <img
            alt={slide ? 'Slide preview' : 'Founder preview'}
            src={photo.url}
          />
        )}
        <button
          className="text"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Camera />
          {busy
            ? 'Reading…'
            : slide
              ? photo
                ? 'Change slide'
                : 'Add slide'
              : photo
                ? 'Change photo'
                : 'Add founder photo'}
        </button>
        {!photo && <span>Optional</span>}
        {photo && !replacement && (
          <button
            aria-label={slide ? 'Remove slide' : 'Remove photo'}
            className="text"
            onClick={() => {
              if (slide) {
                room.slide = undefined;
                room.notify();
                return;
              }
              room.photo = undefined;
              room.sharePhoto = false;
              room.notify();
            }}
          >
            <X />
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {photo && !replacement && !slide && (
        <label className="consent">
          <input
            type="checkbox"
            checked={room.sharePhoto}
            onChange={(e) => {
              room.sharePhoto = e.target.checked;
              room.notify();
            }}
          />
          <span>
            Allow presentation feedback and one optional retake. My AIs receive
            only brightness and orientation. An invited WebMCP agent receives
            the resized photo.
          </span>
        </label>
      )}
      {replacement && (
        <>
          <p className="note">
            {room.mode === 'agent'
              ? 'Your browser agent receives the resized photo.'
              : room.mode === 'panel'
                ? 'The judges receive only brightness and orientation.'
                : 'This rehearsal stays on your device.'}
          </p>
          <div className="buttons">
            <button onClick={() => retake()}>Keep original</button>
            <button
              className="primary"
              disabled={!next || busy}
              onClick={() => retake(next)}
            >
              Use new photo
            </button>
          </div>
        </>
      )}
    </div>
  );
}
export function PhotoBreak() {
  const reset = room.state.presentationReset;
  return (
    <>
      <small>
        <Camera />
        Clock paused · {room.state.judges[room.active].name}
      </small>
      <h2>
        {reset.status === 'awaiting'
          ? 'A quick retake?'
          : 'Reviewing your photo'}
      </h2>
      <p>{reset.reason}</p>
      {reset.status === 'awaiting' && <Founder replacement />}
    </>
  );
}
