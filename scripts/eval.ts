import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import evalHoldoutData from "@data/eval.holdout.json";
import evalData from "@data/eval.json";
import { createPruneClients } from "@/adapters/prune";
import { checkMessage } from "@/application/checkMessage";
import {
  type EvalItem,
  type EvalMetrics,
  evaluateDataset,
} from "@/domain/eval";
import { PATTERN_IDS, type PatternId } from "@/domain/types";

interface BaselineMetrics {
  precision: number;
  recall: number;
  patternAccuracy: number;
}

interface EvalBaseline {
  eval: BaselineMetrics;
  holdout: BaselineMetrics;
}

const BASELINE_PATH = resolve(process.cwd(), "eval-baseline.json");

function toBaseline(metrics: EvalMetrics): BaselineMetrics {
  return {
    precision: metrics.precision,
    recall: metrics.recall,
    patternAccuracy: metrics.patternAccuracy,
  };
}

function printReport(name: string, report: EvalMetrics): void {
  console.log(`\n=== ${name} (${report.total} items) ===`);
  console.log(`Precision:        ${(report.precision * 100).toFixed(2)}%`);
  console.log(`Recall:           ${(report.recall * 100).toFixed(2)}%`);
  console.log(
    `Pattern accuracy: ${(report.patternAccuracy * 100).toFixed(2)}%`,
  );
  console.log(
    `TP=${report.truePositives} FP=${report.falsePositives} FN=${report.falseNegatives} TN=${report.trueNegatives}`,
  );
  if (report.misses.length > 0) {
    console.log("Misses:");
    for (const miss of report.misses) {
      console.log(
        `  - ${miss.id}: expected=${miss.expected} predicted=${miss.predicted ?? "null"}`,
      );
    }
  }
}

async function runLiveHoldout(items: readonly EvalItem[]): Promise<void> {
  const { modelClient } = createPruneClients();
  if (!modelClient) {
    console.log("\nSkipping live eval: PRUNE_API_KEY is not set.");
    return;
  }
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let patternCorrect = 0;
  let scamTotal = 0;
  let modelCalls = 0;

  for (const item of items) {
    const out = await checkMessage(item.text, modelClient);
    if (out.modelCalled) modelCalls++;
    const predictedPattern =
      out.verdict.kind === "suspicious" ? out.verdict.pattern : null;
    const isScamPredicted = out.verdict.kind === "suspicious";
    const isScamExpected = item.label !== "genuine";

    if (isScamExpected) {
      scamTotal++;
      if (isScamPredicted) tp++;
      else fn++;
      if (
        PATTERN_IDS.includes(item.label as PatternId) &&
        predictedPattern === item.label
      ) {
        patternCorrect++;
      }
    } else if (isScamPredicted) {
      fp++;
    } else {
      tn++;
    }
  }

  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  const patternAccuracy = scamTotal === 0 ? 1 : patternCorrect / scamTotal;

  console.log(
    `\n=== Model-assisted eval.holdout.json (${items.length} items, ${modelCalls} live Prune calls) ===`,
  );
  console.log(`Precision:        ${(precision * 100).toFixed(2)}%`);
  console.log(`Recall:           ${(recall * 100).toFixed(2)}%`);
  console.log(`Pattern accuracy: ${(patternAccuracy * 100).toFixed(2)}%`);
  console.log(`TP=${tp} FP=${fp} FN=${fn} TN=${tn}`);
}

async function main(): Promise<void> {
  const evalReport = evaluateDataset(evalData as readonly EvalItem[]);
  const holdoutReport = evaluateDataset(evalHoldoutData as readonly EvalItem[]);

  printReport(
    "eval.json (author-written from official advisories)",
    evalReport,
  );
  printReport(
    "eval.holdout.json (author-written from official advisories)",
    holdoutReport,
  );

  const current: EvalBaseline = {
    eval: toBaseline(evalReport),
    holdout: toBaseline(holdoutReport),
  };

  if (!existsSync(BASELINE_PATH)) {
    writeFileSync(
      BASELINE_PATH,
      `${JSON.stringify(current, null, 2)}\n`,
      "utf8",
    );
    console.log("\nWrote eval-baseline.json from current numbers.");
  } else {
    const baseline = JSON.parse(
      readFileSync(BASELINE_PATH, "utf8"),
    ) as EvalBaseline;
    const checks: Array<[string, number, number]> = [
      [
        "holdout.precision",
        current.holdout.precision,
        baseline.holdout.precision,
      ],
      ["holdout.recall", current.holdout.recall, baseline.holdout.recall],
      [
        "holdout.patternAccuracy",
        current.holdout.patternAccuracy,
        baseline.holdout.patternAccuracy,
      ],
    ];
    const regressions = checks.filter(([, cur, base]) => cur < base);
    if (regressions.length > 0) {
      console.error("\nEval gate failed (hold-out regression below baseline):");
      for (const [metric, cur, base] of regressions) {
        console.error(`  - ${metric}: ${cur} < baseline ${base}`);
      }
      process.exit(1);
    }
    console.log("\nEval gate passed (hold-out >= eval-baseline.json).");
  }

  if (process.env.EVAL_LIVE === "1") {
    await runLiveHoldout(evalHoldoutData as readonly EvalItem[]);
  }
}

void main();
