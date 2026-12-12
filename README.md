<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
    <img src="docs/images/logo-light.png" alt="Phrouros logo: a lantern with a gold flame hanging from a watch-post bracket" width="120" height="120">
  </picture>
  <br>
  Phrouros
</h1>

<p align="center"><b>A watchman for the message you are not sure about, in Odia.</b></p>

<p align="center">Check a suspicious SMS, WhatsApp message or call in Odia, and if you already paid, act inside the first hour.</p>

<p align="center"><a href="https://phrouros.0xprabal.com">Live site</a> · <a href="https://youtu.be/XdKgZLP9TAw">Video</a> · <a href="https://getargosx.com/r/vvojgmjo">Security report</a> · <a href="https://github.com/alienx5499/Phrouros">Repo</a></p>

<p align="center"><a href="https://github.com/alienx5499/Phrouros/actions/workflows/ci.yml"><img src="https://github.com/alienx5499/Phrouros/actions/workflows/ci.yml/badge.svg" alt="CI"></a></p>

![A courtyard watch-post with a thatched tower, a lantern and a red flag over a village gate, with an elder and a child on the porch](docs/images/hero.webp)

**An older person in Odisha gets a message that says a CBI officer has put them under "digital arrest", and that they must not tell their family. Phrouros reads it in Odia, highlights the exact phrases that give it away, names the scam, and never tells anyone a message is safe. If they already paid, it starts a golden-hour timer, lists the four rescue steps in order and builds a complaint packet for the national cybercrime portal with the account numbers masked. On 4,607 held-out India SMS rows from the IMC25 dataset the rules flag 76.43% as scams, and on my 115 author-written advisory items they raise 0 false alarms.**

Built for HackOdisha 6.0.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/built-with-dark.png"><img src="docs/images/built-with.png" alt="Built with Prune, Gnani, Graphify, ArgosX, Gemini, Next.js, Vercel and Bun" width="860" height="162"></picture></p>

- Live site: https://phrouros.0xprabal.com
- Security report (ArgosX, 100/100): https://getargosx.com/r/vvojgmjo
- Repo: https://github.com/alienx5499/Phrouros
- Video (2:58): https://youtu.be/XdKgZLP9TAw

https://github.com/user-attachments/assets/9ba71bb2-9805-4761-93c5-ba596d807deb

