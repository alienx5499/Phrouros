import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  evaluateImc25Rows,
  filterAndMapImc25,
  type Imc25IndiaItem,
  parseImc25Csv,
  sampleRowsDeterministically,
  splitImc25Rows,
} from "@/application/imc25";

const CSV_PATH = resolve(
  process.cwd(),
  "data/external/imc25/final_dataset_output.csv",
);
const SPLIT_PATH = resolve(process.cwd(), "data/external/imc25/split.json");
const HANDCHECK_PATH = resolve(
  process.cwd(),
  "data/external/imc25/handcheck.md",
);
const OUTPUT_PATH = resolve(process.cwd(), "eval-imc25.json");
const SPLIT_SEED = 20250401;
const HANDCHECK_SEED = 20250401;
const HANDCHECK_COUNT = 100;

interface Imc25SplitFile {
  seed: number;
  totalIndiaRows: number;
  devCount: number;
  testCount: number;
  devCsvRows: number[];
  testCsvRows: number[];
}

function loadOrCreateSplit(indiaItems: readonly Imc25IndiaItem[]): {
  devItems: Imc25IndiaItem[];
  testItems: Imc25IndiaItem[];
} {
  const byRow = new Map<number, Imc25IndiaItem>(
    indiaItems.map((item) => [item.csvRowNumber, item]),
  );

  if (existsSync(SPLIT_PATH)) {
    const saved = JSON.parse(
      readFileSync(SPLIT_PATH, "utf8"),
    ) as Imc25SplitFile;
    const devItems = saved.devCsvRows
      .map((n) => byRow.get(n))
      .filter((x): x is Imc25IndiaItem => Boolean(x));
    const testItems = saved.testCsvRows
      .map((n) => byRow.get(n))
      .filter((x): x is Imc25IndiaItem => Boolean(x));
    return { devItems, testItems };
  }

  const { dev, test } = splitImc25Rows(indiaItems, SPLIT_SEED);
  const splitDoc: Imc25SplitFile = {
    seed: SPLIT_SEED,
    totalIndiaRows: indiaItems.length,
    devCount: dev.length,
    testCount: test.length,
    devCsvRows: dev.map((i) => i.csvRowNumber),
    testCsvRows: test.map((i) => i.csvRowNumber),
  };
  writeFileSync(SPLIT_PATH, `${JSON.stringify(splitDoc, null, 2)}\n`, "utf8");
  return { devItems: dev, testItems: test };
}

function formatHandcheckMarkdown(sample: readonly Imc25IndiaItem[]): string {
  const lines: string[] = [
    "# IMC 2025 India-Linked Sample for Human Verification",
    "",
    `- **Source**: \`data/external/imc25/final_dataset_output.csv\``,
    `- **Sample size**: ${sample.length} rows`,
    `- **Fixed seed**: \`${HANDCHECK_SEED}\``,
    "- **Note**: Dataset labels are unverified by Phrouros; check each row manually before making accuracy claims.",
    "",
  ];

  for (let i = 0; i < sample.length; i++) {
    const item = sample[i];
    if (!item) continue;
    const cleanText = item.row.text.replace(/\r?\n/g, " \\n ");
    lines.push(
      `## ${i + 1}. CSV Row ${item.csvRowNumber}: \`${item.row.scam_type || "(empty)"}\` -> \`${item.mappedType}\``,
    );
    lines.push("");
    lines.push(
      `- **Country**: ${item.row.original_network_country || "(empty)"} | **Language**: ${item.row.language || "(empty)"} | **Named Entity**: ${item.row.named_entity || "(none)"}`,
    );
    lines.push(
      `- **Verified**: [ ] India-linked  [ ] Label accurate  [ ] Note: `,
    );
    lines.push("");
    lines.push("```text");
    lines.push(cleanText);
    lines.push("```");
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

async function main(): Promise<void> {
  const csvRaw = readFileSync(CSV_PATH, "utf8");
  const allRows = parseImc25Csv(csvRaw);
  const indiaItems = filterAndMapImc25(allRows);
  const { devItems, testItems } = loadOrCreateSplit(indiaItems);

  const sample = sampleRowsDeterministically(
    indiaItems,
    HANDCHECK_COUNT,
    HANDCHECK_SEED,
  );
  writeFileSync(HANDCHECK_PATH, formatHandcheckMarkdown(sample), "utf8");

  const report = await evaluateImc25Rows(testItems, "test");
  writeFileSync(OUTPUT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log("=== IMC 2025 External Benchmark (TEST Split, Rules-Only) ===");
  console.log(`Total CSV rows:         ${allRows.length}`);
  console.log(
    `India-linked rows:      ${indiaItems.length} (dev=${devItems.length}, test=${testItems.length})`,
  );
  console.log("Test counts per mapped type:");
  console.log(
    `  - kyc_bank_block:     ${report.countsByMappedType.kyc_bank_block}`,
  );
  console.log(
    `  - courier_parcel:     ${report.countsByMappedType.courier_parcel}`,
  );
  console.log(`  - other:              ${report.countsByMappedType.other}`);
  console.log("");
  console.log(
    `Test smishing recall:   ${(report.recall * 100).toFixed(2)}% (${report.flaggedAsScam}/${report.totalIndiaRows} flagged suspicious)`,
  );
  console.log(
    `Test marked safe:       ${report.markedSafe} (${((report.markedSafe / report.totalIndiaRows) * 100).toFixed(2)}%)`,
  );
  console.log(
    `Test type match (map):  ${(report.scamTypeMatchRate * 100).toFixed(2)}% (${report.mappedTypeMatches}/${report.mappedRowsTotal} on kyc_bank_block + courier_parcel)`,
  );
  console.log(`\nSplit file: ${SPLIT_PATH}`);
  console.log(`Wrote ${OUTPUT_PATH}`);
}

void main();
