import { SpinnerIcon } from "./Icons";

/** The result area while a request is out: a loader and one calm sentence. */
export function PendingNote({ text }: { text: string }) {
  return (
    <div className="pending" role="status">
      <SpinnerIcon />
      <span>{text}</span>
    </div>
  );
}
