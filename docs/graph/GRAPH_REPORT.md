# Graph Report - stage  (2026-12-11)

## Corpus Check
- Corpus is ~48,656 words - fits in a single context window. You may not need a graph.

## Summary
- 561 nodes · 1359 edges · 16 communities (15 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Prune adapter and ports
- Pages and static data
- Eval harness and rules
- Paid rescue flow
- Share and decrypt flow
- Copy and pattern data
- Dependencies and lint config
- API routes and checkMessage
- IMC25 eval pipeline
- Stylesheets
- Payment input checks
- IMC25 report concepts
- Biome config
- TypeScript config
- Bank picker data
- Vercel config

## God Nodes (most connected - your core abstractions)
1. `getUiText()` - 50 edges
2. `next` - 27 edges
3. `Language` - 25 edges
4. `vitest` - 21 edges
5. `useLanguage()` - 20 edges
6. `react` - 19 edges
7. `compilerOptions` - 17 edges
8. `ReceiptInfo` - 16 edges
9. `PaidWorkspace()` - 16 edges
10. `SiteShell()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `runLiveHoldout()` --calls--> `createPruneClients()`  [EXTRACTED]
  scripts/eval.ts → src/adapters/prune.ts
- `runLiveHoldout()` --calls--> `checkMessage()`  [EXTRACTED]
  scripts/eval.ts → src/application/checkMessage.ts
- `loadOrCreateSplit()` --calls--> `splitImc25Rows()`  [EXTRACTED]
  scripts/eval-imc25.ts → src/application/imc25.ts
- `main()` --calls--> `evaluateImc25Rows()`  [EXTRACTED]
  scripts/eval-imc25.ts → src/application/imc25.ts
- `main()` --calls--> `filterAndMapImc25()`  [EXTRACTED]
  scripts/eval-imc25.ts → src/application/imc25.ts

## Import Cycles
- None detected.

## Communities (16 total, 1 thin omitted)

### Community 0 - "Prune adapter and ports"
Cohesion: 0.05
Nodes (57): buildTemplateHeaders(), extractReceiptVerified(), postPruneChat(), PRUNE_BASE_URL, PRUNE_GEMINI_MODEL, PRUNE_TEMPLATE_IDS, PRUNE_TIMEOUT_MS, PruneClientOptions (+49 more)

### Community 1 - "Pages and static data"
Cohesion: 0.09
Nodes (36): NotFound(), HomePage(), PrivacyPage(), CheckWorkspace(), ExtraCopyEntry, getUiText(), FAQ, FaqSection() (+28 more)

### Community 2 - "Eval harness and rules"
Cohesion: 0.07
Nodes (36): vitest, BASELINE_PATH, BaselineMetrics, EvalBaseline, main(), printReport(), runLiveHoldout(), toBaseline() (+28 more)

### Community 3 - "Paid rescue flow"
Cohesion: 0.08
Nodes (32): PaidPage(), SensitiveFields, RESCUE_STEP_KEYS, RescueStep, STAGE_COPY_KEY, StartRescueResult, AttributedSegment, buildMaskAttribution() (+24 more)

### Community 4 - "Share and decrypt flow"
Cohesion: 0.09
Nodes (30): react, DecryptPage(), decodeSharePayload(), decryptShare(), deriveAesKey(), encodeSharePayload(), EncryptedShareEnvelope, encryptShare() (+22 more)

### Community 5 - "Copy and pattern data"
Cohesion: 0.13
Nodes (25): copyCache, CopyEntry, getPatternExplanation(), getPatternName(), hasEmOrEnDash(), patternNameCache, patternsById, scriptEntries (+17 more)

### Community 6 - "Dependencies and lint config"
Cohesion: 0.07
Nodes (35): dependencies, next@16.4.6, react@19.3.1, react-dom@19.3.1, devDependencies, @biomejs/biome@2.6.10, eslint@10.16.0, eslint-config-next@16.4.6 (+27 more)

### Community 7 - "API routes and checkMessage"
Cohesion: 0.12
Nodes (25): nextConfig, securityHeaders, next, createPruneClients(), CheckBody, POST(), Bucket, buckets (+17 more)

### Community 8 - "IMC25 eval pipeline"
Cohesion: 0.14
Nodes (26): RFC-4180, CSV_PATH, formatHandcheckMarkdown(), HANDCHECK_PATH, Imc25SplitFile, loadOrCreateSplit(), main(), OUTPUT_PATH (+18 more)

### Community 9 - "Stylesheets"
Cohesion: 0.08
Nodes (14): metadata, RootLayout(), sans, sansOr, serifOr, viewport, wordmark, getServerSnapshot() (+6 more)

### Community 10 - "Payment input checks"
Cohesion: 0.15
Nodes (21): checkAmount(), checkComplaint(), checkContact(), Checked, CheckedComplaint, checkReference(), ComplaintInput, fail() (+13 more)

### Community 11 - "IMC25 report concepts"
Cohesion: 0.12
Nodes (22): Benchmark limits: 0 Odia rows, unverified labels, placeholder anonymization, Smishing-Dataset-IMC25 (9,213 India rows of 33,869), Dev-split rule tuning (rulesData.ts), Full-pipeline 300-row run with Prune (78.67% flagged, 24/157 calls succeeded), Rules-only results: recall 51.12% -> 76.23%, type match 66.59%, Fixed-seed dev/test split (seed 20250401), Scam type mapping (banking->kyc_bank_block, delivery->courier_parcel, other), Author-written advisory eval sets (eval.json, holdout) (+14 more)

### Community 12 - "Biome config"
Cohesion: 0.10
Nodes (20): source, assist, actions, files, ignoreUnknown, includes, formatter, enabled (+12 more)

### Community 13 - "TypeScript config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "Bank picker data"
Cohesion: 0.25
Nodes (10): fold(), INDEXED_PAYEES, PAYEE_OPTIONS, PayeeOption, searchPayees(), BankPicker(), onKeyDown(), optId() (+2 more)

## Knowledge Gaps
- **5 isolated node(s):** `RFC-4180`, `README.md (Phrouros)`, `Signed Prune receipts (Ed25519 verify)`, `Tech stack (Next.js, Bun, TypeScript, Vitest, Biome)`, `Benchmark limits: 0 Odia rows, unverified labels, placeholder anonymization`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 183 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report**: run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `API routes and checkMessage` to `Pages and static data`, `Paid rescue flow`, `Share and decrypt flow`, `Copy and pattern data`, `Dependencies and lint config`, `Stylesheets`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **What connects `RFC-4180`, `README.md (Phrouros)`, `Signed Prune receipts (Ed25519 verify)` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Prune adapter and ports` be split into smaller, more focused modules?**
  _Cohesion score 0.053776079929473995 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Eval harness and rules` to `Prune adapter and ports`, `Paid rescue flow`, `Share and decrypt flow`, `Copy and pattern data`, `Dependencies and lint config`, `API routes and checkMessage`, `IMC25 eval pipeline`, `Payment input checks`, `Bank picker data`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Should `Pages and static data` be split into smaller, more focused modules?**
  _Cohesion score 0.08672659968270756 - nodes in this community are weakly interconnected._
- **Why does `getUiText()` connect `Pages and static data` to `Eval harness and rules`, `Paid rescue flow`, `Share and decrypt flow`, `Copy and pattern data`, `Payment input checks`, `Bank picker data`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Eval harness and rules` be split into smaller, more focused modules?**
  _Cohesion score 0.06887755102040816 - nodes in this community are weakly interconnected._