# IMC 2025 External Benchmark Report ("Fishing for Smishing")

## 1. Dataset & Dev/Test Split

- **Source**: [Smishing-Dataset-IMC25](https://github.com/reportsmishing/Smishing-Dataset-IMC25) (`data/external/imc25/final_dataset_output.csv`, CC BY 4.0; see `data/external/imc25/SOURCE.md`)
- **Total CSV rows**: 33,869
- **India-linked rows selected**: 9,213 (`src/application/imc25.ts`)
- **Fixed-seed dev/test split (`seed=20250401`)**: saved in `data/external/imc25/split.json`
  - **Dev split**: 4,606 rows (used only for inspecting missed English bank/KYC and courier texts)
  - **Test split**: 4,607 rows (held out; `bun run eval:imc25` reports on this split only)

## 2. Test Split Counts by Mapped Scam Type

| Mapped Phrouros Type | Dataset `scam_type` Included | Test Row Count |
| --- | --- | ---: |
| `kyc_bank_block` | `banking` | 3,447 |
| `courier_parcel` | `delivery` | 88 |
| `other` | `others` (481), `telecom` (348), `spam` (132), `government` (108), `wrong number` (2), `(empty)` (1) | 1,072 |
| **Total (Test)** | | **4,607** |

## 3. Rules-Only Results on Test Split (`eval-imc25.json`)

Rules were tuned on the **dev** split only (handling `<URL>` placeholders, `A/C` / `Acct` / `PANCARD` / `PAN-eKYC` / credit-card reward-point expiry lures, and courier `undelivered` / `redelivery` / `incomplete address` lures in `src/domain/rulesData.ts`).

| Metric | Test Before Tuning | Test After DEV Tuning |
| --- | ---: | ---: |
| Smishing recall (`flaggedAsScam / 4607`) | 51.12% (2,355 / 4,607) | **76.43%** (3,521 / 4,607) |
| Marked safe (`no_known_pattern`) | 48.88% (2,252 / 4,607) | **23.77%** (1,095 / 4,607) |
| Mapped scam-type match (`kyc_bank_block` + `courier_parcel`) | 46.34% (1,638 / 3,535) | **66.93%** (2,366 / 3,535) |

### Per-Type Breakdown on Test Split (After DEV Tuning)

| Mapped Type | Total | Flagged Suspicious | Marked Safe | Scam-Type Matched |
| --- | ---: | ---: | ---: | ---: |
| `kyc_bank_block` | 3,447 | 2,879 (83.52%) | 568 | 2,354 (68.29%) |
| `courier_parcel` | 88 | 63 (71.59%) | 25 | 0 (0.00%) |
| `other` | 1,072 | 570 (53.17%) | 502 | N/A (unmapped) |

## 4. Full-Pipeline Run on Fixed 300-Row Test Sample (`eval-imc25-live-300.json`)

With `PRUNE_API_KEY` set in `.env`, the full `checkMessage` pipeline (local rules + Prune `scam-check` fallback when local rules do not name a pattern, capped at 300 calls) was run on a fixed-seed 300-row sample (`seed=20250401`) from the **test** split:

- **Sample size**: 300 rows
- **Prune calls made**: 157 (143 matched locally without calling the model)
- **Prune call outcomes**: 24 succeeded, 133 failed or timed out (12s timeout under 6x concurrency; `checkMessage` degraded gracefully to local rules)
- **Flagged suspicious**: **78.67%** (236 / 300)
- **Marked safe**: 21.33% (64 / 300)
- **Mapped scam-type match rate**: **64.29%** (144 / 224)

## 5. Limits & Caveats

- **Only `banking` -> `kyc_bank_block` and `delivery` -> `courier_parcel` are mapped**: the remaining 1,072 test rows (`others`, `telecom`, `spam`, `government`, `wrong number`, `(empty)`) do not map cleanly to Phrouros's 8 scam patterns without inventing labels, so they are grouped under `other` and excluded from the scam-type match rate denominator.
- **Language distribution on test**: out of 4,607 test rows, 4,548 are `English`, 41 are `Hindi`, 9 are `Unknown`/`unknown`/`(empty)`, and 9 are other languages (`Gujarati`: 2, `Spanish`: 2, `Urdu`: 1, `French`: 1, `Kannada`: 1, `Hebrew`: 1, `Indonesian`: 1). There are **0 Odia** rows, so this benchmark does not measure Phrouros's primary Odia rules.
- **Dataset labels are not re-verified**: IMC25 is built from public user-reported SMSes with automated/crowd labels; some rows (for example, genuine delivery tracking alerts or carrier messages) are labelled as smishing/delivery in the raw CSV. Do not treat raw dataset recall as verified precision/accuracy.
- **Placeholder anonymization**: IMC25 replaces URLs, phone numbers, dates, and some entity names with placeholders (`<URL>`, `<PHONE_NUMBER>`, `<DATE_TIME>`, `<NAMED_ENTITY>`).
