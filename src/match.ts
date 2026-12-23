import type { ResolvedTrack, SourceTrack, YouTubeCandidate } from "./types.js";

const NOISE = /\b(official|audio|video|lyrics?|hd|hq|4k|remaster(?:ed)?|explicit|clean|mv|visualizer|topic)\b/g;
const VARIANTS = ["live", "cover", "karaoke", "instrumental", "remix", "sped up", "slowed", "nightcore", "8d", "reverb", "acoustic", "demo"];

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\(feat\.[^)]*\)|\[feat\.[^\]]*\]|feat\..*$/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): Set<string> {
  return new Set(normalize(text).replace(NOISE, " ").split(" ").filter(Boolean));
}

function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size) return 0;
  let hit = 0;
  for (const t of a) if (b.has(t)) hit++;
  return hit / a.size;
}

/** Score one candidate against the source track. Pure and deterministic. */
export function scoreCandidate(source: SourceTrack, candidate: YouTubeCandidate): number {
  const candTokens = tokens(`${candidate.title} ${candidate.channel}`);
  let score = 0.55 * overlap(tokens(source.title), candTokens);
  if (source.artist) score += 0.25 * overlap(tokens(source.artist), candTokens);
  else score += 0.1;

  if (source.duration && candidate.duration) {
    const diff = Math.abs(source.duration - candidate.duration);
    score += diff <= 3 ? 0.15 : diff <= 10 ? 0.1 : diff <= 30 ? 0.04 : -0.1;
  }

  const candNorm = normalize(candidate.title);
  const sourceNorm = normalize(`${source.artist ?? ""} ${source.title}`);
  for (const variant of VARIANTS) {
    if (candNorm.includes(variant) && !sourceNorm.includes(variant)) score -= 0.12;
  }
  if (/official audio|official video|- topic$/.test(candNorm) || /- topic$/i.test(candidate.channel)) {
    score += 0.05;
  }
  return Math.max(0, Math.min(1, Math.round(score * 1000) / 1000));
}

export function rankCandidates(source: SourceTrack, candidates: YouTubeCandidate[]): ResolvedTrack[] {
  return candidates
    .map((c) => ({ ...c, confidence: scoreCandidate(source, c) }))
    .sort((a, b) => b.confidence - a.confidence);
}
