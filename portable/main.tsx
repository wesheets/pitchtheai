import { createRoot } from 'react-dom/client';
import { useEffect, useReducer, useState } from 'react';
import { Founder } from './Founder';
import { launch, stage, Monitors, Metrics, Round } from './Stage';
import { Sound } from './Sound';
import { Behind, copyText } from './Behind';
import {
  CodeXml,
  ArrowRight,
  AudioLines,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  Expand,
  Minimize,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { JUDGES, DIFFICULTY_META } from '../lib/panel';
import type { Bid, PitchDifficulty } from '../app/pitch-arena';
import {
  pause,
  pauseCandidate,
  resume,
  canRecall,
  recall,
  listenForPanel,
  decide,
  promptText,
  reset,
  room,
  start,
  usd,
} from './room';
import { receiveHost, supported } from './tools';

room.launch = launch;
const sample = {
  company: 'LoopBox',
  name: 'Avery',
  pitch:
    'We replace disposable takeout boxes with reusable containers. Twelve local restaurants already pay us $120 a month, and diners return 93% of boxes within a week.',
};
const blank = { company: '', name: '', pitch: '' };
const standalone = window.top === window;
function Lobby() {
  return (
    <section className="panel">
      <div className="headline">
        <div
          className="lobby-mic"
          style={{
            backgroundImage: 'url(' + (room.photo?.url || stage.mic) + ')',
          }}
        />
        <small>
          <i />
          The investor panel
        </small>
        <h1>
          Four minds.
          <br />
          <em>One pitch.</em>
        </h1>
        <p>Take the floor. Defend your idea. Win over the panel.</p>
      </div>
      <div className="meta">
        <span>
          <Clock3 />
          20 min max
        </span>
        <span>
          <ChartNoAxesColumn />4 difficulty levels
        </span>
      </div>
    </section>
  );
}
function Setup() {
  const [investment, setMode] = useState(false),
    [fields, set] = useState(blank),
    [ask, amount] = useState('100000'),
    [equity, stake] = useState('10');
  const [level, difficulty] = useState<PitchDifficulty>('medium'),
    [problem, error] = useState('');
  const submit = async (practice: boolean | 'panel') => {
    if (!fields.company.trim() || !fields.pitch.trim()) {
      error('Add your venture and opening pitch, or try the example.');
      return;
    }
    if (
      investment &&
      (!(Number(ask) >= 1 && Number(ask) <= 1e9) ||
        !(Number(equity) > 0 && Number(equity) <= 100))
    ) {
      error(
        'Enter a positive funding request up to $1 billion and an equity share up to 100%.',
      );
      return;
    }
    error('');
    await start(
      {
        companyName: fields.company.trim(),
        founderName: fields.name.trim() || 'Guest founder',
        openingPitch: fields.pitch.trim(),
        askAmount: investment ? Number(ask) : 0,
        equity: investment ? Number(equity) : 0,
        difficulty: level,
      },
      practice,
    );
  };
  return (
    <>
      <div className="row title">
        <h2>Your pitch</h2>
        <button
          className="text"
          onClick={() => {
            set(sample);
            error('');
          }}
        >
          Try an example <ArrowRight />
        </button>
      </div>
      <div className="switch">
        {['Competition', 'Investment'].map((name, i) => (
          <button
            key={name}
            aria-pressed={investment === !!i}
            onClick={() => setMode(!!i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="pair">
        <label>
          Venture
          <input
            maxLength={100}
            placeholder="Project name"
            value={fields.company}
            onChange={(e) => set({ ...fields, company: e.target.value })}
          />
        </label>
        <label>
          Your name
          <input
            maxLength={80}
            placeholder="Guest founder"
            value={fields.name}
            onChange={(e) => set({ ...fields, name: e.target.value })}
          />
        </label>
      </div>
      {investment && (
        <div className="pair">
          <label>
            Ask (USD)
            <input
              type="number"
              min={1}
              max={1e9}
              value={ask}
              onChange={(e) => amount(e.target.value)}
            />
          </label>
          <label>
            Equity (%)
            <input
              type="number"
              min={0.01}
              max={100}
              step=".01"
              value={equity}
              onChange={(e) => stake(e.target.value)}
            />
          </label>
        </div>
      )}
      <label>
        <div className="row">
          Opening pitch<span>{fields.pitch.length} / 6000</span>
        </div>
        <textarea
          maxLength={6000}
          placeholder="What are you building, who needs it, and why now?"
          value={fields.pitch}
          onChange={(e) => set({ ...fields, pitch: e.target.value })}
        />
      </label>
      <Founder />
      {supported() && (
        <details className="evidence">
          <summary>
            Pitch slide for WebMCP{room.slide ? ' · Attached' : ''}
          </summary>
          <p className="note">
            Inviting a browser agent shares this resized image for review.
            Practice and My AIs skip the slide.
          </p>
          <Founder slide />
        </details>
      )}
      <div className="levels">
        <div className="row">
          Difficulty
          <span>{DIFFICULTY_META[level].responseSeconds}s per answer</span>
        </div>
        <div className="switch">
          {(Object.keys(DIFFICULTY_META) as PitchDifficulty[]).map((l) => (
            <button
              key={l}
              aria-pressed={level === l}
              onClick={() => difficulty(l)}
            >
              {DIFFICULTY_META[l].label}
            </button>
          ))}
        </div>
      </div>
      {(problem || room.error) && <p role="alert">{problem || room.error}</p>}
      <div className="buttons">
        <button
          className={room.hasPanel ? '' : 'primary'}
          onClick={() => submit(true)}
        >
          <Play fill="currentColor" />
          Start practice
        </button>
        {room.hasPanel ? (
          <button className="primary" onClick={() => submit('panel')}>
            <Sparkles />
            Use My AIs
          </button>
        ) : (
          <button onClick={() => submit(false)} disabled={!supported()}>
            <Sparkles />
            Invite my AI
          </button>
        )}
      </div>
      <p className="note">
        {room.hasPanel
          ? 'Rehearse with a script or choose one or more of your connected AIs.'
          : supported()
            ? 'Practice is scripted. Inviting your AI shares this pitch and your replies with the attached WebMCP agent.'
            : 'Scripted practice · Live judges need a WebMCP browser.'}
      </p>
      {room.hasPanel && supported() && (
        <button className="text" onClick={() => submit(false)}>
          Invite a browser agent via WebMCP
        </button>
      )}
    </>
  );
}
function Waiting() {
  const [copied, set] = useState(false);
  return (
    <>
      <small>Room {room.state.roomCode}</small>
      <h2>Invite your AI</h2>
      <p>
        Paste this prompt into a WebMCP agent attached to this tab. Keep the
        room open while the judges connect.
      </p>
      <textarea
        aria-label="Invitation prompt"
        readOnly
        onFocus={(e) => e.target.select()}
        value={promptText()}
      />
      <button
        className="primary"
        onClick={async () => {
          set(await copyText(promptText(), 'Invitation prompt'));
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Copied' : 'Copy invitation'}
      </button>
      <p className="note">
        If clipboard access is blocked, select the text and copy it manually.
      </p>
      <button onClick={reset}>Cancel invitation</button>
    </>
  );
}
function Offers() {
  const [bid, choose] = useState<Bid>(),
    [amount, setAmount] = useState(''),
    [equity, setEquity] = useState('');
  return (
    <>
      <h2>Offers</h2>
      {room.state.bids.map((b) => (
        <section className="offer" key={b.judgeId}>
          <b>
            {JUDGES.find((j) => j.id === b.judgeId)?.name} · {usd(b.amount)} for{' '}
            {b.equity}%
          </b>
          <p>
            {b.spoken} {b.conditions}
          </p>
          <div className="buttons">
            <button className="primary" onClick={() => decide('accept', b)}>
              Accept offer
            </button>
            {(room.mode === 'agent' ||
              (room.mode === 'panel' && !room.countered)) && (
              <button
                onClick={() => {
                  choose(b);
                  setAmount(String(b.amount));
                  setEquity(String(b.equity));
                }}
              >
                Counter
              </button>
            )}
          </div>
        </section>
      ))}
      {bid && (
        <>
          <div className="pair">
            <label>
              Counter (USD)
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label>
              Equity (%)
              <input
                type="number"
                value={equity}
                onChange={(e) => setEquity(e.target.value)}
              />
            </label>
          </div>
          <button
            disabled={
              !(+amount >= 1 && +amount <= 1e9 && +equity > 0 && +equity <= 100)
            }
            onClick={() =>
              decide('counter', { ...bid, amount: +amount, equity: +equity })
            }
          >
            Send counter
          </button>
        </>
      )}
      <button onClick={() => decide('pass')}>Pass on all offers</button>
    </>
  );
}
function Result() {
  const { state: s } = room;
  return (
    <>
      <small>{room.mode === 'practice' ? 'Practice' : 'Panel'} score</small>
      <h2 className="score">
        {s.pitch.score}
        <span>/100</span>
      </h2>
      <h2>
        {s.acceptedBid
          ? 'Deal accepted'
          : s.pitch.endReason === 'timeout'
            ? 'Time’s up'
            : 'That’s a wrap'}
      </h2>
      {s.acceptedBid && (
        <b>
          {JUDGES.find((j) => j.id === s.acceptedBid?.judgeId)?.name} ·{' '}
          {usd(s.acceptedBid.amount)} for {s.acceptedBid.equity}%
        </b>
      )}
      <p>{s.pitch.summary}</p>
      {room.mode === 'panel' && s.pitch.endReason !== 'timeout' && (
        <details className="ratings">
          <summary>Individual scores</summary>
          {s.judges.map((j, i) => (
            <div key={j.id}>
              <b>
                {j.name} · {room.labels[i]} · {j.interest}/100
              </b>
              <p>{j.spoken}</p>
            </div>
          ))}
        </details>
      )}
      <button className="primary" onClick={reset}>
        <RotateCcw />
        Play again
      </button>
    </>
  );
}
function App() {
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [modal, show] = useState(''),
    [full, setFull] = useState(false);
  const { state: s, mode } = room;
  useEffect(() => {
    room.notify = refresh;
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    refresh();
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode, s.pitch.status]);
  const status = s.pitch.status;
  const paused = s.pauseState.status === 'paused';
  return (
    <main className={status + (standalone ? '' : ' embedded')}>
      <div
        className="arena"
        style={{ backgroundImage: 'url(' + stage.arena + ')' }}
      />
      <header>
        <div className="brand">
          {standalone && (
            <span>
              <AudioLines />
            </span>
          )}
          Pitch the AI
        </div>
        <nav>
          <Sound
            cue={paused ? 'silence' : s.pitch.soundtrack}
            heartbeat={
              status === 'live' &&
              s.pitch.secondsLeft <= 120 &&
              s.presentationReset.status !== 'awaiting' &&
              s.presentationReset.status !== 'captured'
            }
          />
          {mode !== 'setup' && (
            <button onClick={() => show('End round')}>End round</button>
          )}
          <button
            className="how-built"
            onClick={() => show('How this was built')}
            aria-label="How this was built"
          >
            <CodeXml />
            <span>How this was built</span>
            {mode === 'setup' && <b className="mobile-built">How it’s built</b>}
          </button>
          <button onClick={() => show('How to play')} aria-label="How to play">
            <CircleHelp />
            <span>How to play</span>
          </button>
          {standalone && document.fullscreenEnabled && (
            <button
              aria-label="Toggle fullscreen"
              onClick={() =>
                full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Expand />}
            </button>
          )}
        </nav>
      </header>
      {room.countdown > 0 && (
        <output className="count-in">
          <b key={room.countdown}>{room.countdown}</b>
          <small>Entering the arena</small>
        </output>
      )}
      <div className={status === 'lobby' ? 'stage' : 'theater'}>
        {status === 'lobby' ? <Lobby /> : <Monitors />}
        <section className="desk">
          {status !== 'lobby' && <Metrics />}
          {mode === 'setup' ? (
            <Setup />
          ) : status === 'lobby' ? (
            mode === 'panel' ? (
              <p>Starting your panel…</p>
            ) : (
              <Waiting />
            )
          ) : status === 'live' ? (
            <div className="live-turn" hidden={paused}>
              <Round
                key={s.pitch.round + s.judgeRescue.status}
                offers={<Offers />}
              />
            </div>
          ) : (
            <Result />
          )}
          {paused && (
            <>
              <small>Arena paused</small>
              <h2>Take a moment</h2>
              <p>
                Your answer and remaining time are saved in this tab.{' '}
                {
                  s.judges.find((j) => j.id === s.pauseState.penalizedJudgeId)
                    ?.name
                }{' '}
                left the panel.
              </p>
              <button className="primary" onClick={resume}>
                Resume pitch
              </button>
            </>
          )}
          <div className="deck-links">
            {pauseCandidate() && (
              <button className="text" onClick={() => show('Pause the arena?')}>
                Pause round
              </button>
            )}
            {canRecall() && (
              <div className="buttons">
                {s.judges
                  .filter((j) => j.state === 'out')
                  .map((j) => (
                    <button
                      className="recall"
                      key={j.id}
                      onClick={() => recall(j.id)}
                    >
                      Recall {j.name.split(' ')[0]}
                    </button>
                  ))}
              </div>
            )}
            {mode !== 'setup' && (
              <button className="text" onClick={() => show('Room activity')}>
                View transcript <ChevronRight />
              </button>
            )}
          </div>
        </section>
      </div>
      {modal && (
        <dialog
          key={modal}
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => show('')}
        >
          <div className="row">
            <h2>{modal}</h2>
            <button aria-label="Close" onClick={() => show('')}>
              <X />
            </button>
          </div>
          {modal === 'How this was built' ? (
            <Behind />
          ) : modal === 'Pause the arena?' ? (
            <>
              <p>
                You can pause once. {pauseCandidate()?.name || 'One judge'} will
                leave the panel. After answering you can use your second chance
                to recall a judge for one final question.
              </p>
              <button
                disabled={!pauseCandidate()}
                className="primary"
                onClick={() => {
                  pause();
                  show('');
                }}
              >
                Pause and lose one judge
              </button>
            </>
          ) : modal === 'End round' ? (
            <>
              <p>
                End this session and clear the pitch, transcript and offers?
              </p>
              <button
                className="primary"
                onClick={() => {
                  show('');
                  reset();
                }}
              >
                End and clear
              </button>
            </>
          ) : modal === 'How to play' ? (
            <>
              <p>
                <b>01 · Choose your stakes</b>
                <br />
                Compete for a score or name your funding terms and negotiate a
                simulated investment.
              </p>
              <p>
                <b>02 · Meet the judges</b>
                <br />
                Practice uses scripted questions and follow-ups. Longer,
                specific answers with numbers earn points. In BringMy Apps, you
                can assign your saved AIs to the four seats. Judges can
                challenge answers, leave or reconsider an appeal before scoring
                the conversation. With WebMCP, your attached AI runs the panel.
              </p>
              <p>
                <b>03 · Make the call</b>
                <br />
                Only you can answer questions and decide whether to take a deal.
                The timer runs while this window is open.
              </p>
              <p>
                Choose Respond to start the answer clock. A judge can press for
                details or leave. Choose Wait, don’t go! within 20 seconds for a
                20-second appeal. Second Chance lets you recall one departed
                judge for a final question.
              </p>
              <p>
                Turn on sound to hear the arena respond to the panel. The
                heartbeat joins in the last two minutes. Photo feedback is
                optional. You can keep your original shot if a judge asks for a
                retake.
              </p>
              <p>
                Closing the game clears this session. Your chosen agent may
                retain what you share. Leave out confidential details.
              </p>
            </>
          ) : (
            <>
              <p>
                Room {s.roomCode} ·{' '}
                {mode === 'panel'
                  ? 'My AIs'
                  : mode === 'agent'
                    ? 'WebMCP'
                    : mode === 'practice'
                      ? 'Scripted practice'
                      : 'Lobby'}
              </p>
              {!s.conversation.length && <p>No turns yet.</p>}
              {s.conversation.map((m) => (
                <p key={m.id}>
                  <b>{m.author}</b>
                  <br />
                  {m.text}
                </p>
              ))}
              <button
                className="text"
                onClick={() => show('How this was built')}
              >
                How this was built <ChevronRight />
              </button>
            </>
          )}
        </dialog>
      )}
    </main>
  );
}
listenForPanel();
receiveHost(() => room.notify());
createRoot(document.getElementById('root')!).render(<App />);
