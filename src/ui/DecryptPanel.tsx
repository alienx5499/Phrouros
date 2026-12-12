"use client";

import Image from "next/image";
import {
  type ChangeEvent,
  type FormEvent,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  decodeSharePayload,
  decryptShare,
  type EncryptedShareEnvelope,
} from "@/domain/familyShare";
import type { ComplaintPacket } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";
import { PacketCard } from "./PacketCard";

function readHashEnvelope(hash: string): {
  envelope: EncryptedShareEnvelope | null;
  errorKey: string | null;
} {
  if (!hash.startsWith("#share=")) {
    return { envelope: null, errorKey: null };
  }
  try {
    return {
      envelope: decodeSharePayload(hash.slice("#share=".length)),
      errorKey: null,
    };
  } catch {
    return { envelope: null, errorKey: "decrypt.error" };
  }
}

const noSubscribe = () => () => {};

export function DecryptPanel() {
  const { lang } = useLanguage();
  // The share rides in the # part, which the server never sees: it renders
  // the empty form and the client reads the hash after hydration.
  const hash = useSyncExternalStore(
    noSubscribe,
    () => window.location.hash,
    () => "",
  );
  const fromHash = useMemo(() => readHashEnvelope(hash), [hash]);
  const [words, setWords] = useState("");
  const [picked, setPicked] = useState<EncryptedShareEnvelope | null>(null);
  const envelope = picked ?? fromHash.envelope;
  const [packet, setPacket] = useState<ComplaintPacket | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [acted, setActed] = useState(false);
  const errorKey = actionError ?? (acted ? null : fromHash.errorKey);
  const setErrorKey = (key: string | null) => {
    setActed(true);
    setActionError(key);
  };
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setErrorKey(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedShareEnvelope;
      setPicked(parsed);
    } catch {
      setErrorKey("decrypt.error");
    }
  };

  const handleDecrypt = async (e: FormEvent) => {
    e.preventDefault();
    if (!envelope) {
      setErrorKey("decrypt.error");
      return;
    }
    setBusy(true);
    setErrorKey(null);
    try {
      const json = await decryptShare(envelope, words);
      setPacket(JSON.parse(json) as ComplaintPacket);
    } catch {
      setErrorKey("decrypt.error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="decrypt" aria-labelledby="decrypt-title">
        <div className="frame decrypt__grid">
          <div className="decrypt__copy">
            <h1 id="decrypt-title" className="display">
              {getUiText("decrypt.title", lang)}
            </h1>
            <p className="lead">{getUiText("decrypt.intro", lang)}</p>

            <form onSubmit={handleDecrypt} className="decrypt__form">
              <div className="field">
                <label htmlFor="decrypt-words" className="label">
                  {getUiText("decrypt.wordsLabel", lang)}
                </label>
                <input
                  id="decrypt-words"
                  type="text"
                  className="input input--words"
                  value={words}
                  onChange={(ev) => setWords(ev.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              <div className="field">
                <span className="label" id="decrypt-file-label">
                  {getUiText("decrypt.fileLabel", lang)}
                </span>
                {/* The native button text follows the browser's language, so
                    the input is hidden and its label is the button. */}
                <div className="file-pick">
                  <input
                    id="decrypt-file"
                    type="file"
                    accept=".json"
                    onChange={handleFile}
                    className="file-pick__input"
                    aria-labelledby="decrypt-file-label decrypt-file-btn"
                  />
                  <label
                    htmlFor="decrypt-file"
                    id="decrypt-file-btn"
                    className="btn btn--secondary file-pick__btn"
                  >
                    {getUiText("decrypt.choose", lang)}
                  </label>
                  <span className="file-pick__name latn">
                    {fileName ?? getUiText("decrypt.noFile", lang)}
                  </span>
                </div>
              </div>

              {errorKey && (
                <div className="error-box" role="alert">
                  {getUiText(errorKey, lang)}
                </div>
              )}

              <div>
                <button
                  type="submit"
                  className="btn btn--primary btn--big"
                  disabled={busy}
                >
                  {getUiText("decrypt.submit", lang)}
                </button>
              </div>
            </form>
          </div>

          <ol className="trio">
            {[1, 2, 3].map((n) => (
              <li key={n} className={`trio__card trio__card--${n}`}>
                <Image
                  src={`/art/share-trio-${n}.webp`}
                  alt=""
                  width={1200}
                  height={1200}
                  sizes="(max-width: 900px) 30vw, 20vw"
                  className="trio__img"
                />
                <span className="trio__caption">
                  <span className="trio__num num" aria-hidden="true">
                    {n}
                  </span>
                  {getUiText(`share.trio.${n}`, lang)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {packet && <PacketCard packet={packet} lang={lang} opened />}
    </>
  );
}
