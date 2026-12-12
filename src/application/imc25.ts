import { checkMessage } from "@/application/checkMessage";
import { round4 } from "@/domain/eval";
import type { PatternId } from "@/domain/types";
import {
  type Imc25EvalReport,
  type Imc25IndiaItem,
  type Imc25PerTypeStats,
  type Imc25Row,
  type MappedScamType,
  parseImc25Csv,
} from "./imc25Csv";

export {
  type Imc25EvalReport,
  type Imc25IndiaItem,
  type Imc25PerTypeStats,
  type Imc25Row,
  type MappedScamType,
  parseImc25Csv,
};

const INDIA_ENTITY_AND_TEXT_RE =
  /\b(?:sbi|state\s+bank\s+of\s+india|yono|hdfc|icici|axis\s+bank|punjab\s+national(?:\s+bank)?|pnb|bank\s+of\s+baroda|canara\s+bank|union\s+bank\s+of\s+india|indian\s+bank|indian\s+overseas\s+bank|uco\s+bank|kotak|indusind|yes\s+bank|idbi|federal\s+bank|bandhan\s+bank|rbl\s+bank|bajaj\s+finserv|odisha\s+grameen|odisha\s+gramya|utkal\s+grameen|phonepe|google\s+pay|gpay|paytm|bhim|upi|amazon\s+pay|mobikwik|freecharge|npci|razorpay|cashfree|airtel|reliance\s+jio|jio|bsnl|tata\s+docomo|india\s+post|indiapost|blue\s*dart|delhivery|ekart|dtdc|flipkart|myntra|swiggy|zomato|irctc|makemytrip|bigbasket|nykaa|meesho|dream11|rummycircle|fastag|aadhaar|aadhar|pan\s*card|pancard|e-?kyc|uidai|epfo|trai|rbi|sebi|income\s+tax|pm[\s-]?kisan|digilocker|parivahan|e-?challan|mahadbt|bescom|msedcl|tangedco|tpcodl|tpnodl|tpsodl|tpwodl|inr)\b|₹|(?<!\d)\+91[\s-]?\d/iu;

const INR_RS_RE = /\bRs\.?\s*\d/iu;
const NON_INDIA_RUPEE_LANGUAGES = new Set(["urdu", "nepali", "sinhala"]);

/**
 * Select India-linked rows without pulling in explicit non-IND carrier rows.
 */
export function isIndiaLinkedRow(row: Imc25Row): boolean {
  const country = row.original_network_country.trim().toUpperCase();
  if (country === "IND") return true;
  if (country.length > 0) return false;

  const haystack = `${row.text}\n${row.named_entity}`;
  if (INDIA_ENTITY_AND_TEXT_RE.test(haystack)) return true;

  const lang = row.language.trim().toLowerCase();
  return !NON_INDIA_RUPEE_LANGUAGES.has(lang) && INR_RS_RE.test(haystack);
}

/**
 * Map IMC25 scam_type to Phrouros scam types where honest; otherwise "other".
 */
export function mapImc25ScamType(scamType: string): MappedScamType {
  const normalized = scamType.trim().toLowerCase();
  if (normalized === "banking") return "kyc_bank_block";
  if (normalized === "delivery") return "courier_parcel";
  return "other";
}

export function filterAndMapImc25(rows: readonly Imc25Row[]): Imc25IndiaItem[] {
  const items: Imc25IndiaItem[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !isIndiaLinkedRow(row)) continue;
    items.push({
      csvRowNumber: i + 2,
      row,
      mappedType: mapImc25ScamType(row.scam_type),
      textForEval: row.text,
    });
  }
  return items;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleDeterministically<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const left = copy[i];
    const right = copy[j];
    if (left !== undefined && right !== undefined) {
      copy[i] = right;
      copy[j] = left;
    }
  }
  return copy;
}

/**
 * Deterministically sample `count` items without mutating the input array.
 */
