import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { room } from './room';
import { tools } from './tools';

const recipes = {
  'Interview coach': [
    'interviewer',
    'ask_question',
    'wait_for_answer',
    'give_feedback',
  ],
  'Design review': [
    'creative director',
    'request_revision',
    'wait_for_revision',
    'review_design',
  ],
  'Language tutor': [
    'conversation partner',
    'set_scene',
    'wait_for_reply',
    'explain_correction',
  ],
};
type Idea = keyof typeof recipes;
export function Behind() {
  const [idea, pick] = useState<Idea>('Interview coach');
  const [copied, mark] = useState(false);
  const [role, ask, wait, review] = recipes[idea];
  const brief =
    'Build a mobile-friendly ' +
    idea.toLowerCase() +
    ' for BringMy Playground as one self-contained HTML game. Give the player a scripted practice round. Offer WebMCP only after an explicit invitation. The AI acts as a ' +
    role +
    '. Expose ' +
    ask +
    ' to present one challenge, ' +
    wait +
    ' to wait for a real human reply, and ' +
    review +
    ' to show feedback. Block skipping a reply, changing rooms or responding as the player. Keep state local and show tool activity. No external requests or credentials. Return HTML and accessibility and flow tests. The WebMCP host integration needs separate review.';
  const calls = room.events.filter((e) => e.phase === 'called');
  return (
    <div className="behind">
      <p>
        BringMy opens the game in an isolated player. The game owns the timer
        and score. A WebMCP agent can use a small set of actions after you
        invite it.
      </p>
      <ol>
        {[
          [
            'The founder sets the terms',
            'start_pitch',
            'The room code and terms must match the visible pitch.',
          ],
          [
            'The room reacts',
            'update_pitch_details',
            'Judges select a cue from a fixed list. The player controls the sound.',
          ],
          [
            'A photo break',
            'wait_for_founder_readiness_photo',
            'One optional retake pauses the clock. Only the founder can replace or keep the photo.',
          ],
          [
            'A judge takes the floor',
            'post_judge_turn',
            'The tool updates a portrait and opens one question.',
          ],
          [
            'The player answers',
            'wait_for_founder_response',
            'Only the player can submit a reply. The next turn stays locked until a reply or timeout.',
          ],
          [
            'The panel decides',
            'post_panel_verdict',
            'The game checks the score limits and any deal you accepted.',
          ],
        ].map(([label, key, detail]) => (
          <li key={key}>
            <b>{label}</b>
            <code>{key}</code>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
      <details>
        <summary>This round · {calls.length} tool calls</summary>
        <p>
          {room.mode === 'panel'
            ? 'BringMy routes four questions and four scores to the selected AIs. Each sees the same transcript for scoring.'
            : room.mode === 'agent'
              ? 'WebMCP agent'
              : room.mode === 'practice'
                ? 'Local practice script. No AI connected.'
                : 'Start practice to see the same actions without an agent.'}
        </p>
        {room.events.map((event, i) => (
          <div key={i} className="row event">
            <code>{event.toolName}</code>
            {event.phase}
          </div>
        ))}
      </details>
      <details>
        <summary>See the question tool schema</summary>
        <pre>
          {JSON.stringify(tools.get('post_judge_turn')?.inputSchema, null, 2)}
        </pre>
      </details>
      <h3>Build your own</h3>
      <p>
        Choose an idea and give this brief to your AI. Test the HTML in Apps →
        Create app → Browser game. Live WebMCP tools need separate BringMy
        approval.
      </p>
      <select
        aria-label="App idea"
        value={idea}
        onChange={(e) => {
          mark(false);
          pick(e.target.value as Idea);
        }}
      >
        {Object.keys(recipes).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <div className="row flow">
        <code>{ask}</code>
        <ArrowRight />
        <code>{wait}</code>
        <ArrowRight />
        <code>{review}</code>
      </div>
      <textarea
        aria-label="Builder brief"
        readOnly
        value={brief}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="primary"
        onClick={async () => mark(await copyText(brief, 'Builder brief'))}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Copied' : 'Copy builder brief'}
      </button>
      <p className="note">
        If copying is blocked, the text is selected for manual copying.
      </p>
    </div>
  );
}
export async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="' + label + '"]',
    );
    field?.focus();
    field?.select();
    return false;
  }
}