Video chapters: [0:00](https://youtu.be/XdKgZLP9TAw?t=0) the problem · [0:54](https://youtu.be/XdKgZLP9TAw?t=54) checking a message · [1:14](https://youtu.be/XdKgZLP9TAw?t=74) checking a call · [1:32](https://youtu.be/XdKgZLP9TAw?t=92) "I already paid" and the complaint packet · [2:09](https://youtu.be/XdKgZLP9TAw?t=129) the family share · [2:40](https://youtu.be/XdKgZLP9TAw?t=160) how it is built

Phrouros is a free helper, not an official service. It never says a message is safe, and it does not file a complaint for you.

| At a glance |  |
| --- | --- |
| Check | 8 known scam patterns plus "never-safe" triggers (OTP, PIN, screen sharing, paying to verify) as plain TypeScript rules; the never-safe rules always beat a model answer ([what it does](#what-it-does)) |
| Rescue | Golden-hour timer, 4 ordered steps from `1930` to evidence, payment reference validation, a copyable NCRP complaint packet ([what it does](#what-it-does)) |
| Calls | Gnani `prisma-v3.0` transcribes up to 30 s of a call, the same check runs on the transcript ([Gnani](#gnani)) |
| Privacy | No database, no analytics, no tracking cookies, no stored audio; numbers, UPI IDs and emails are masked before the model ([Prune](#prune), [security](#security-and-privacy)) |
| Own data | 83 + 32 advisory items: 100.00% precision, 98.21% and 83.33% recall ([eval results](#eval-results)) |
| External data | IMC25 India test split, 4,607 rows: 76.43% flagged, 66.93% mapped type match ([eval results](#eval-results)) |
| Security | ArgosX public scan of the live site: 100/100, Green ([security](#security-and-privacy)) |
| Tests | 147 passing in 30 files ([tests](#tests)) |

## For judges: 5-minute path

No login and no key are needed. Odia is the default language; the button at the top right switches to English.

Video: [0:00](https://youtu.be/XdKgZLP9TAw?t=0) the problem · [0:54](https://youtu.be/XdKgZLP9TAw?t=54) a message verdict · [1:14](https://youtu.be/XdKgZLP9TAw?t=74) a call verdict · [1:32](https://youtu.be/XdKgZLP9TAw?t=92) the rescue timer and the masked packet · [2:09](https://youtu.be/XdKgZLP9TAw?t=129) the family share

<p align="center"><img src="docs/images/site-check-message.webp" alt="The Phrouros verdict page in Odia for a digital arrest message: a red banner, the scam name, why it is suspicious, four red flags, and the pasted message with the CBI, digital arrest, video call and tell no one phrases highlighted" width="900"></p>

The verdict for an Odia digital arrest message on the live site (12 Dec 2026). The phrases that gave it away are highlighted in the message.

1. Open https://phrouros.0xprabal.com/check and paste an example from [`data/patterns.json`](data/patterns.json), for example: `ମୁଁ CBI ଅଫିସରୁ କହୁଛି। ଆପଣଙ୍କ ନାଁରେ ଡ୍ରଗ୍ସ କେସ ହୋଇଛି, ଆପଣଙ୍କୁ ଡିଜିଟାଲ ଆରେଷ୍ଟ କରାଯାଇଛି। ଭିଡିଓ କଲ କାଟିବେ ନାହିଁ, ପରିବାରକୁ କହିବେ ନାହିଁ।`
2. Read the verdict: the scam name, why it is suspicious, the red flags and the highlighted phrases.
3. Open the Call tab at https://phrouros.0xprabal.com/check?mode=call, press Record, speak or play a Hindi or English call, press Stop and check it. The transcript and the same verdict come back.
4. Open https://phrouros.0xprabal.com/paid, set the time you paid, fill the form and press the button. The timer runs, the four steps show, and the packet appears with the original and masked values side by side.
5. Open https://phrouros.0xprabal.com/decrypt to see where a family member unlocks a shared packet with the 6-word passphrase.

## Tools and where they are used

<table>
<tr><th width="170">Tool</th><th>How Phrouros uses it</th><th>Where</th></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/prune-dark.png"><img src="docs/images/tools/prune-light.png" alt="Prune" height="30"></picture></td><td>Gateway for every server-side model call, PII shield on the packet, signed Ed25519 receipts on every answer.</td><td><a href="src/adapters/prune.ts"><code>prune.ts</code></a><br><a href="src/adapters/receiptVerify.ts"><code>receiptVerify.ts</code></a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/gnani-dark.png"><img src="docs/images/tools/gnani-light.png" alt="Gnani" height="34"></picture></td><td>Speech-to-Text (<code>prisma-v3.0</code>) for a call recording of up to 30 seconds.</td><td><a href="src/adapters/gnani/index.ts"><code>gnani/index.ts</code></a><br><a href="src/app/api/check-call/route.ts"><code>api/check-call</code></a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/graphify-dark.png"><img src="docs/images/tools/graphify-light.png" alt="Graphify" height="32"></picture></td><td>Knowledge graph of the codebase, used to check the layering and find duplicated helpers.</td><td><a href="docs/graph"><code>docs/graph</code></a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/argosx-dark.png"><img src="docs/images/tools/argosx-light.png" alt="ArgosX" height="30"></picture></td><td>Independent public-surface scan of the live site. It scored 100/100.</td><td><a href="https://getargosx.com/r/vvojgmjo">Full report</a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/gemini-dark.png"><img src="docs/images/tools/gemini-light.png" alt="Gemini" height="30"></picture></td><td>The model behind Prune's classification: <code>gemini/gemini-3.5-flash-lite</code>.</td><td><a href="src/adapters/prune.ts"><code>prune.ts</code></a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/nextjs-dark.png"><img src="docs/images/tools/nextjs-light.png" alt="Next.js" height="21"></picture><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/vercel-dark.png"><img src="docs/images/tools/vercel-light.png" alt="Vercel" height="26"></picture></td><td>The app (App Router, React, TypeScript) and its three API routes, hosted on Vercel in Mumbai.</td><td><a href="src/app"><code>src/app</code></a><br><a href="vercel.json"><code>vercel.json</code></a></td></tr>
<tr><td align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tools/bun-dark.png"><img src="docs/images/tools/bun-light.png" alt="Bun" height="30"></picture></td><td>Package manager, script runner for the evals, and the test and lint toolchain (Vitest, Biome).</td><td><a href="package.json"><code>package.json</code></a><br><a href="scripts"><code>scripts</code></a></td></tr>
</table>

## The problem

Financial cyber fraud moves faster than most people can react. Official reporting through the national cybercrime helpline `1930` and the National Cyber Crime Reporting Portal ([cybercrime.gov.in](https://cybercrime.gov.in)) works best when victims report immediately, so the Citizen Financial Cyber Fraud Reporting and Management System (CFCFRMS) can alert banks and hold funds before they leave the system:

- More than Rs 5,489 crore has been saved across more than 17.82 lakh complaints through CFCFRMS, according to the Ministry of Home Affairs via PIB ([PRID 2146786](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2146786)).
- A later Rajya Sabha reply reported by Outlook Money put the figure at more than Rs 11,158 crore saved across more than 32.8 lakh complaints ([Outlook Money](https://www.outlookmoney.com/retirement/cyber-fraud-rs-11158-crore-saved-across-328-million-complaints-how-to-report-financial-fraud-on-cybercrime-portal)).
- In Odisha, the `1930` helpline operates 24x7 so victims can report financial fraud right away ([OdishaBytes](https://odishabytes.com/odishas-cyber-crime-helpline-made-operational-24x7-victims-urged-to-report-instantly/amp)).
- Both MHA ([PRID 2082761](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2082761)) and the RBI ([BE(A)WARE booklet](https://www.rbi.org.in/commonman/Upload/english/Content/PDFs/English%20BEAWARE.pdf)) warn that no legitimate agency conducts "digital arrest" over video calls or asks for an OTP, PIN, or money to verify an account.

Older adults often receive these messages in English or mixed scripts under time pressure. Phrouros gives them a plain Odia explanation of what the message is trying to do, never declares any message "safe", and turns panic into a structured `1930` and NCRP checklist.

![An elder and a child sitting on a village porch with a brass bowl of water between them and the red package cloth beside them](docs/images/problem.webp)

## What it does

1. **Check (`/check`).** Paste a suspicious SMS or WhatsApp message. Pure TypeScript rules in `src/domain/` check for 8 known scam patterns (`digital_arrest`, `kyc_bank_block`, `courier_parcel`, `investment_trading`, `job_task`, `lottery_prize`, `sextortion_threat`, `relative_in_trouble`) and "never-safe" triggers (OTP, PIN, screen sharing, or paying to verify). Never-safe rules always win over any model output. When local rules do not name a pattern and `PRUNE_API_KEY` is configured, Phrouros asks the model through Prune for classification and a plain explanation.
2. **Check a call (`/check?mode=call`).** Record or pick a call recording, see the transcript and get the same verdict ([Gnani](#gnani)).
3. **I already paid (`/paid`).** Starts a live golden-hour timer since the payment, shows the 4 ordered rescue steps from `data/scripts.json` (call `1930`, block card or account with the bank, file at `cybercrime.gov.in`, keep evidence), and validates payment references (UPI/IMPS 12-digit RRN, NEFT 16 chars, RTGS 22 chars) and Indian bank and payment app names.
4. **Complaint packet (`/paid`).** Builds a copyable and downloadable NCRP complaint packet (`category`, `subCategory`, summary, transaction details, evidence checklist, SHA-256 fingerprint, and Prune receipt footer) with raw and masked fields shown side by side.
5. **Encrypted family share (`/decrypt`).** Lets a victim lock the complaint packet in their browser with a 6-word passphrase (AES-256-GCM with PBKDF2-SHA256) and send the link or `.phrouros.json` file to a family member to unlock on their own device.

## How it works

1. A message or a call transcript comes in. A call is converted to 16 kHz mono WAV in the browser and sent to Gnani first.
2. The rules in `src/domain/` match patterns and never-safe triggers. Long numbers, UPI IDs and emails are masked.
3. If no rule names a pattern and a Prune key is set, the masked text goes to the model through Prune, with PII tokenized again on the way in.
4. The verdict page shows the scam name, why it is suspicious, the red flags and the highlighted phrases. If the person already paid, `/paid` takes over with the timer, the steps and the packet.

![Four panels joined by arrows: an elder reads a letter on the porch, a spyglass and a flagged envelope, a child holding a bowl of water, and a tied red package cloth](docs/images/how-it-works.webp)

The layers follow one rule: `src/domain` holds the rules and has no import from the outer layers, `src/application` holds the use cases, `src/adapters` holds Prune and Gnani, and `src/app` and `src/ui` hold the pages. All three API routes (check, packet, rescue) go through a use case. The Graphify check of that claim is in [How I used Graphify](#graphify).

## Screenshots of the live site

<p align="center"><img src="docs/images/site-home.webp" alt="The Phrouros home page in Odia: a watch-post tower with a lantern over a village gate, an elder and a child on the porch, a red button to check a message or call, and a link for people who already paid" width="900"></p>

The home page in Odia, 12 Dec 2026. Odia is the default language and the top-right button switches to English.

<p align="center"><img src="docs/images/site-check-call.webp" alt="The Phrouros verdict for a Hindi call recording: the digital arrest warning in Odia, the Hindi transcript with CBI, parcel, digital arrest, video call, tell no one and transfer money highlighted, and five red flags" width="900"></p>

A 29 second Hindi call checked on the call tab. Gnani transcribes it, and the same rules that read a message read the transcript. The verdict stays in Odia.

<p align="center"><img src="docs/images/site-paid-timer.webp" alt="The Phrouros I already paid page: a red timer card showing 25 minutes since the payment with a one hour bar, next to the form for amount, method, UTR, bank, scammer contact and message" width="900"></p>

The `/paid` page 25 minutes after a payment, with the timer and the form. The numbers in this screenshot are made up for the demo.

<p align="center"><img src="docs/images/site-paid-masked.webp" alt="The panel showing what stays on the phone next to what is sent: the transaction reference and the scammer number replaced by REDACTED_NUMBER and the UPI ID replaced by UPI_ID, with the bank name and message text unchanged" width="900"></p>

Raw values on the left, what leaves the device on the right. References, phone numbers and UPI IDs are replaced before anything is sent.

<p align="center"><img src="docs/images/site-paid-packet.webp" alt="The complaint packet card: the Financial Fraud category, a summary with masked values, the SHA-256 fingerprint, copy and download buttons and a Prune receipt with a successful signature check" width="900"></p>

The complaint packet for the same payment, with its SHA-256 fingerprint and a Prune receipt whose signature was checked.

<p align="center"><img src="docs/images/site-decrypt.webp" alt="The Phrouros family share page: a field for the 6-word passphrase, a file picker for a .phrouros.json file and three small scenes showing the steps" width="900"></p>

The page a family member opens. The passphrase and the packet never reach the server.

## Prune

All server-side model and PII-shielding calls go through Prune (`https://api.withprune.com/v1/chat/completions`, model `gemini/gemini-3.5-flash-lite`) in [`src/adapters/prune.ts`](src/adapters/prune.ts):

- **PII shield before the model.** On `/api/check`, `maskDeviceSensitive` masks 10 to 18 digit numbers, UPI IDs (`[UPI_ID]`), and email addresses (`[EMAIL]`) before calling Prune, and sends `X-Prune-Pii: tokenize` so Prune's vault guard also masks phone numbers and any remaining PII before the model sees the text. On `/paid`, the browser masks sensitive numbers, UPI IDs, and emails first, then `/api/packet` passes them through Prune's `pii-shield` template (`X-Prune-Cache: off`, `X-Prune-Pii: tokenize`) and shows original, device-masked, and Prune-masked values side by side.
- **Signed receipts and verify link.** Every Prune response carries `prune_metadata` with `receipt_request_id` and an Ed25519 `receipt_signature`. `verifyPruneReceipt` ([`src/adapters/receiptVerify.ts`](src/adapters/receiptVerify.ts)) verifies the signature with Web Crypto against Prune's pinned public key (`PRUNE_PUBLIC_KEY_PEM`). The packet footer prints the receipt ID, verification status, and the verify link `https://www.withprune.com/verify`.

## Gnani

`POST /api/check-call` accepts up to 30 seconds (max 10 MB) of a suspicious phone call recording (`wav`, `mp3`, `ogg`, `flac`, `aac`, `m4a`, the formats Gnani accepts), transcribes it with Gnani's `prisma-v3.0` Speech-to-Text API (`https://api.vachana.ai/stt/v3`), masks phone and account numbers, UPI IDs, and emails, and runs the same `checkMessage` scam check on the transcript. The browser converts every mic recording, and any picked `webm`, `opus` or other file it can decode, to 16 kHz mono 16-bit WAV (about 960 KB for 30 s) before upload, so Chrome and Firefox recordings work too.

- **Languages supported.** Automatic detection (`indic-auto`) plus Hindi (`hi-IN`), Indian English (`en-IN`), Bengali (`bn-IN`), Gujarati (`gu-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), Marathi (`mr-IN`), Punjabi (`pa-IN`), Tamil (`ta-IN`), and Telugu (`te-IN`).
- **Odia limitation.** Gnani Speech-to-Text does not support Odia (`or-IN`) or Urdu yet. Callers speaking Hindi, English, or any of the 10 supported languages still receive the Phrouros scam verdict in Odia and English.
- **Privacy.** Audio is kept in memory only, never written to disk or stored by Phrouros, and is sent to Gnani solely for transcription. When `GNANI_API_KEY` is unset, `/api/check-call` returns `503` while all other routes continue working offline.

## Graphify

I mapped the codebase into a knowledge graph with Graphify (561 nodes, 1359 edges, 16 communities), then used it to check the layering and spot hubs. The files are in [docs/graph](docs/graph), with the full write-up in [FINDINGS.md](docs/graph/FINDINGS.md).

- Layering holds. `src/domain` has no import edges to the application, adapters, ui or app layers, and the graph found no import cycles. All three API routes (check, packet, rescue) go through a use case.
- It also found small duplication (`round4()` in `src/domain/eval.ts` and `src/application/imc25.ts`, and a `maskOne` field-masking closure in `src/application/buildPacket.ts` and `src/ui/PaidWorkspace.tsx`), and the most connected code node is `getUiText()` in `src/ui/extraCopy.ts`. The graph surfaced those duplicate helpers and I merged both into `src/domain`.

The graph only reflects static imports. Its community clusters are loose (cohesion 0.05 to 0.25), so I would not treat them as module boundaries.

![Graphify knowledge graph of Phrouros](docs/graph/graph.svg)

## ArgosX

An independent public-surface scan of https://phrouros.0xprabal.com scored 100/100, Green: nothing an anonymous visitor could see or exploit, Security 100, Accessibility 100, Performance 100. I fixed every earlier finding (a localhost preview image, missing robots.txt, sitemap and canonical tags). [Full report](https://getargosx.com/r/vvojgmjo).

## Security and privacy

- **No stored audio.** A call recording is converted to WAV in the browser, sent to Gnani for transcription, and kept in memory only; Phrouros writes no audio to disk.
- **No message storage.** Phrouros has no database, no analytics, and no tracking cookies. Message text and packet details are never stored on the server.
- **Masking before the model.** Long digit sequences (accounts, UTRs, Aadhaar-like numbers), UPI IDs, and email addresses are masked before leaving the device or before reaching the model, and Prune tokenizes phones and any remaining PII.
- **Client-side family share.** [`src/domain/familyShare.ts`](src/domain/familyShare.ts) derives an AES-256-GCM key from a 6-word passphrase using `PBKDF2-SHA256` at `600,000` iterations in the browser. Neither the passphrase nor the plaintext packet touches the server.
- **Strict CSP and headers.** [`src/proxy.ts`](src/proxy.ts) generates a fresh per-request nonce for `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`). `next.config.ts` sets `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: DENY`.
- **Rate limiting and body caps.** `/api/check` (30 req/min), `/api/packet` (30 req/min), and `/api/rescue` (60 req/min) enforce sliding-window rate limits with `429` and `Retry-After`, and reject payloads over 64 KB with `413`.

## Eval results

Phrouros is evaluated on two separate benchmarks, labelled honestly below.

### 1. Author-written advisory sets (`bun run eval`)

`data/eval.json` (83 items) and `data/eval.holdout.json` (32 items) are **author-written from official advisories** (MHA, I4C, RBI, Odisha Police) and are not a third-party benchmark.

| Run | Dataset | Precision | Recall | Pattern accuracy | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Offline rules (`bun run eval`) | `eval.json` (83 items) | 100.00% | 98.21% | 91.07% | TP=55, FP=0, FN=1, TN=27 |
| Offline rules (`bun run eval`) | `eval.holdout.json` (32 items) | 100.00% | 83.33% | 50.00% | TP=20, FP=0, FN=4, TN=8 |

### 2. IMC 2025 external dataset, India test split (`bun run eval:imc25`)

The 9,213 India-linked rows from [Smishing-Dataset-IMC25](https://github.com/reportsmishing/Smishing-Dataset-IMC25) were split once with a fixed seed (`20250401`) into dev (4,606 rows) and test (4,607 rows) halves in `data/external/imc25/split.json`. Rules were tuned only on dev; all numbers below are on the **test** split only (see [`IMC25_REPORT.md`](IMC25_REPORT.md) for full details and caveats).

| Run | Split / Sample | Recall (flagged suspicious) | Mapped scam-type match | Notes |
| --- | --- | ---: | ---: | --- |
| Offline rules (`bun run eval:imc25`) | IMC25 test (4,607 rows) | 76.43% (3,521 / 4,607) | 66.93% (2,366 / 3,535) | Before dev tuning: 51.12% recall, 46.34% type match |
| Full pipeline with Prune (capped at 300 calls) | IMC25 test sample (300 rows, seed `20250401`) | 78.67% (236 / 300) | 64.29% (144 / 224) | 157 Prune calls made (24 succeeded, 133 degraded gracefully to local rules) |

## Limits

- Phrouros never says a message is safe. A message with no flags gets "No known scam pattern found", which is not a clearance.
- Gnani does not support Odia speech, so a call in Odia cannot be transcribed yet. Hindi, English and the other listed languages work.
- The hold-out set shows the rules are weaker on patterns they were not written against: 50.00% pattern accuracy there against 91.07% on the main set.
- On the IMC25 sample, 133 of 157 Prune calls degraded to local rules, so that row measures the fallback more than the model.
- The complaint packet is a draft you copy into [cybercrime.gov.in](https://cybercrime.gov.in). Phrouros does not file anything.

## Project layout

| Folder | What it holds |
| --- | --- |
| [`src/domain`](src/domain) | Rules, patterns, masking, rescue steps, packet hash and the family share crypto |
| [`src/application`](src/application) | Use cases: check a message, check a call, start a rescue, build a packet, run the IMC25 eval |
| [`src/adapters`](src/adapters) | Prune (with receipt verification) and Gnani |
| [`src/app`](src/app) | Pages and the API routes `check`, `check-call`, `packet` and `rescue` |
| [`src/ui`](src/ui) | Components for the pages |
| [`data`](data) | Patterns, rescue scripts, bank names, NCRP categories, the two eval sets and the IMC25 split |
| [`scripts`](scripts) | `eval.ts` and `eval-imc25.ts` |
| [`docs/graph`](docs/graph) | The Graphify output and findings |

## Run locally

Requirements: Bun (`1.3.14` or compatible).

1. Install dependencies:
   ```bash
   bun install
   ```
2. Copy `.env.example` to `.env` and optionally set `PRUNE_API_KEY` for live model classification and PII-shielding (without it, offline rules and local masking run with zero network calls), and `GNANI_API_KEY` for call checks:
   ```bash
   cp .env.example .env
   ```
3. Run the development server:
   ```bash
   bun run dev
   ```
4. Build for production:
   ```bash
   bunx next build
   ```

## Tests

```bash
bun run check   # Biome and ESLint, TypeScript, then Vitest
bun run eval
bun run eval:imc25
```

The latest run of `bun x vitest run`: 147 tests passing across 30 files. `bun run eval` prints the numbers in the first eval table and fails if the hold-out result drops below `eval-baseline.json`.

## Trademarks

Prune, Gnani, Graphify, ArgosX, Gemini, Next.js, Vercel and Bun are trademarks of their owners and are used here only to say what Phrouros is built with. Phrouros is not affiliated with the Ministry of Home Affairs, the RBI, the Odisha Police or any of the services above.

## License

MIT. See [LICENSE](LICENSE).