export function sampleRowsDeterministically<T>(
  items: readonly T[],
  count: number,
  seed: number,
): T[] {
  return shuffleDeterministically(items, seed).slice(
    0,
    Math.min(count, items.length),
  );
}

/**
 * Split items deterministically into dev and test halves using a fixed seed.
 */
export function splitImc25Rows<T>(
  items: readonly T[],
  seed: number,
): { dev: T[]; test: T[] } {
  const shuffled = shuffleDeterministically(items, seed);
  const mid = Math.floor(shuffled.length / 2);
  return {
    dev: shuffled.slice(0, mid),
    test: shuffled.slice(mid),
  };
}

function isMappedPattern(
  mapped: MappedScamType,
): mapped is Extract<PatternId, "kyc_bank_block" | "courier_parcel"> {
  return mapped === "kyc_bank_block" || mapped === "courier_parcel";
}

/**
 * Evaluate India-linked IMC25 rows using Phrouros rules-only path (no model/network calls).
 */
export async function evaluateImc25Rows(
  items: readonly Imc25IndiaItem[],
  split: "test" | "dev" | "all" = "test",
): Promise<Imc25EvalReport> {
  const countsByMappedType: Record<MappedScamType, number> = {
    kyc_bank_block: 0,
    courier_parcel: 0,
    other: 0,
  };
  const countsByDatasetScamType: Record<string, number> = {};
  const countsByLanguage: Record<string, number> = {};
  const byMappedType: Record<MappedScamType, Imc25PerTypeStats> = {
    kyc_bank_block: {
      total: 0,
      flaggedAsScam: 0,
      markedSafe: 0,
      typeMatched: 0,
    },
    courier_parcel: {
      total: 0,
      flaggedAsScam: 0,
      markedSafe: 0,
      typeMatched: 0,
    },
    other: { total: 0, flaggedAsScam: 0, markedSafe: 0, typeMatched: 0 },
  };

  let flaggedAsScam = 0;
  let markedSafe = 0;
  let mappedRowsTotal = 0;
  let mappedTypeMatches = 0;

  for (const item of items) {
    const datasetType = item.row.scam_type.trim() || "(empty)";
    countsByDatasetScamType[datasetType] =
      (countsByDatasetScamType[datasetType] ?? 0) + 1;

    const lang = item.row.language.trim() || "(empty)";
    countsByLanguage[lang] = (countsByLanguage[lang] ?? 0) + 1;

    countsByMappedType[item.mappedType]++;
    const bucket = byMappedType[item.mappedType];
    bucket.total++;

    const out = await checkMessage(item.textForEval, null);
    const isSuspicious = out.verdict.kind === "suspicious";

    if (isSuspicious) {
      flaggedAsScam++;
      bucket.flaggedAsScam++;
    } else {
      markedSafe++;
      bucket.markedSafe++;
    }

    if (isMappedPattern(item.mappedType)) {
      mappedRowsTotal++;
      if (
        out.verdict.kind === "suspicious" &&
        out.verdict.pattern === item.mappedType
      ) {
        mappedTypeMatches++;
        bucket.typeMatched++;
      }
    }
  }

  const totalIndiaRows = items.length;
  const recall = totalIndiaRows === 0 ? 1 : flaggedAsScam / totalIndiaRows;
  const scamTypeMatchRate =
    mappedRowsTotal === 0 ? 1 : mappedTypeMatches / mappedRowsTotal;

  return {
    dataset: "data/external/imc25/final_dataset_output.csv",
    split,
    rulesOnly: true,
    totalIndiaRows,
    countsByMappedType,
    countsByDatasetScamType,
    countsByLanguage,
    flaggedAsScam,
    markedSafe,
    recall: round4(recall),
    mappedRowsTotal,
    mappedTypeMatches,
    scamTypeMatchRate: round4(scamTypeMatchRate),
    byMappedType,
  };
}
