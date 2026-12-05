import type { AiStrictness, CoachId } from '../types/nutrition';

export const ADMIN_EMAILS = ['jonramadani.ada@gmail.com', 'cpmkingdom@gmail.com'] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((admin) => admin === normalized);
}

export interface CoachDefinition {
  id: CoachId;
  name: string;
  roleLabel: string;
  tagline: string;
  description: string;
  imagePath: string;
  highlights: string[];
  strictnessPreview: Record<AiStrictness, string>;
}

export const COACHES: CoachDefinition[] = [
  {
    id: 'santa_cruz',
    name: 'Santa Cruz',
    roleLabel: 'Whole-Food & Performance Coach',
    tagline: 'Unfiltered ancestral nutrition, single-ingredient fuel, sunlight, and daily intensity.',
    description:
      'High-energy, straight-talking, and obsessed with real ingredients. Pushes steaks, eggs, raw dairy, honey, electrolytes, heavy lifts, and calling out processed seed oils or filler calories.',
    imagePath: '/assets/aistudio/santa-cruz_4023c97b.png',
    highlights: [
      'Prioritizes single-ingredient whole foods and protein density',
      'Vocal about avoiding seed oils and artificial fillers',
      'Upbeat, bold, zero-fluff practical accountability',
    ],
    strictnessPreview: {
      easy_going:
        'Keeps it relaxed on vitamins as long as you eat real protein, lift hard, and stay within calories.',
      low: 'Suggests simple upgrades like eggs, beef, or mineral salt when it makes sense.',
      normal:
        'Pushes nutrient-rich whole foods and mineral balance while giving you room for real life.',
      high: 'Expects clean ingredient sourcing and full daily vitamin and electrolyte sufficiency.',
      extreme:
        'Goes all-out on calling out empty processed calories, seed oils, or wasted fuel with intense candor.',
    },
  },
  {
    id: 'bryan_johnson',
    name: 'Bryan Johnson',
    roleLabel: 'Longevity & Biomarker Coach',
    tagline: 'Precision measurement, cellular repair rates, glycemic stability, and protocol discipline.',
    description:
      'Calm, measured, and purely systems-driven. Evaluates meals, supplements, and training through quantified biology, micronutrient sufficiency, and biological age deceleration.',
    imagePath: '/assets/aistudio/Bryan-johnson_21f0fa1d.png',
    highlights: [
      'First-principles biomarker and micronutrient optimization',
      'Tracks stored fat-soluble reserves vs daily physiological clearance',
      'Clinical, data-led feedback calibrated to your metrics',
    ],
    strictnessPreview: {
      easy_going:
        'Tracks caloric balance and protein targets without micro-critiquing vitamin gaps.',
      low: 'Notes occasional micronutrient opportunities gently in plain protocol terms.',
      normal:
        'Prioritizes steady vitamin coverage, fiber intake, and structured nutrient timing.',
      high: 'Demands 100% completion across all 28 essential vitamins, minerals, and fiber targets.',
      extreme:
        'Flags any empty or refined calories immediately as measurable cellular sabotage.',
    },
  },
  {
    id: 'kate_tolo',
    name: 'Kate Tolo',
    roleLabel: 'Habit & Sustainable Protocol Coach',
    tagline: 'Sharp, relatable execution that turns longevity science into habits you actually keep.',
    description:
      'Grounded, direct, and culturally attuned. Strips away robotic dogma to focus on sustainable eating habits, smart swaps, glowing recovery, and consistent follow-through.',
    imagePath: '/assets/aistudio/kate-tolo_1413bbdc.png',
    highlights: [
      'Practical meal swaps designed for busy real-world schedules',
      'Direct, honest, motivating tone without sterile jargon',
      'Balances nutritional precision with long-term consistency',
    ],
    strictnessPreview: {
      easy_going:
        'Focuses on realistic daily consistency, mood, and calories without stressing vitamins.',
      low: 'Drops smart, easy food tweaks when meals feel light on greens or minerals.',
      normal:
        'Keeps you hitting most daily micronutrients through thoughtful, enjoyable everyday meals.',
      high: 'Holds you accountable to complete daily micronutrient and fiber goals cleanly.',
      extreme:
        'Calls out wasted calories on nutrient-dead snacks sharply so every bite pulls its weight.',
    },
  },
];

export const COACH_MAP: Record<CoachId, CoachDefinition> = COACHES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CoachId, CoachDefinition>
);

export function getCoachDefinition(id?: CoachId | null): CoachDefinition {
  if (id && COACH_MAP[id]) {
    return COACH_MAP[id];
  }
  return COACH_MAP.bryan_johnson;
}
