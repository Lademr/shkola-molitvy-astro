import data from '../data/spiritual-maturity.json';

export type Gender = 'male' | 'female';
export type Tone = 'encouraging' | 'neutral' | 'challenging';

export interface SphereScore {
  id: string;
  score: number;
}

export interface TestResult {
  version: string;
  date: string;
  gender: Gender;
  total: number;
  sphereScores: SphereScore[];
  profileId: string;
  stageId: string;
  tone: Tone;
  intro: Record<string, string>;
}

export interface IntroAnswers {
  experience: string;
  devotion: string;
  mentorship: string;
}

const SPHERE_IDS = ['s1', 's2', 's3', 's4', 's5'];

export function scoreTest(
  answers: Record<string, number>,
  gender: Gender
): { total: number; sphereScores: SphereScore[] } {
  const sphereScores: SphereScore[] = SPHERE_IDS.map(id => ({ id, score: 0 }));
  const qs = (data.questions as any)[gender] as Array<{ id: string; sphere: string }>;
  for (const q of qs) {
    const v = answers[q.id] ?? 0;
    const sp = sphereScores.find(x => x.id === q.sphere);
    if (sp) sp.score += v;
  }
  const total = sphereScores.reduce((a, b) => a + b.score, 0);
  return { total, sphereScores };
}

export function classifyStage(total: number) {
  return data.stages.find(st => total >= st.min && total <= st.max) ?? data.stages[0];
}

export function classifyProfile(total: number, sphereScores: SphereScore[]) {
  const map: Record<string, number> = {};
  for (const s of sphereScores) map[s.id] = s.score;
  const allGe8 = sphereScores.every(x => x.score >= 8);
  const anyLt8 = sphereScores.some(x => x.score < 8);

  for (const id of data.profilePriorityOrder) {
    const p = data.profiles.find(x => x.id === id);
    if (!p) continue;
    if (evalRule(p.rule, { total, ...map, allSpheres: allGe8, anySphere: anyLt8 })) {
      return p;
    }
  }
  return data.profiles.find(x => x.id === '2')!;
}

function evalRule(rule: string, ctx: Record<string, any>): boolean {
  try {
    const fn = new Function('ctx', `with(ctx){ return (${rule}); }`);
    return !!fn(ctx);
  } catch {
    return false;
  }
}

export function getTone(experience: string): Tone {
  const q = data.introBlock.questions.find(x => x.id === 'experience');
  const opt = q?.options.find(o => o.value === experience) as any;
  return (opt?.tone as Tone) ?? 'neutral';
}

export function getSpecialScenario(experience: string, profileId: string) {
  for (const [key, sc] of Object.entries(data.specialScenarios as Record<string, any>)) {
    const cond = String(sc.condition)
      .replace(/experience/g, JSON.stringify(experience))
      .replace(/profileId/g, JSON.stringify(profileId));
    try {
      if (new Function(`return (${cond})`)()) return { key, ...sc };
    } catch {
      /* ignore */
    }
  }
  return null;
}

export function getPriorityBlock(devotion: string) {
  const pb = data.introBlock.priorityBlock;
  return pb.triggerValues.includes(devotion) ? pb : null;
}

export function getSphereDef(id: string) {
  return data.spheres.find(x => x.id === id);
}

export function getRedFlags(sphereScores: SphereScore[]) {
  return sphereScores
    .filter(sc => {
      const def = getSphereDef(sc.id);
      return def && sc.score < def.criticalBelow;
    })
    .map(sc => ({ ...sc, def: getSphereDef(sc.id)! }));
}

export function getSupports(sphereScores: SphereScore[]) {
  return sphereScores
    .filter(sc => {
      const def = getSphereDef(sc.id);
      return def && sc.score >= def.strongMin;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

export function getWeakSpheres(sphereScores: SphereScore[]) {
  return sphereScores
    .filter(sc => {
      const def = getSphereDef(sc.id);
      return def && sc.score < def.weakBelow;
    })
    .sort((a, b) => a.score - b.score);
}

export function getPlansToShow(sphereScores: SphereScore[], profileId: string): string[] {
  if (profileId === '6b') {
    const weakOne = sphereScores
      .filter(sc => sc.score < 8)
      .sort((a, b) => a.score - b.score)[0];
    return weakOne ? [weakOne.id] : [];
  }
  const weak = getWeakSpheres(sphereScores);
  if (weak.length === 0) return [data.display.plansFallbackSphere];
  return weak.slice(0, data.display.plansCount).map(x => x.id);
}

export function saveResult(r: TestResult) {
  try {
    localStorage.setItem(data.meta.storageKey, JSON.stringify(r));
  } catch {
    /* ignore */
  }
}

export function loadResult(): TestResult | null {
  try {
    const raw = localStorage.getItem(data.meta.storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function compareWithPrevious(current: TestResult, prev: TestResult | null) {
  if (!prev || prev.version !== current.version) return null;
  if (prev.date === current.date) return null;
  return {
    prevDate: prev.date,
    prevTotal: prev.total,
    delta: current.total - prev.total
  };
}

export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return iso;
  }
}
