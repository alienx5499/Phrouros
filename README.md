# Phrouros

![Phrouros courtyard watch-post](/hero.webp)

Live URL: https://phrouros.0xprabal.com (coming soon)

I built Phrouros to help older people in Odisha check suspicious SMS and WhatsApp messages in Odia first (with an English toggle) and act fast during the golden hour if they have already paid a scammer.

## The problem

Financial cyber fraud moves faster than most people can react. Official reporting through the national cybercrime helpline `1930` and the National Cyber Crime Reporting Portal ([cybercrime.gov.in](https://cybercrime.gov.in)) works best when victims report immediately so the Citizen Financial Cyber Fraud Reporting and Management System (CFCFRMS) can alert banks and hold funds before they leave the system:

- More than Rs 5,489 crore has been saved across more than 17.82 lakh complaints through CFCFRMS, according to the Ministry of Home Affairs via PIB ([PRID 2146786](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2146786)).
- A later Rajya Sabha reply reported by Outlook Money put the figure at more than Rs 11,158 crore saved across more than 32.8 lakh complaints ([Outlook Money](https://www.outlookmoney.com/retirement/cyber-fraud-rs-11158-crore-saved-across-328-million-complaints-how-to-report-financial-fraud-on-cybercrime-portal)).
- In Odisha, the `1930` helpline operates 24x7 so victims can report financial fraud right away ([OdishaBytes](https://odishabytes.com/odishas-cyber-crime-helpline-made-operational-24x7-victims-urged-to-report-instantly/amp)).
- Both MHA ([PRID 2082761](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2082761)) and the RBI ([BE(A)WARE booklet](https://www.rbi.org.in/commonman/Upload/english/Content/PDFs/English%20BEAWARE.pdf)) warn that no legitimate agency conducts "digital arrest" over video calls or asks for an OTP, PIN, or money to verify an account.

Older adults often receive these messages in English or mixed scripts under time pressure. Phrouros gives them a plain Odia explanation of what the message is trying to do, never declares any message "safe", and turns panic into a structured `1930` and NCRP checklist.

## What it does

1. **Check (`/`):** Paste a suspicious SMS or WhatsApp message. Pure TypeScript rules in `src/domain/` check for 8 known scam patterns (`digital_arrest`, `kyc_bank_block`, `courier_parcel`, `investment_trading`, `job_task`, `lottery_prize`, `sextortion_threat`, `relative_in_trouble`) and "never-safe" triggers (OTP, PIN, screen sharing, or paying to verify). Never-safe rules always win over any model output. When local rules do not name a pattern and `PRUNE_API_KEY` is configured, Phrouros asks the model through Prune for classification and a plain explanation.
2. **I already paid (`/paid`):** Starts a live golden-hour timer since the payment, shows the 4 ordered rescue steps from `data/scripts.json` (call `1930`, block card or account with the bank, file at `cybercrime.gov.in`, keep evidence), and validates payment references (UPI/IMPS 12-digit RRN, NEFT 16 chars, RTGS 22 chars) and Indian bank/payment app names.
3. **Complaint packet (`/paid`):** Builds a copyable and downloadable NCRP complaint packet (`category`, `subCategory`, summary, transaction details, evidence checklist, SHA-256 fingerprint, and Prune receipt footer) with raw vs masked fields shown side by side.
4. **Encrypted family share (`/decrypt`):** Lets a victim lock the complaint packet in their browser with a 6-word passphrase (AES-256-GCM with PBKDF2-SHA256) and send the link or `.phrouros.json` file to a family member to unlock on their own device.

## Check a call recording (Gnani)

`POST /api/check-call` accepts up to 30 seconds (max 10 MB) of a suspicious phone call recording (`wav`, `mp3`, `ogg`, `flac`, `aac`, `m4a`, the formats Gnani accepts), transcribes it with Gnani's `prisma-v3.0` Speech-to-Text API (`https://api.vachana.ai/stt/v3`), masks phone/account numbers, UPI IDs, and emails, and runs the same `checkMessage` scam check on the transcript. The browser converts every mic recording, and any picked `webm`, `opus` or other file it can decode, to 16 kHz mono 16-bit WAV (about 960 KB for 30 s) before upload, so Chrome and Firefox recordings work too.

- **Languages supported:** Automatic detection (`indic-auto`) plus Hindi (`hi-IN`), Indian English (`en-IN`), Bengali (`bn-IN`), Gujarati (`gu-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), Marathi (`mr-IN`), Punjabi (`pa-IN`), Tamil (`ta-IN`), and Telugu (`te-IN`).
- **Odia limitation:** Gnani Speech-to-Text does not support Odia (`or-IN`) or Urdu yet. Callers speaking Hindi, English, or any of the 10 supported languages still receive the Phrouros scam verdict in Odia and English.
- **Privacy:** Audio is kept in memory only, never written to disk or stored by Phrouros, and is sent to Gnani solely for transcription. When `GNANI_API_KEY` is unset, `/api/check-call` returns `503` while all other routes continue working offline.

## How Prune is used

All server-side model and PII-shielding calls go through Prune (`https://api.withprune.com/v1/chat/completions`, model `gemini/gemini-3.5-flash-lite`) in `src/adapters/prune.ts`:

- **PII shield before the model:** On `/api/check`, `maskDeviceSensitive` masks 10 to 18 digit numbers, UPI IDs (`[UPI_ID]`), and email addresses (`[EMAIL]`) before calling Prune, and sends `X-Prune-Pii: tokenize` so Prune's vault guard also masks phone numbers and any remaining PII before the model sees the text. On `/paid`, the browser masks sensitive numbers, UPI IDs, and emails first, then `/api/packet` passes them through Prune's `pii-shield` template (`X-Prune-Cache: off`, `X-Prune-Pii: tokenize`) and shows original, device-masked, and Prune-masked values side by side.
- **Signed receipts and verify link:** Every Prune response carries `prune_metadata` with `receipt_request_id` and an Ed25519 `receipt_signature`. `verifyPruneReceipt` (`src/adapters/receiptVerify.ts`) verifies the signature with Web Crypto against Prune's pinned public key (`PRUNE_PUBLIC_KEY_PEM`). The packet footer prints the receipt ID, verification status, and the verify link `https://www.withprune.com/verify`.

## Security and privacy

- **Independent scan:** the ArgosX public-surface scan of https://phrouros.0xprabal.com scored 100/100, Green: nothing an anonymous visitor could see or exploit, Security 100, Accessibility 100, Performance 100. I fixed every earlier finding (a localhost preview image, missing robots.txt, sitemap and canonical tags). [Full report](https://getargosx.com/r/vvojgmjo).
- **No stored audio:** a call recording is converted to WAV in the browser, sent to Gnani for transcription, and kept in memory only; Phrouros writes no audio to disk.
- **No message storage:** Phrouros has no database, no analytics, and no tracking cookies. Message text and packet details are never stored on the server.
- **Masking before the model:** Long digit sequences (accounts, UTRs, Aadhaar-like numbers), UPI IDs, and email addresses are masked before leaving the device or before reaching the model, and Prune tokenizes phones and any remaining PII.
- **Client-side family share:** `src/domain/familyShare.ts` derives an AES-256-GCM key from a 6-word passphrase using `PBKDF2-SHA256` at `600,000` iterations in the browser. Neither the passphrase nor the plaintext packet touches the server.
- **Strict CSP and headers:** `src/proxy.ts` generates a fresh per-request nonce for `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`). `next.config.ts` sets `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: DENY`.
- **Rate limiting and body caps:** `/api/check` (30 req/min), `/api/packet` (30 req/min), and `/api/rescue` (60 req/min) enforce sliding-window rate limits with `429` and `Retry-After`, and reject payloads over 64 KB with `413`.

## Eval results

Phrouros is evaluated on two separate benchmarks, labelled honestly below:

### 1. Author-written advisory sets (`bun run eval`)

`data/eval.json` (83 items) and `data/eval.holdout.json` (32 items) are **author-written from official advisories** (MHA, I4C, RBI, Odisha Police) and are not a third-party benchmark.

| Run | Dataset | Precision | Recall | Pattern accuracy | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Offline rules (`bun run eval`) | `eval.json` (83 items) | 100.00% | 98.21% | 91.07% | TP=55, FP=0, FN=1, TN=27 |
| Offline rules (`bun run eval`) | `eval.holdout.json` (32 items) | 100.00% | 83.33% | 50.00% | TP=20, FP=0, FN=4, TN=8 |

### 2. IMC 2025 external dataset, India test split (`bun run eval:imc25`)

The 9,213 India-linked rows from [Smishing-Dataset-IMC25](https://github.com/reportsmishing/Smishing-Dataset-IMC25) were split once with a fixed seed (`20250401`) into dev (4,606 rows) and test (4,607 rows) halves in `data/external/imc25/split.json`. Rules were tuned only on dev; all numbers below are on the **test** split only (see `IMC25_REPORT.md` for full details and caveats).

| Run | Split / Sample | Recall (flagged suspicious) | Mapped scam-type match | Notes |
| --- | --- | ---: | ---: | --- |
| Offline rules (`bun run eval:imc25`) | IMC25 test (4,607 rows) | 76.43% (3,521 / 4,607) | 66.93% (2,366 / 3,535) | Before dev tuning: 51.12% recall, 46.34% type match |
| Full pipeline with Prune (capped at 300 calls) | IMC25 test sample (300 rows, seed `20250401`) | 78.67% (236 / 300) | 64.29% (144 / 224) | 157 Prune calls made (24 succeeded, 133 degraded gracefully to local rules) |

## Setup and tests

Requirements: Bun (`1.3.14` or compatible).

1. Install dependencies:
   ```bash
   bun install
   ```
2. Copy `.env.example` to `.env` and optionally set `PRUNE_API_KEY` for live model classification and PII-shielding (without it, offline rules and local masking run with zero network calls):
   ```bash
   cp .env.example .env
   ```
3. Run the development server:
   ```bash
   bun run dev
   ```
4. Run lint, typecheck, and unit/route tests:
   ```bash
   bun run check
   ```
5. Run the author-written eval and the IMC25 test-split eval:
   ```bash
   bun run eval
   bun run eval:imc25
   ```
6. Build for production:
   ```bash
   bunx next build
   ```

## Built with

- Next.js (App Router), React, TypeScript, Bun, Vitest, Biome
- Prune (AI gateway, PII shield, signed Ed25519 receipts) and Gemini
- Graphify (see [How I used Graphify](#how-i-used-graphify))

## How I used Graphify

I mapped the codebase into a knowledge graph with Graphify (561 nodes, 1359 edges, 16 communities), then used it to check the layering and spot hubs. The files are in [docs/graph](docs/graph), with the full write-up in [FINDINGS.md](docs/graph/FINDINGS.md).

- Layering holds. `src/domain` has no import edges to the application, adapters, ui or app layers, and the graph found no import cycles. All three API routes (check, packet, rescue) go through a use case.
- It also found small duplication (`round4()` in `src/domain/eval.ts` and `src/application/imc25.ts`, and a `maskOne` field-masking closure in `src/application/buildPacket.ts` and `src/ui/PaidWorkspace.tsx`), and the most connected code node is `getUiText()` in `src/ui/extraCopy.ts`. The graph surfaced those duplicate helpers and I merged both into `src/domain`.

The graph only reflects static imports. Its community clusters are loose (cohesion 0.05 to 0.25), so I would not treat them as module boundaries.

![Graphify knowledge graph of Phrouros](docs/graph/graph.svg)
