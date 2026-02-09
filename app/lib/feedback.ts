const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const clampScore = (value: number) => Math.min(100, Math.max(0, value));

const parseScore = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return clampScore(value);
  }

  if (typeof value === "string") {
    const match = value.match(/-?\d+(\.\d+)?/);
    if (!match) return null;
    const num = Number(match[0]);
    return Number.isFinite(num) ? clampScore(num) : null;
  }

  return null;
};

const extractJson = (text: string): string | null => {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;
  return text.slice(first, last + 1);
};

const safeParseJson = (text: string): unknown | null => {
  try {
    return JSON.parse(text);
  } catch {
    const extracted = extractJson(text);
    if (!extracted) return null;
    try {
      return JSON.parse(extracted);
    } catch {
      return null;
    }
  }
};

const toATSTips = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((tip) => ({
          type: tip?.type === "good" ? "good" : "improve",
          tip: typeof tip?.tip === "string" ? tip.tip : "",
        }))
        .filter((tip) => tip.tip.length > 0)
    : [];

const toCategoryTips = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((tip) => ({
          type: tip?.type === "good" ? "good" : "improve",
          tip: typeof tip?.tip === "string" ? tip.tip : "",
          explanation:
            typeof tip?.explanation === "string" ? tip.explanation : "",
        }))
        .filter((tip) => tip.tip.length > 0 || tip.explanation.length > 0)
    : [];

export const emptyFeedback: Feedback = {
  overallScore: 0,
  ATS: { score: 0, tips: [] },
  toneAndStyle: { score: 0, tips: [] },
  content: { score: 0, tips: [] },
  structure: { score: 0, tips: [] },
  skills: { score: 0, tips: [] },
};

export const normalizeFeedback = (raw: unknown): Feedback | null => {
  const parsed =
    typeof raw === "string" ? safeParseJson(raw) : (raw as unknown);

  if (!isRecord(parsed)) return null;

  const ats = isRecord(parsed.ATS) ? parsed.ATS : {};
  const toneAndStyle = isRecord(parsed.toneAndStyle)
    ? parsed.toneAndStyle
    : {};
  const content = isRecord(parsed.content) ? parsed.content : {};
  const structure = isRecord(parsed.structure) ? parsed.structure : {};
  const skills = isRecord(parsed.skills) ? parsed.skills : {};

  const overallScore = parseScore(parsed.overallScore);
  const atsScore = parseScore(ats.score);
  const toneScore = parseScore(toneAndStyle.score);
  const contentScore = parseScore(content.score);
  const structureScore = parseScore(structure.score);
  const skillsScore = parseScore(skills.score);

  const atsTips = toATSTips(ats.tips);
  const toneTips = toCategoryTips(toneAndStyle.tips);
  const contentTips = toCategoryTips(content.tips);
  const structureTips = toCategoryTips(structure.tips);
  const skillsTips = toCategoryTips(skills.tips);

  const hasAnyScore = [
    overallScore,
    atsScore,
    toneScore,
    contentScore,
    structureScore,
    skillsScore,
  ].some((score) => score !== null);

  const hasAnyTips =
    atsTips.length > 0 ||
    toneTips.length > 0 ||
    contentTips.length > 0 ||
    structureTips.length > 0 ||
    skillsTips.length > 0;

  if (!hasAnyScore && !hasAnyTips) return null;

  return {
    overallScore: overallScore ?? 0,
    ATS: {
      score: atsScore ?? 0,
      tips: atsTips,
    },
    toneAndStyle: {
      score: toneScore ?? 0,
      tips: toneTips,
    },
    content: {
      score: contentScore ?? 0,
      tips: contentTips,
    },
    structure: {
      score: structureScore ?? 0,
      tips: structureTips,
    },
    skills: {
      score: skillsScore ?? 0,
      tips: skillsTips,
    },
  };
};
