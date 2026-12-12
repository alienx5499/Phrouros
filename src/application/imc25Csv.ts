export interface Imc25Row {
  time: string;
  sender_id: string;
  telephone_number_type: string;
  original_network_name: string;
  original_network_country: string;
  text: string;
  translation: string;
  language: string;
  url_shortener: string;
  named_entity: string;
  scam_type: string;
  lure_principles: string;
}

export type MappedScamType = "kyc_bank_block" | "courier_parcel" | "other";

export interface Imc25IndiaItem {
  csvRowNumber: number;
  row: Imc25Row;
  mappedType: MappedScamType;
  textForEval: string;
}

export interface Imc25PerTypeStats {
  total: number;
  flaggedAsScam: number;
  markedSafe: number;
  typeMatched: number;
}

export interface Imc25EvalReport {
  dataset: string;
  split?: "test" | "dev" | "all";
  rulesOnly: boolean;
  totalIndiaRows: number;
  countsByMappedType: Record<MappedScamType, number>;
  countsByDatasetScamType: Record<string, number>;
  countsByLanguage: Record<string, number>;
  flaggedAsScam: number;
  markedSafe: number;
  recall: number;
  mappedRowsTotal: number;
  mappedTypeMatches: number;
  scamTypeMatchRate: number;
  byMappedType: Record<MappedScamType, Imc25PerTypeStats>;
}

/**
 * Parse RFC-4180 CSV text into typed IMC25 rows.
 */
export function parseImc25Csv(csvText: string): Imc25Row[] {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  if (records.length <= 1) return [];

  const rows: Imc25Row[] = [];
  for (let i = 1; i < records.length; i++) {
    const cols = records[i];
    if (!cols || (cols.length === 1 && cols[0] === "")) continue;
    rows.push({
      time: cols[0] ?? "",
      sender_id: cols[1] ?? "",
      telephone_number_type: cols[2] ?? "",
      original_network_name: cols[3] ?? "",
      original_network_country: cols[4] ?? "",
      text: cols[5] ?? "",
      translation: cols[6] ?? "",
      language: cols[7] ?? "",
      url_shortener: cols[8] ?? "",
      named_entity: cols[9] ?? "",
      scam_type: cols[10] ?? "",
      lure_principles: cols[11] ?? "",
    });
  }
  return rows;
}
