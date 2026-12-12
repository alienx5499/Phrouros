import type { Language } from "@/domain/types";
import { FaqSection } from "./FaqSection";
import { HelplineBand } from "./HelplineBand";
import { HowItWorks } from "./HowItWorks";
import { ScamTypes } from "./ScamTypes";
import { TrustSection } from "./TrustSection";

export function HomeSections({ lang }: { lang: Language }) {
  return (
    <>
      <HowItWorks lang={lang} />
      <ScamTypes lang={lang} />
      <TrustSection lang={lang} />
      <HelplineBand lang={lang} />
      <FaqSection lang={lang} />
    </>
  );
}
