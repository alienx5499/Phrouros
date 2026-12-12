import { analyzeMessage } from "./patterns";
import { PATTERN_IDS, type PatternId } from "./types";

export interface EvalItem {
  id: string;
  language: string;
  label: string;
  text: string;
}

export interface EvalMetrics {
  total: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number;
  recall: number;
  patternAccuracy: number;
  misses: Array<{ id: string; expected: string; predicted: string | null }>;
}

export function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function evaluateDataset(items: readonly EvalItem[]): EvalMetrics {
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;
  let patternCorrect = 0;
  let scamTotal = 0;
  const misses: EvalMetrics["misses"] = [];

  for (const item of items) {
    const result = analyzeMessage(item.text);
    const isScamExpected = item.label !== "genuine";
    const isScamPredicted =
      result.neverSafeTriggered ||
      result.pattern !== null ||
      result.flags.length > 0;

    if (isScamExpected) {
      scamTotal++;
      if (isScamPredicted) {
        truePositives++;
      } else {
        falseNegatives++;
      }
      if (
        PATTERN_IDS.includes(item.label as PatternId) &&
        result.pattern === item.label
      ) {
        patternCorrect++;
      } else {
        misses.push({
          id: item.id,
          expected: item.label,
          predicted: result.pattern,
        });
      }
    } else if (isScamPredicted) {
      falsePositives++;
      misses.push({
        id: item.id,
        expected: "genuine",
        predicted: result.pattern ?? "suspicious",
      });
    } else {
      trueNegatives++;
    }
  }

  const precision =
    truePositives + falsePositives === 0
      ? 1
      : truePositives / (truePositives + falsePositives);
  const recall =
    truePositives + falseNegatives === 0
      ? 1
      : truePositives / (truePositives + falseNegatives);
  const patternAccuracy = scamTotal === 0 ? 1 : patternCorrect / scamTotal;

  return {
    total: items.length,
    truePositives,
    falsePositives,
    falseNegatives,
    trueNegatives,
    precision: round4(precision),
    recall: round4(recall),
    patternAccuracy: round4(patternAccuracy),
    misses,
  };
}
