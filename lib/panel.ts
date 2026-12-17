import type {
  JudgeId,
  JudgeReaction,
  PitchDifficulty,
  PanelProfile,
  AnswerQuality,
} from '@/app/pitch-arena';

export const JUDGES: Array<{
  id: JudgeId;
  name: string;
  role: string;
  initials: string;
  color: string;
  portrait: string;
}> = [
  {
    id: 'maya',
    name: 'Maya Cross',
    role: 'Market realist',
    initials: 'MC',
    color: '#65e6ff',
    portrait: '/judges/maya-cross-sprite.png',
  },
  {
    id: 'julian',
    name: 'Julian Voss',
    role: 'Brand contrarian',
    initials: 'JV',
    color: '#bc9cff',
    portrait: '/judges/julian-voss-sprite.png',
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    role: 'Unit economics',
    initials: 'PN',
    color: '#ffc857',
    portrait: '/judges/priya-nair-sprite.png',
  },
  {
    id: 'theo',
    name: 'Theo Grant',
    role: 'Scale operator',
    initials: 'TG',
    color: '#ff7189',
    portrait: '/judges/theo-grant-sprite.png',
  },
];

export const DIFFICULTY_META: Record<
  PitchDifficulty,
  { label: string; responseSeconds: number; description: string }
> = {
  easy: {
    label: 'Easy',
    responseSeconds: 90,
    description: 'Coaching room · generous follow-ups',
  },
  medium: {
    label: 'Medium',
    responseSeconds: 75,
    description: 'Balanced room · honest pressure',
  },
  hard: {
    label: 'Hard',
    responseSeconds: 60,
    description: 'Sharper questions · authenticity checks',
  },
  legendary: {
    label: 'Legendary',
    responseSeconds: 45,
    description: 'No mercy · prove it is really your answer',
  },
};

export function responseWindow(difficulty: PitchDifficulty) {
  return DIFFICULTY_META[difficulty].responseSeconds;
}

export const DEFAULT_REACTIONS = Object.fromEntries(
  JUDGES.map((judge) => [
    judge.id,
    {
      judgeId: judge.id,
      state: 'listening',
      interest: 50,
      mood: 'skeptical',
      spoken: 'Waiting for the pitch.',
    } satisfies JudgeReaction,
  ]),
) as Record<JudgeId, JudgeReaction>;

function randomItem<T>(items: readonly T[]) {
  return items[Math.floor(Math.random() * items.length)];
}
export function createPanelProfile(): PanelProfile {
  const patience = ['short', 'medium', 'long'] as const;
  return {
    rivalry: randomItem([
      'Maya and Julian want to beat each other on this deal.',
      'Priya distrusts Theo’s growth-at-all-costs instincts.',
      'Theo will try to steal any deal Maya validates.',
      'Julian and Priya may surprise everyone with a joint offer.',
    ]),
    curveball: randomItem([
      'Ask how the business survives losing its largest customer.',
      'Demand a version of the pitch that works with half the requested capital.',
      'Challenge the founder to explain the product to a skeptical twelve-year-old.',
      'Reveal a hypothetical fast-follower and ask what remains defensible.',
      'No forced curveball this game; let the pitch create the drama.',
    ]),
    judges: {
      maya: {
        patience: randomItem(patience),
        secretHook:
          'Concrete distribution evidence can reverse her skepticism.',
      },
      julian: {
        patience: randomItem(patience),
        secretHook:
          'A memorable customer story matters more to him than a large market slide.',
      },
      priya: {
        patience: randomItem(patience),
        secretHook:
          'Inconsistent numbers make her leave quickly; crisp margins make her compete.',
      },
      theo: {
        patience: randomItem(patience),
        secretHook:
          'He wants proof the founder can execute under an ugly constraint.',
      },
    },
  };
}

export function scoreCeiling(
  quality: Record<AnswerQuality, number>,
  judges: Pick<JudgeReaction, 'state'>[],
) {
  const evasiveTotal = quality.evasive + quality.unanswered;
  const credibleTotal = quality.credible + quality.exceptional;
  const allJudgesOut = judges.every((reaction) => reaction.state === 'out');
  let scoreCap = allJudgesOut ? 30 : 100;
  if (credibleTotal === 0 && evasiveTotal >= 4) scoreCap = 8;
  else if (credibleTotal === 0 && evasiveTotal >= 3) scoreCap = 15;
  else if (evasiveTotal >= 3) scoreCap = Math.min(scoreCap, 24);
  else if (evasiveTotal >= 2) scoreCap = Math.min(scoreCap, 35);
  return scoreCap;
}
