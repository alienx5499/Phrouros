import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

// Only what no other section answers: storage and sharing live in the
// privacy path, "I already paid" in the 1930 band just above.
const FAQ = [
  { q: "faq.safe.q", a: "home.rule" },
  { q: "faq.file.q", a: "packet.intro" },
  { q: "faq.odia.q", a: "faq.odia.a" },
] as const;

export function FaqSection({ lang }: { lang: Language }) {
  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <div className="frame faq__grid">
        <h2 id="faq-title" className="head rise">
          {getUiText("home.faqTitle", lang)}
        </h2>
        <div className="faq__list">
          {FAQ.map((item) => (
            <details key={item.q} name="faq" className="faq__item">
              <summary>{getUiText(item.q, lang)}</summary>
              <p>{getUiText(item.a, lang)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
