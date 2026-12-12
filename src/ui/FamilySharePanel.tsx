"use client";

import { useState } from "react";
import {
  encodeSharePayload,
  encryptShare,
  generatePassphrase,
} from "@/domain/familyShare";
import type { ComplaintPacket, Language } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { Sprite } from "./Sprite";

export function FamilySharePanel({
  packet,
  lang,
}: {
  packet: ComplaintPacket;
  lang: Language;
}) {
  const [passphrase, setPassphrase] = useState<string | null>(null);
  const [encoded, setEncoded] = useState<string | null>(null);
  const [envelopeJson, setEnvelopeJson] = useState<string | null>(null);
  const [statusKey, setStatusKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCreate = async () => {
    setBusy(true);
    setStatusKey(null);
    try {
      const words = generatePassphrase();
      const envelope = await encryptShare(JSON.stringify(packet), words);
      setPassphrase(words);
      setEncoded(encodeSharePayload(envelope));
      setEnvelopeJson(JSON.stringify(envelope, null, 2));
    } catch {
      setStatusKey("share.failed");
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatusKey("share.copied");
    } catch {
      setStatusKey("share.failed");
    }
  };

  const downloadFile = () => {
    if (!envelopeJson) return;
    const blob = new Blob([envelopeJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "phrouros-family-share.phrouros.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const shareUrl =
    encoded && typeof window !== "undefined"
      ? `${window.location.origin}/decrypt#share=${encoded}`
      : "";

  return (
    <section
      className="share"
      data-testid="family-share-panel"
      aria-labelledby="share-title"
    >
      <div className="frame share__grid">
        <div className="share__head">
          <h2 id="share-title" className="head">
            {getUiText("share.title", lang)}
          </h2>
          <p className="lead">{getUiText("share.hint", lang)}</p>
          {/* Loose papers until the share is made, then the cloth ties round
              them and the seal goes on. */}
          <Sprite
            name="packet"
            width={220}
            frame={passphrase ? 5 : 0}
            className={`share__packet${passphrase ? " sprite--tie" : ""}`}
          />
        </div>

        {!passphrase ? (
          <div className="share__action">
            <button
              type="button"
              className="btn btn--ink btn--big"
              onClick={handleCreate}
              disabled={busy}
            >
              {getUiText("share.generate", lang)}
            </button>
          </div>
        ) : (
          <div className="share__result">
            <div className="field">
              <span className="label">
                {getUiText("share.wordsLabel", lang)}
              </span>
              <p className="share__words" data-testid="share-passphrase">
                {passphrase}
              </p>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => copyText(shareUrl)}
              >
                {getUiText("share.copyLink", lang)}
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={downloadFile}
              >
                {getUiText("share.downloadFile", lang)}
              </button>
            </div>

            {statusKey && <p role="status">{getUiText(statusKey, lang)}</p>}
          </div>
        )}
        {!passphrase && statusKey && (
          <p role="status">{getUiText(statusKey, lang)}</p>
        )}
      </div>
    </section>
  );
}
