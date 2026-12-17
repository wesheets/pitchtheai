import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

async function setup() {
  const { outputFiles } = await build({
    entryPoints: ['portable/room.ts'],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'browser',
  });
  const installed = new Map();
  const document = {
    modelContext: {
      registerTool(tool, options) {
        installed.set(tool.name, tool.execute);
        options.signal.addEventListener('abort', () =>
          installed.delete(tool.name),
        );
      },
    },
  };
  const window = {};
  window.top = window;
  const module = { exports: {} };
  runInNewContext(outputFiles[0].text, {
    module,
    document,
    window,
    crypto,
    AbortController,
    structuredClone,
    setTimeout,
    clearTimeout,
    setInterval: () => {},
  });
  return { game: module.exports, installed };
}
const brief = {
  companyName: 'Test Co',
  founderName: 'Guest',
  askAmount: 80000,
  equity: 10,
  difficulty: 'medium',
  openingPitch: 'Our sample pitch.',
};

test('practice uses the panel without granting agent access', async () => {
  const { game, installed } = await setup();
  await game.start(brief, true);
  assert.equal(installed.size, 0);
  for (let n = 0; n < 4; n++) {
    assert.equal(game.room.state.founderTurn.status, 'awaiting');
    game.reply(
      'We charge 20 dollars per member and our ten partners bring in 200 dollars a month.',
    );
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(game.room.state.offerDecision.status, 'choosing');
  game.decide('accept', game.room.state.bids[0]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(game.room.state.pitch.amountRaised, 80000);
  assert.equal(game.room.state.pitch.status, 'final');
  assert.ok(game.room.events.some((e) => e.toolName === 'post_panel_verdict'));
});

test('live mode binds the room, preserves founder decisions and removes registrations on exit', async () => {
  const { game, installed } = await setup();
  assert.equal(installed.size, 0);
  await game.start(brief, false);
  assert.equal(installed.size, 10);
  const start = installed.get('start_pitch');
  const context = installed.get('get_pitch_context');
  const args = game.startArgs();
  await assert.rejects(start({ ...args, roomCode: 'wrong' }), /mismatch/);
  await assert.rejects(start({ ...args, equity: 25 }), /exact terms/);
  await start(args);
  const judge = {
    judgeId: 'priya',
    interest: 65,
    mood: 'intrigued',
    state: 'pressing',
    spoken: 'Show me.',
    question: 'What is your margin?',
    reactionStyle: 'neutral',
    answerQuality: 'unrated',
  };
  await installed.get('post_judge_turn')({ roundSummary: 'Economics', judge });
  const close = installed.get('post_panel_verdict');
  const outcome = {
    summary: 'Clear numbers.',
    score: 81,
    amountRaised: 80000,
    winningJudgeId: 'priya',
  };
  await assert.rejects(close(outcome), /not answered/);
  game.reply('Our gross margin is 62%.');
  assert.equal(
    (await installed.get('wait_for_founder_response')({})).response,
    'Our gross margin is 62%.',
  );
  await assert.rejects(close(outcome), /No offer/);
  await installed.get('post_bid_round')({
    bids: [{ judgeId: 'priya', amount: 80000, equity: 10, spoken: 'I am in.' }],
  });
  await assert.rejects(close(outcome), /choosing/);
  game.decide('accept', game.room.state.bids[0]);
  await assert.rejects(close({ ...outcome, amountRaised: 1 }), /exact offer/);
  await close(outcome);
  assert.equal((await context({})).pitch.score, 81);
  game.reset();
  assert.equal(installed.size, 0);
  await game.start(brief, false);
  await assert.rejects(context({}), /closed/);
});
