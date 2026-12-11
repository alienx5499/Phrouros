import type { RedFlagId, RedFlagMatch } from "./types";

const NOT_LETTER = "(?![\\p{L}\\p{M}])";
const CONJUNCTION = `(?:but|lekin|kintu|ମାତ୍ର|କିନ୍ତୁ)${NOT_LETTER}`;
const WORD = `(?!${CONJUNCTION})[^\\s,;:.!?।]+`;

const NEGATION_BEFORE = new RegExp(
  `\\b(never|not|don'?t|dont|mat|kabhi|nahin?)(\\s+${WORD}){0,3}\\s*$`,
  "iu",
);
const NEGATION_AFTER = new RegExp(
  `^[^\\s,;:.!?।]*(\\s+${WORD}){0,3}?\\s+(ନାହିଁ|ନାହି|nahin?|mat)${NOT_LETTER}`,
  "iu",
);

const WINDOW = 32;

export function isNegated(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - WINDOW), start);
  const after = text.slice(end, end + WINDOW);
  return NEGATION_BEFORE.test(before) || NEGATION_AFTER.test(after);
}

const NEVER_SAFE_PATTERNS: ReadonlyArray<{
  id: RedFlagId;
  negatable: boolean;
  regexes: readonly RegExp[];
}> = [
  {
    id: "asks_otp_pin_password",
    negatable: true,
    regexes: [
      /\b(?:share|send|give|tell|enter|provide|verify|confirm|kahantu|batayein|batao|diantu|dijiye|kuhantu)\b[^.!?\n।]{0,36}(?:\b(?:otp|pin|cvv|password|passcode|mpin|6[\s-]*digit\s+code|verification\s+code)\b|ओटीपी|पिन|पासवर्ड)/giu,
      /\b(?:otp|pin|cvv|password|mpin|6[\s-]*digit\s+code|verification\s+code)\b[^.!?\n।]{0,36}\b(?:share|send|give|tell|enter|kahantu|batao|diantu|kuhantu|debe|dijiye)\b/giu,
      /(?:OTP|PIN|ପାସୱାର୍ଡ|ଓଟିପି)[^.!?\n।]{0,36}(?:ଦିଅନ୍ତୁ|କୁହନ୍ତୁ|ପଠାନ୍ତୁ|ଲେଖନ୍ତୁ|କହନ୍ତୁ)/giu,
      /(?:ओटीपी|पिन|पासवर्ड|OTP|PIN)[^.!?\n।]{0,36}(?:बताओ|बताइए|बताएं|दीजिए|दो|भेजो|भेजें|शेयर|डालें|डालो)/giu,
    ],
  },
  {
    id: "asks_remote_access_app",
    negatable: true,
    regexes: [
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*shar(?:e|ing)|remote\s*access)\b/giu,
      /(?:ଏନିଡେସ୍କ|ସ୍କ୍ରିନ\s*ସେୟାର|ରିମୋଟ\s*ଆକ୍ସେସ)/giu,
    ],
  },
  {
    id: "asks_money_to_verify",
    negatable: false,
    regexes: [
      /\b(?:verification\s+account|safe\s+account|supervision\s+account|security\s+deposit|refundable\s+deposit|processing\s+fee|clearance\s+fee)\b/giu,
      /\b(?:transfer|send|pay|deposit)\b[^.!?\n।]{0,60}\b(?:to\s+(?:verify|clear\s+your\s+name|close\s+the\s+case|settle|claim|unlock|keep\s+(?:your\s+)?(?:bank\s+|savings\s+|credit\s+card\s+)?(?:kyc|account|card|sim)\s+active|activate|reactivate|unblock|update\s+(?:your\s+)?(?:kyc|account))|will\s+be\s+(?:returned|refunded))\b/giu,
      /(?:ଯାଞ୍ଚ\s*ପାଇଁ|ନିର୍ଦ୍ଦୋଷ\s*ପ୍ରମାଣ\s*ପାଇଁ|ସୁପରଭିଜନ\s*ଖାତା|ସୁରକ୍ଷା\s*ଖାତା|ଫେରସ୍ତ\s*ହେବ|ଫେରସ୍ତ\s*ମିଳିବ)/giu,
    ],
  },
];

const GLOBAL_RE_CACHE = new WeakMap<RegExp, RegExp>();

function toGlobalRegex(re: RegExp): RegExp {
  if (re.global) return re;
  let cached = GLOBAL_RE_CACHE.get(re);
  if (!cached) {
    cached = new RegExp(re.source, `${re.flags}g`);
    GLOBAL_RE_CACHE.set(re, cached);
  }
  return cached;
}

export function findFirstSpan(
  text: string,
  regexes: readonly RegExp[],
  negatable: boolean,
): [number, number] | null {
  let best: [number, number] | null = null;
  for (const re of regexes) {
    const globalRe = toGlobalRegex(re);
    globalRe.lastIndex = 0;
    let match = globalRe.exec(text);
    while (match !== null) {
      const span: [number, number] = [
        match.index,
        match.index + match[0].length,
      ];
      if (!negatable || !isNegated(text, span[0], span[1])) {
        if (best === null || span[0] < best[0]) best = span;
        break;
      }
      if (match[0].length === 0) globalRe.lastIndex++;
      match = globalRe.exec(text);
    }
  }
  return best;
}

/**
 * Never-safe rules always trigger a suspicious verdict and override any model output.
 */
export function checkNeverSafe(text: string): RedFlagMatch[] {
  const matches: RedFlagMatch[] = [];
  for (const rule of NEVER_SAFE_PATTERNS) {
    const span = findFirstSpan(text, rule.regexes, rule.negatable);
    if (span !== null) {
      matches.push({
        id: rule.id,
        span,
        text: text.slice(span[0], span[1]),
      });
    }
  }
  return matches.sort((a, b) => a.span[0] - b.span[0]);
}
