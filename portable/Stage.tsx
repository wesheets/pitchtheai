import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Clock3, LifeBuoy, Send, X } from 'lucide-react';
import { JUDGES, responseWindow } from '../lib/panel';
import { room, appeal, reply, respond, usd, skipRecall } from './room';
import { PhotoBreak } from './Founder';
import { ReadAloud } from './ReadAloud';

declare const PORTRAITS: string[];
declare const REACTIONS: string;
declare const STAGE: { mic: string; arena: string };
export const stage = STAGE;
const portraits = PORTRAITS;
const reactions = REACTIONS;
const clock = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

export async function launch() {
  const s = room.state;
  for (const n of [3, 2, 1]) {
    if (room.state !== s) return;
    room.countdown = n;
    room.notify();
    await new Promise((r) => setTimeout(r, 850));
  }
  if (room.state === s) {
    room.countdown = 0;
    room.notify();
  }
}
function portrait(i: number): CSSProperties {
  const j = room.state.judges[i];
  if (j.reactionStyle === 'laughing' || j.reactionStyle === 'exasperated')
    return {
      backgroundImage: 'url(' + reactions + ')',
      backgroundSize: '400% 200%',
      backgroundPosition:
        (i * 100) / 3 + '% ' + (j.reactionStyle === 'laughing' ? '0%' : '100%'),
    };
  return {
    backgroundImage: 'url(' + portraits[i] + ')',
    backgroundPosition:
      (j.mood === 'impressed' ? 100 : j.mood === 'intrigued' ? 50 : 0) +
      '% 34%',
  };
}
export function Monitors() {
  const { state: s, mode } = room;
  const { pitch: p } = s;
  const live = p.status === 'live';
  const waiting =
    live && !s.evidenceReview.ready && !s.presentationReset.usedAt;
  const paused =
    s.pauseState.status === 'paused' ||
    ['awaiting', 'captured'].includes(s.presentationReset.status);
  return (
    <div className="rig" aria-label="Investor panel">
      <div className="rostrum">
        <small>
          {live
            ? mode === 'practice'
              ? 'Practice'
              : mode === 'panel'
                ? 'My AIs'
                : 'WebMCP'
            : 'Final verdict'}
        </small>
        <h1 title={p.companyName}>{p.companyName}</h1>
        <span className="round-clock">
          <Clock3 />
          {paused ? 'Paused' : clock(p.secondsLeft)}
        </span>
        <div
          className="stage-mic"
          style={{ backgroundImage: 'url(' + stage.mic + ')' }}
        />
      </div>
      {!waiting &&
        s.judges.map((j, i) => {
          const active =
            live && room.active === i && room.recallChoice !== 'choosing';
          const out = j.state === 'out';
          const leaving =
            out &&
            s.judgeRescue.judgeId === j.id &&
            ['offered', 'awaiting', 'answered'].includes(s.judgeRescue.status);
          const bid = s.bids.find((b) => b.judgeId === j.id);
          return (
            <div
              className="monitor"
              key={j.id}
              data-seat={i}
              data-on={active}
              data-exit={out ? (leaving ? 'pending' : 'gone') : 'in'}
              style={
                {
                  '--tint': JUDGES[i].color,
                  '--delay': i * 0.12 + 's',
                } as CSSProperties
              }
            >
              <div className="housing">
                <div
                  className="screen"
                  key={[j.mood, j.reactionStyle].join('-')}
                  style={portrait(i)}
                >
                  <span className="screen-tag">
                    {out
                      ? 'Out'
                      : bid
                        ? 'Offer'
                        : active
                          ? 'Live'
                          : j.state === 'bidding'
                            ? 'Bidding'
                            : 'On air'}
                  </span>
                  <span className="interest">{j.interest}%</span>
                  <div className="who">
                    <b>
                      {j.name.split(' ')[0]}
                      <span> {j.name.split(' ')[1]}</span>
                    </b>
                    <p>{j.role}</p>
                  </div>
                  {out && <strong className="exit-stamp">I’m out</strong>}
                </div>
                <div className="strip">
                  <div className="signal" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, n) => (
                      <i key={n} />
                    ))}
                  </div>
                  <div className="gauge">
                    <div style={{ width: j.interest + '%' }} />
                  </div>
                </div>
                {(bid || room.labels[i]) && (
                  <div className="operator" title={room.labels[i]}>
                    {bid
                      ? usd(bid.amount) + ' · ' + bid.equity + '%'
                      : room.labels[i]}
                  </div>
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
}

export function Metrics() {
  const { pitch, judges, bids } = room.state;
  const best = Math.max(0, ...bids.map((b) => b.amount));
  return (
    <div className="metrics">
      <div className="founder-badge">
        {room.photo && (
          <span style={{ backgroundImage: 'url(' + room.photo.url + ')' }} />
        )}
        <div>
          <small>Founder</small>
          <b title={pitch.founderName}>{pitch.founderName}</b>
        </div>
      </div>
      <div>
        <small>Favorability</small>
        <b>{pitch.favorability}%</b>
      </div>
      <div>
        <small>Still in</small>
        <b>{judges.filter((j) => j.state !== 'out').length} / 4</b>
      </div>
      <div>
        <small>{pitch.equity ? 'Best offer' : 'Mode'}</small>
        <b>{pitch.equity ? (best ? usd(best) : 'No bids') : 'Competition'}</b>
      </div>
      <div>
        <small>Room read</small>
        <b>{pitch.mood}</b>
      </div>
    </div>
  );
}
function Chat({ hideLatest = false }: { hideLatest?: boolean }) {
  const entries = room.state.conversation;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length, hideLatest]);
  return (
    <div
      className="conversation"
      ref={ref}
      role="log"
      aria-label="Pitch conversation"
    >
      {(hideLatest ? entries.slice(0, -1) : entries).map((e) => (
        <div key={e.id} data-kind={e.kind}>
          <b>{e.author}</b>
          <p>{e.text}</p>
        </div>
      ))}
    </div>
  );
}
export function Round({ offers }: { offers: React.ReactNode }) {
  const { state: s, active } = room;
  const [answer, set] = useState('');
  const [minimized, minimize] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const judge = s.judges[active];
  const rescue = ['offered', 'awaiting'].includes(s.judgeRescue.status);
  const writing =
    s.founderTurn.status === 'awaiting' || s.judgeRescue.status === 'awaiting';
  const presenting =
    s.founderTurn.status === 'presenting' || s.judgeRescue.status === 'offered';
  const bidding = s.offerDecision.status === 'choosing';
  const until = bidding
    ? s.offerDecision.deadline
    : rescue
      ? s.judgeRescue.deadline
      : s.founderTurn.deadline;
  const paused = s.pauseState.status === 'paused';
  useEffect(() => {
    if (writing && !minimized && !paused)
      input.current?.focus({ preventScroll: true });
  }, [writing, minimized, paused]);
  const timer = until && (
    <b className="timer">
      {clock(Math.max(0, Math.ceil((until - room.now) / 1000)))}
    </b>
  );
  if (['awaiting', 'captured'].includes(s.presentationReset.status))
    return <PhotoBreak />;
  if (!s.evidenceReview.ready)
    return (
      <>
        <small>Reviewing evidence</small>
        <p>
          Your browser agent will review your materials before the judges enter.
        </p>
      </>
    );
  if (room.recallChoice === 'choosing')
    return (
      <>
        <small>
          <LifeBuoy />
          Second Chance
        </small>
        <h2>Bring one judge back?</h2>
        <p>
          Choose a judge below for one final question, or continue with the
          current panel.
        </p>
        <button className="text" onClick={skipRecall}>
          Continue without a recall
        </button>
      </>
    );
  if (bidding)
    return (
      <>
        <div className="row">
          <small>Deal table</small>
          {timer}
        </div>
        {offers}
      </>
    );
  if (!(writing || presenting))
    return (
      <>
        <div className="row">
          <small>Pitch stage</small>
          <span>
            {s.judgeLifeline.status === 'pending'
              ? 'Waiting for ' + judge.name
              : room.mode === 'panel'
                ? room.progress
                : s.acceptedBid
                  ? 'Offer accepted'
                  : 'The panel is deliberating'}
          </span>
        </div>
        <Chat />
      </>
    );
  const question = rescue ? s.judgeRescue.outReason : s.founderTurn.question;
  const submit = () => {
    if (!answer.trim()) return;
    if (rescue) appeal(answer);
    else reply(answer);
  };
  const line =
    judge.spoken !== judge.role && judge.spoken !== question
      ? judge.spoken
      : '';
  const toolbar = (
    <div className="row turn-title">
      <small>
        {judge.name} · {room.labels[active] || judge.role}
      </small>
      {!paused && <ReadAloud line={question} seat={active} />}
      {timer}
      {writing && !minimized && (
        <button
          className="text"
          aria-label="Minimize answer"
          onClick={() => minimize(true)}
        >
          <X />
        </button>
      )}
    </div>
  );
  if (writing)
    return (
      <div className="composer" key="writing" data-open={!minimized && !paused}>
        {toolbar}
        <Chat hideLatest />
        <blockquote>{question}</blockquote>
        {minimized ? (
          <button className="primary" onClick={() => minimize(false)}>
            Resume answer
          </button>
        ) : (
          <>
            <textarea
              aria-label={rescue ? 'Make your appeal' : 'Your answer'}
              ref={input}
              maxLength={2400}
              value={answer}
              onChange={(e) => set(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Escape') minimize(true);
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={
                rescue
                  ? 'Give one concrete reason to stay…'
                  : 'Answer ' + judge.name.split(' ')[0] + '…'
              }
            />
            <div className="row">
              <span>Ctrl / ⌘ + Enter to send</span>
              <button
                className="primary"
                disabled={!answer.trim()}
                onClick={submit}
              >
                <Send />
                {rescue ? 'Send appeal' : 'Send answer'}
              </button>
            </div>
          </>
        )}
      </div>
    );
  return (
    <div
      key="presenting"
      className="spotlight"
      style={{ '--tint': JUDGES[active].color } as CSSProperties}
    >
      <div className="close-up" style={portrait(active)} aria-hidden="true">
        <b>{rescue ? 'I’m out' : judge.name}</b>
      </div>
      <div className="floor">
        {toolbar}
        <section aria-live="polite">
          {line && <p>{line}</p>}
          <h2>{question}</h2>
        </section>
        <div className="row response-row">
          {rescue ? (
            <button className="text" onClick={() => appeal('')}>
              Let the judge go
            </button>
          ) : (
            <span>
              {responseWindow(s.pitch.difficulty)}s on the clock when you select
              Respond
            </span>
          )}
          <button className="primary" onClick={respond}>
            {rescue ? 'Wait, don’t go!' : 'Respond'}
            <ArrowUpRight />
          </button>
        </div>
      </div>
    </div>
  );
}
