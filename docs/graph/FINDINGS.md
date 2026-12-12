# Graph findings

Source: `graph.json` built by Graphify 0.9.129 in standard mode. 561 nodes, 1359 edges, 16 communities. Edges are 99% EXTRACTED (AST) and 1% INFERRED (10 edges, avg confidence 0.85). Scope: src/, scripts/, data/*.json, README.md, IMC25_REPORT.md and config files. No source code was edited. Import cycles: none detected.

## 1. Does src/domain import from outer layers?

No. Across all file-level `imports` edges, `src/domain` has zero edges to application, adapters, ui or app. Domain imports only itself, plus `@data/*.json` (banks.ts and similar). A plain grep of `src/domain` agrees.

Layer-to-layer import edges (includes test files):

| From | To | Edges |
|---|---|---|
| ui | domain | 88 |
| application | domain | 32 |
| app | ui | 14 |
| adapters | domain | 11 |
| adapters | application | 10 |
| ui | application | 8 |
| app | domain | 7 |
| app | application | 6 |
| app | adapters | 4 |

No edge points inward in the wrong direction. adapters to application is only `src/application/ports.ts` (the port interfaces), as expected. application never imports adapters or ui.

## 2. Is every API route wired through a use case?

Yes, all three.

| Route | Use case | Other imports |
|---|---|---|
| src/app/api/check/route.ts | application/checkMessage | adapters/prune (createPruneClients) |
| src/app/api/packet/route.ts | application/buildPacket | adapters/prune, domain/types |
| src/app/api/rescue/route.ts | application/startRescue | domain/types |

Routes also share `src/app/api/_lib/` (request and rate-limit helpers). The routes build the Prune clients themselves (they act as the composition root). That is a design choice, not a violation.

Worth knowing: UI components also import use cases directly. `ui/CheckWorkspace.tsx` imports checkMessage, and `ui/PaidWorkspace.tsx` and `ui/PaidMaskPanel.tsx` import buildPacket. Layering still holds, but it means those use cases run client side as well as behind the routes.

## 3. Duplicate helpers

Found by comparing same-label functions in the graph, then reading the code.

- `round4()` in `src/domain/eval.ts:23` and `src/application/imc25.ts:27`. Byte-identical bodies. The application copy could import from domain.
- `maskOne()` local closure in `src/application/buildPacket.ts:49` and `src/ui/PaidWorkspace.tsx:123`. Same name, same four fields masked. I did not diff the bodies, so treat it as a likely duplicate to check.

**Fixed:** Exported `round4()` from `src/domain/eval.ts` and imported it in `src/application/imc25.ts`. Extracted `maskDeviceSensitiveFields()` (with `SensitiveFields`) into `src/domain/masking.ts` and replaced both `maskOne()` closures in `src/application/buildPacket.ts` and `src/ui/PaidWorkspace.tsx`.
- `main()` in `scripts/eval.ts` and `scripts/eval-imc25.ts`: two separate CLI entry points, not a real duplicate.
- Same-name `handleSubmit()` (CheckWorkspace, PaidWorkspace), `onKeyDown()` (BankPicker, ScamTypes) and `POST()` (three routes) are normal per-component or per-route names, not duplicates by themselves.

The graph also flagged two INFERRED `semantically_similar_to` edges, both between documentation concepts (eval sets and IMC25 results), not code.

## 4. Hubs

Top nodes by edge count:

1. `src/domain/types.ts` (53 edges), the shared type vocabulary. `Language` alone has 25.
2. `getUiText()` in `src/ui/extraCopy.ts` (50 edges). File node `extraCopy.ts` has 32 more. The biggest code hub and the most coupled UI piece.
3. `src/ui/PaidWorkspace.tsx` (41)
4. `src/adapters/prune.ts` (33)
5. `src/domain/patterns.ts` (25)
6. `src/application/imc25.ts` (24) and `src/application/buildPacket.ts` (24)
7. `src/domain/copy.ts` (22), `LanguageContext.tsx` and `useLanguage()` (about 20 each)

Package nodes `next` (27), `vitest` (21) and `react` (19) are also high, as expected.

## 5. Community clusters

Cohesion scores are low everywhere (0.05 to 0.25), so clusters are loose groupings, not clean modules. Many mix layers. The labels are mine.

| # | Label | Nodes | Cohesion |
|---|---|---|---|
| 0 | Prune adapter and ports | 83 | 0.05 |
| 1 | Pages and static data | 62 | 0.09 |
| 2 | Eval harness and rules | 49 | 0.07 |
| 3 | Paid rescue flow | 46 | 0.08 |
| 4 | Share and decrypt flow | 44 | 0.09 |
| 5 | Copy and pattern data | 39 | 0.13 |
| 6 | Dependencies and lint config | 37 | 0.07 |
| 7 | API routes and checkMessage | 36 | 0.12 |
| 8 | IMC25 eval pipeline | 31 | 0.14 |
| 9 | Stylesheets | 29 | 0.08 |
| 10 | Payment input checks | 24 | 0.15 |
| 11 | IMC25 report concepts (README, IMC25_REPORT.md) | 23 | 0.12 |
| 12 | Biome config | 21 | 0.10 |
| 13 | TypeScript config | 21 | 0.10 |
| 14 | Bank picker data | 14 | 0.25 |
| 15 | Vercel config | 2 | 1.00 |

## Limits of this check

- The layering result comes from static import edges. Dynamic or runtime coupling is not shown.
- The corpus is about 48k words, which Graphify itself says fits one context window, so the graph is a map more than a necessity.
- `.test.ts` files with no symbols (18 files yielded none) add few edges.
