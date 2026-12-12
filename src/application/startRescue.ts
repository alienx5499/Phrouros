import ncrpData from "@data/ncrp.json";
import { selectCopy } from "@/domain/copy";
import { formatElapsed, goldenHour } from "@/domain/rescue";
import type { GoldenHourStage, Language } from "@/domain/types";
import type { Clock } from "./ports";

export interface RescueStep {
  order: number;
  text: string;
}

export interface StartRescueResult {
  elapsedMinutes: number | null;
  elapsedText: string;
  stage: GoldenHourStage;
  stageNote: string;
  helpline: string;
  portalUrl: string;
  steps: RescueStep[];
}

const STAGE_COPY_KEY: Record<GoldenHourStage, string> = {
  call_now: "stage.call_now",
  still_worth_reporting: "stage.still_worth_reporting",
  report_anyway: "stage.report_anyway",
};

const RESCUE_STEP_KEYS = [
  "rescue.call_1930",
  "rescue.block_with_bank",
  "rescue.file_ncrp",
  "rescue.keep_evidence",
] as const;

export function startRescue(
  paidAt: Date | null,
  lang: Language,
  clock: Clock,
): StartRescueResult {
  const { elapsedMinutes, stage } = goldenHour(paidAt, clock.now());
  return {
    elapsedMinutes,
    elapsedText: formatElapsed(elapsedMinutes, lang),
    stage,
    stageNote: selectCopy(STAGE_COPY_KEY[stage], lang).text,
    helpline: ncrpData.helpline,
    portalUrl: ncrpData.portal,
    steps: RESCUE_STEP_KEYS.map((key, index) => ({
      order: index + 1,
      text: selectCopy(key, lang).text,
    })),
  };
}
