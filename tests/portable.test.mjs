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
    assert.equal(game.room.state.founderTurn.status, 'presenting');
    assert.equal(game.room.state.founderTurn.deadline, undefined);
    game.respond();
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
  assert.equal(installed.size, 12);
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
  game.respond();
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

const samplePhoto = {
  url: 'data:image/jpeg;base64,YWJj',
  lighting: 'dim',
  aspect: 'portrait',
};
for (const keep of [true, false]) {
  test(
    'invited judge pauses for one opt-in photo and resumes after ' +
      (keep ? 'skip' : 'review'),
    async () => {
      const { game, installed } = await setup();
      game.room.photo = samplePhoto;
      game.room.sharePhoto = true;
      await game.start(brief, false);
      const call = (name, args = {}) => installed.get(name)(args);
      await call('start_pitch', game.startArgs());
      const s = game.room.state;
      const judge = {
        judgeId: 'maya',
        state: 'pressing',
        interest: 50,
        mood: 'intrigued',
        reactionStyle: 'neutral',
        spoken: 'Please adjust the lighting.',
        answerQuality: 'unrated',
      };
      const post = (fields) =>
        call('post_judge_turn', {
          roundSummary: 'Presentation',
          judge: { ...judge, ...fields },
        });
      const review = () =>
        call('review_pitch_evidence', {
          reviews: [
            {
              materialId: s.materials[0].id,
              summary: 'Lighting is low in this photo.',
            },
          ],
        });
      await assert.rejects(
        post({ presentationReset: true }),
        /evidence|material|review/i,
      );
      await review();
      await call('update_pitch_details', {
        companyName: brief.companyName,
        equity: 10,
        askAmount: 80000,
        mood: 'tense',
        soundtrack: 'tense',
        favorability: 45,
      });
      assert.equal(s.pitch.soundtrack, 'tense');
      await post({ presentationReset: true });
      const wait = call('wait_for_founder_readiness_photo', {
        timeoutSeconds: 2,
      });
      s.presentationReset.requestedAt -= 30000;
      await assert.rejects(post({ question: 'Ready?' }), /paused/);
      game.retake(
        keep
          ? undefined
          : { ...samplePhoto, url: 'data:image/jpeg;base64,ZGVm' },
      );
      assert.equal((await wait).status, keep ? 'skipped' : 'captured');
      if (!keep) {
        assert.equal(s.materials.length, 1);
        assert.equal(s.materials[0].url, 'data:image/jpeg;base64,ZGVm');
        await assert.rejects(post({ question: 'Ready?' }), /review/i);
        await review();
      }
      assert.ok(s.pauseState.totalPausedSeconds >= 30);
      await assert.rejects(post({ judgeId: 'theo' }), /same judge/);
      await assert.rejects(post({ presentationReset: true }), /already/);
      await post({ question: 'Ready?' });
      assert.equal(s.founderTurn.status, 'presenting');
      game.reset();
      assert.equal(game.room.photo, undefined);
      assert.equal(game.room.state.materials.length, 0);
    },
  );
}
test('photo without consent stays outside the agent snapshot', async () => {
  const { game, installed } = await setup();
  game.room.photo = samplePhoto;
  await game.start(brief, false);
  const context = await installed.get('start_pitch')(game.startArgs());
  assert.equal(JSON.stringify(context).includes(samplePhoto.url), false);
  assert.equal(game.room.state.materials.length, 0);
});

test('browser agent cannot advance during a pause or bypass a recalled judge', async () => {
  const { game, installed } = await setup();
  await game.start(brief, false);
  await installed.get('start_pitch')(game.startArgs());
  const post = (id) =>
    installed.get('post_judge_turn')({
      roundSummary: 'Strategy',
      judge: {
        judgeId: id,
        interest: 60,
        mood: 'intrigued',
        state: 'pressing',
        question: 'Who pays?',
        spoken: 'Show me.',
        reactionStyle: 'neutral',
        answerQuality: 'unrated',
      },
    });
  await post('maya');
  game.respond();
  const s = game.room.state,
    deadline = s.founderTurn.deadline;
  game.pause();
  s.pauseState.pausedAt -= 10000;
  assert.equal(s.pauseState.status, 'paused');
  await assert.rejects(post('maya'), /paused/);
  game.reply('While paused');
  assert.equal(s.founderTurn.status, 'awaiting');
  game.resume();
  assert.ok(s.founderTurn.deadline >= deadline + 10000);
  assert.equal(game.pauseCandidate(), undefined);
  game.reply('Restaurants');
  const id = s.pauseState.penalizedJudgeId;
  game.recall(id);
  assert.equal(s.judgeLifeline.status, 'pending');
  await assert.rejects(post('maya'), /recalled/);
  await assert.rejects(
    installed.get('post_panel_verdict')({
      summary: 'test',
      score: 50,
      amountRaised: 0,
    }),
    /recalled/,
  );
  await post(id);
  assert.equal(s.judgeLifeline.status, 'resolved');
});

test('a weak pitch can win back one judge, lose another and use Second Chance', async () => {
  const { game } = await setup();
  await game.start(brief, true);
  const s = game.room.state;
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const answer = async (text) => {
    assert.equal(s.founderTurn.status, 'presenting');
    game.respond();
    game.reply(text);
    await settle();
  };
  const evidence =
    'We have 23 customers who pay $30 each month for reliable local service.';
  await answer('Yes.');
  assert.equal(s.founderTurn.judgeId, 'maya');
  await answer('No.');
  assert.equal(s.judgeRescue.status, 'offered');
  s.judgeRescue.deadline = Date.now() + 5000;
  game.respond();
  assert.ok(s.judgeRescue.deadline > Date.now() + 18000);
  game.appeal(evidence);
  await settle();
  assert.equal(s.judgeRescue.status, 'saved');
  await answer('Yes.');
  await answer('No.');
  assert.equal(s.judgeRescue.judgeId, 'julian');
  game.appeal('');
  await settle();
  await answer(evidence);
  await answer(evidence);
  assert.equal(game.canRecall(), true);
  game.recall('julian');
  await settle();
  assert.equal(s.founderTurn.judgeId, 'julian');
  await answer(evidence);
  assert.equal(s.judgeLifeline.status, 'resolved');
  assert.equal(s.offerDecision.status, 'choosing');
});
