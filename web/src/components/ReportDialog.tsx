import { useId, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../api/http";
import { MAX_DETAILS, REASONS, sendReport, type Reason } from "../api/reports";
import { gameData } from "../engine/data";
import type { Synergy } from "../engine/types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";
import { Portrait, Sprite } from "./Sprite";

interface ReportDialogProps {
  synergy: Synergy;
  open: boolean;
  onClose: () => void;
}

/** Tell the site's owner a synergy on the list looks wrong. Changes nothing on the site by itself. */
export function ReportDialog({ synergy, open, onClose }: ReportDialogProps) {
  return (
    <Dialog open={open} title="This looks wrong" onClose={onClose}>
      <ReportForm synergy={synergy} onClose={onClose} />
    </Dialog>
  );
}

type Phase = { status: "editing" } | { status: "sending" } | { status: "done" } | { status: "error"; message: string };

function ReportForm({ synergy, onClose }: Omit<ReportDialogProps, "open">) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState<Phase>({ status: "editing" });
  const firstReason = useRef<HTMLInputElement>(null);
  const detailsBox = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const needsDetails = reason === "other" && details.trim().length === 0;
  const sending = phase.status === "sending";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setTried(true);
    if (reason === null) return firstReason.current?.focus();
    if (needsDetails) return detailsBox.current?.focus();
    setPhase({ status: "sending" });
    try {
      await sendReport({
        synergyId: synergy.id,
        reason,
        details: details.trim(),
        sourceUrl: sourceUrl.trim() || null,
        website: honeypot,
      });
      setPhase({ status: "done" });
    } catch (cause) {
      setPhase({ status: "error", message: errorMessage(cause, "It couldn't be sent. Try again in a moment.") });
    }
  };

  if (phase.status === "done") {
    return (
      <div className="synergy-form">
        <p className="synergy-form__thanks" role="status">
          <Icon name="check" />
          Sent. Thank you!
        </p>
        <p className="field__hint">
          The site&rsquo;s owner reads every report, and corrects the list when it&rsquo;s wrong.
        </p>
        <div className="dialog__actions">
          {/* The button just pressed is gone: keep the keyboard's place in the dialog. */}
          <button type="button" className="button" data-variant="primary" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="synergy-form" onSubmit={submit} noValidate>
      <ul className="synergy-form__pieces" role="list" aria-label="The synergy">
        {synergy.itemIds.map((itemId) => (
          <li key={`i${itemId}`} className="synergy-form__piece">
            <Sprite kind="item" id={itemId} />
            {gameData.itemById.get(itemId)!.name}
          </li>
        ))}
        {synergy.trinketIds.map((trinketId) => (
          <li key={`t${trinketId}`} className="synergy-form__piece">
            <Sprite kind="trinket" id={trinketId} />
            {gameData.trinketById.get(trinketId)!.name}
          </li>
        ))}
        {synergy.characterSlugs.map((slug) => (
          <li key={slug} className="synergy-form__piece">
            <Portrait slug={slug} size="sm" />
            {gameData.characterBySlug.get(slug)!.name}
          </li>
        ))}
      </ul>

      <fieldset className="field" aria-describedby={tried && reason === null ? `${id}-reason` : undefined}>
        <legend className="field__label">What looks wrong?</legend>
        <div className="report-form__reasons">
          {REASONS.map((choice, index) => (
            <label key={choice.id} className="report-form__reason">
              <input
                ref={index === 0 ? firstReason : undefined}
                className="report-form__radio"
                type="radio"
                name={`${id}-reason`}
                value={choice.id}
                checked={reason === choice.id}
                onChange={() => setReason(choice.id)}
              />
              <span>{choice.label}</span>
            </label>
          ))}
        </div>
        {tried && reason === null && (
          <span id={`${id}-reason`} className="field__error">
            Pick the closest one.
          </span>
        )}
      </fieldset>

      <div className="field">
        <label className="field__label" htmlFor={`${id}-details`}>
          What should it say? {reason !== "other" && <span className="field__optional">(optional)</span>}
        </label>
        <textarea
          ref={detailsBox}
          id={`${id}-details`}
          className="input"
          data-multiline
          value={details}
          maxLength={MAX_DETAILS}
          aria-invalid={tried && needsDetails}
          aria-describedby={`${id}-details-hint`}
          onChange={(event) => setDetails(event.target.value)}
        />
        {tried && needsDetails ? (
          <span id={`${id}-details-hint`} className="field__error">
            Say what looks wrong, in a sentence or two.
          </span>
        ) : (
          <span id={`${id}-details-hint`} className="field__hint">
            Only the site&rsquo;s owner reads this. No name or account is attached.
          </span>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor={`${id}-link`}>
          Where did you see it? <span className="field__optional">(optional link)</span>
        </label>
        <input
          id={`${id}-link`}
          className="input"
          type="url"
          inputMode="url"
          placeholder="https://bindingofisaacrebirth.wiki.gg/…"
          value={sourceUrl}
          maxLength={300}
          onChange={(event) => setSourceUrl(event.target.value)}
        />
      </div>

      {/* For bots that fill in every box. People never see it, and screen readers skip it. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
        </label>
      </div>

      {phase.status === "error" && (
        <p className="field__error" role="alert">
          {phase.message}
        </p>
      )}

      <div className="dialog__actions">
        <button type="button" className="button" data-variant="quiet" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className="button"
          data-variant="primary"
          data-state={sending ? "loading" : undefined}
          aria-disabled={sending}
        >
          {sending ? "Sending…" : "Send report"}
        </button>
      </div>
    </form>
  );
}
