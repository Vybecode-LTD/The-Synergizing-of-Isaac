import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  STATUSES,
  checkSubmission,
  getExport,
  getFold,
  getInbox,
  getSession,
  removeSubmission,
  review,
  signIn,
  signOut,
  startFold,
  pageAt,
  type AdminSession,
  type Fold,
  type FoldProblem,
  type FoldRun,
  type Inbox,
  type Review,
  type Status,
  type Submission,
  type Verdict,
  type WikiCheck,
} from "../api/admin";
import { ApiError, errorMessage } from "../api/http";
import { RatingBadge, Tag, ratingMeaning } from "../components/Badges";
import { Icon } from "../components/Icon";
import { RATINGS, type Rating } from "../engine/types";
import { MAX_DESCRIPTION } from "../hooks/useCustomSynergies";
import { usePage } from "../hooks/usePage";
import { AdminRecipe } from "./AdminRecipe";
import { AdminReports } from "./AdminReports";

const TAB_LABEL: Record<Status | "all", string> = {
  new: "New",
  approved: "Live",
  rejected: "Rejected",
  added: "In the curated list",
  all: "All",
};

const VERDICT_LABEL: Record<Verdict, string> = {
  on_wiki: "On the wiki",
  from_effects: "From each page's effects",
  repentance_plus_only: "Repentance+ only",
  none: "No interaction found",
};

const RUN_LABEL: Record<FoldRun["state"], string> = {
  queued: "Waiting to start",
  running: "Running",
  passed: "Passed",
  failed: "Failed",
  cancelled: "Cancelled",
  other: "Finished",
};

const TRIGGER_LABEL: Record<FoldRun["trigger"], string> = {
  schedule: "Monday’s run",
  manual: "started by hand",
  other: "started another way",
};

const FOLD_PROBLEM: Record<FoldProblem, string> = {
  token_refused:
    "GitHub refused the token. It may have expired: make a new one and set GITHUB_FOLD_TOKEN on Railway (docs/DEPLOY.md).",
  github_unreachable: "GitHub couldn't be reached just now. Try again in a moment.",
};

/** How often the fold card looks again while a run is going (dev plans/contracts/manual-fold.md). */
const FOLD_REFRESH_MS = 10_000;
/** After a start, how long to look for GitHub to list the new run before giving up. */
const FOLD_LISTING_MS = 3 * 60_000;

const signedOut = (cause: unknown) => cause instanceof ApiError && cause.status === 401;

/** The owner's synergy inbox (decision 0008). Loaded on its own, so visitors never download it. */
export default function AdminPage() {
  const page = usePage();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getSession()
      .then(setSession)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="admin">
      <header className="admin__intro">
        <h1 className="admin__title">{page.h1}</h1>
        <p className="admin__lede">{page.lede}</p>
      </header>
      {failed ? (
        <p className="notice" data-tone="quiet">
          The inbox didn&rsquo;t answer. Reload the page to try again.
        </p>
      ) : session === null ? (
        <p className="admin__loading" role="status">
          Checking whether you&rsquo;re signed in…
        </p>
      ) : !session.configured ? (
        <NotSetUp />
      ) : session.signedIn ? (
        <InboxView username={session.username ?? ""} onSignedOut={setSession} />
      ) : (
        <SignIn onSignedIn={setSession} />
      )}
    </div>
  );
}

function NotSetUp() {
  return (
    <section className="admin-card" aria-labelledby="setup-title">
      <h2 id="setup-title" className="admin-card__title">
        The inbox isn&rsquo;t set up on this site
      </h2>
      <ol className="admin-steps">
        <li>
          In <code className="admin__code">api/</code>, run <code className="admin__code">.venv\Scripts\python -m app.admin_password</code> and type a password of 15
          characters or more.
        </li>
        <li>
          On Railway, set <code className="admin__code">ADMIN_USERNAME</code> to a name you choose and <code className="admin__code">ADMIN_PASSWORD_HASH</code> to the
          line it printed (a hash, not the password).
        </li>
        <li>When the deploy finishes, reload this page and sign in.</li>
      </ol>
    </section>
  );
}

function SignIn({ onSignedIn }: { onSignedIn: (session: AdminSession) => void }) {
  const id = useId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await signIn(username, password));
    } catch (cause) {
      setPassword("");
      setError(errorMessage(cause, "Signing in didn't work. Try again in a moment."));
      setBusy(false);
    }
  };

  return (
    <form className="admin-card admin-signin" onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="admin-card__title">
        Sign in
      </h2>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-user`}>
          Username
        </label>
        <input
          id={`${id}-user`}
          className="input"
          autoComplete="username"
          value={username}
          required
          onChange={(event) => setUsername(event.target.value)}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-password`}>
          Password
        </label>
        <input
          id={`${id}-password`}
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          required
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className="button" data-variant="primary" data-state={busy ? "loading" : undefined} aria-disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}

function InboxView({ username, onSignedOut }: { username: string; onSignedOut: (session: AdminSession) => void }) {
  const [tab, setTab] = useState<Status | "all">("new");
  // The tab on screen now, for a refresh that runs after a change finishes: the tab may have changed since it
  // began (CodeRabbit, PR #12).
  const shown = useRef(tab);
  shown.current = tab;
  const [inbox, setInbox] = useState<Inbox | null>(null);
  // Which tab the rows on screen were loaded for: while another loads, the last one's stay up.
  const [loaded, setLoaded] = useState<Status | "all" | null>(null);
  // The Reports tab sits beside the status tabs but is a list of its own (AdminReports).
  const [onReports, setOnReports] = useState(false);
  const reportsShown = useRef(onReports);
  reportsShown.current = onReports;
  const [waitingReports, setWaitingReports] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const expired = useCallback(
    () => onSignedOut({ configured: true, signedIn: false, username: null }),
    [onSignedOut],
  );

  // Each load is numbered; only the newest may fill the inbox, so a slow answer for a tab left behind
  // never replaces the one on screen (CodeRabbit, PR #12).
  const latest = useRef(0);
  const load = useCallback(
    async (which: Status | "all") => {
      const ticket = ++latest.current;
      try {
        const fresh = await getInbox(which);
        if (ticket !== latest.current) return;
        setInbox(fresh);
        setLoaded(which);
        setError(null);
        // With the Reports tab open its own count is the newer one.
        if (!reportsShown.current) setWaitingReports(fresh.reports);
      } catch (cause) {
        if (ticket !== latest.current) return;
        if (signedOut(cause)) expired();
        else setError(errorMessage(cause));
      }
    },
    [expired],
  );

  useEffect(() => {
    void load(tab);
  }, [load, tab]);

  // From a report to its synergy's card: open the Live tab and, once its rows are here, go to that card.
  const [target, setTarget] = useState<number | null>(null);
  const showLive = useCallback((submissionId: number) => {
    setOnReports(false);
    setTab("approved");
    setTarget(submissionId);
  }, []);
  useEffect(() => {
    if (target === null || loaded !== "approved") return;
    document.getElementById(`submission-${target}`)?.focus();
    setTarget(null);
  }, [target, loaded]);

  // One change at a time: while one is on its way, every card's controls wait, so two changes to the same
  // submission can never race and leave the slower one standing (CodeRabbit, PR #12).
  const [busy, setBusy] = useState(false);
  // Counts the inbox's changes, so the fold card looks again after each one (Codex, PR #21).
  const [changes, setChanges] = useState(0);
  const act = async (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      setChanges((n) => n + 1);
      await load(shown.current);
    } catch (cause) {
      if (signedOut(cause)) expired();
      else setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    try {
      onSignedOut(await signOut());
    } catch (cause) {
      if (signedOut(cause)) expired();
      // Showing the sign-in form here would hide a session that is still valid (CodeRabbit, PR #12).
      // A failed answer doesn't say whether the server ended the session, so say only what is known.
      else setError("Couldn't confirm the sign-out. Your session may still be active. Try again.");
    }
  };

  return (
    <div className="admin__inbox">
      <div className="admin__bar">
        <p className="admin__who">
          Signed in as <strong>{username}</strong>
        </p>
        <button type="button" className="button" data-variant="quiet" data-size="sm" onClick={leave}>
          Sign out
        </button>
      </div>

      <FoldPanel onSignedOut={expired} changes={changes} />

      <nav className="admin-tabs" aria-label="Inbox">
        {[...STATUSES, "all" as const].map((which) => (
          <button
            key={which}
            type="button"
            className="admin-tabs__tab"
            aria-pressed={!onReports && tab === which}
            onClick={() => {
              setOnReports(false);
              setTab(which);
            }}
          >
            {TAB_LABEL[which]}
            {which !== "all" && inbox && <span className="admin-tabs__count">{inbox.counts[which]}</span>}
          </button>
        ))}
        <button
          type="button"
          className="admin-tabs__tab"
          aria-pressed={onReports}
          onClick={() => setOnReports(true)}
        >
          Reports
          {waitingReports !== null && <span className="admin-tabs__count">{waitingReports}</span>}
        </button>
      </nav>

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {!onReports && inbox && inbox.counts.approved > 0 && <ExportPanel count={inbox.counts.approved} />}

      {onReports ? (
        <AdminReports onSignedOut={expired} onCount={setWaitingReports} onShowLive={showLive} />
      ) : inbox === null ? (
        <p className="admin__loading" role="status">
          Loading…
        </p>
      ) : inbox.submissions.length === 0 ? (
        <p className="notice" data-tone="quiet">
          Nothing here{tab === "new" ? " yet. New submissions land in this tab." : "."}
        </p>
      ) : (
        <ul className="admin-list" role="list">
          {inbox.submissions.map((s) => (
            <li key={s.id} id={`submission-${s.id}`} className="admin-list__row" tabIndex={-1}>
              <SubmissionCard
                submission={s}
                busy={busy}
                onReview={(changes) => act(() => review(s.id, changes))}
                onCheck={() => act(() => checkSubmission(s.id))}
                onDelete={() => act(() => removeSubmission(s.id))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const going = (run: FoldRun) => run.state === "queued" || run.state === "running";

const runKey = (run: FoldRun | null | undefined) => (run ? `${run.url ?? ""} ${run.startedAt}` : "");

const waiting = (n: number) =>
  n === 0
    ? "Nothing checked is waiting, so a run now only saves the backup."
    : `${n} checked ${n === 1 ? "synergy is" : "synergies are"} waiting to move into the curated list.`;

/**
 * The weekly backup and fold (decision 0008, points 6, 9 and 10): its last run, and a button that starts it now
 * through GitHub. The server holds the token and fixes the workflow and the branch; this only asks.
 */
function FoldPanel({ onSignedOut, changes }: { onSignedOut: () => void; changes: number }) {
  const [fold, setFold] = useState<Fold | null>(null);
  const shown = useRef<Fold | null>(null);
  // Two kinds of trouble: a look that failed clears when the next one answers; a refused start stays until
  // the next start (a refresh that failed while the server restarted otherwise stayed up for good).
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [starting, setStarting] = useState(false);
  // Set by a start until GitHub lists the new run: the run on screen before the press, and when it was.
  const [pressed, setPressed] = useState<{ before: string; at: number } | null>(null);

  // The question replaces the button and the button comes back: keep the keyboard's place across both.
  const confirmButton = useRef<HTMLButtonElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (asking) confirmButton.current?.focus();
    else if (asked.current) runButton.current?.focus();
    asked.current = asking;
  }, [asking]);

  // Each look takes a number, and an answer applies only when it is newer than the last one applied: a slow
  // look that answers after a newer one would put back what is no longer true (CodeRabbit, PR #21).
  const looks = useRef(0);
  const applied = useRef(0);
  const refresh = useCallback(async () => {
    const look = ++looks.current;
    try {
      const fresh = await getFold();
      if (look < applied.current) return;
      applied.current = look;
      // GitHub out of reach (or the token refused) for a look: the run it last showed going is still the best
      // guess, so the card keeps it and keeps looking until GitHub answers again (Codex, PR #21).
      const last = shown.current?.run;
      const next = fresh.problem && !fresh.run && last && going(last) ? { ...fresh, run: last } : fresh;
      shown.current = next;
      setFold(next);
      setLoadError(null);
      setPressed((was) =>
        was && ((!fresh.problem && runKey(next.run) !== was.before) || Date.now() - was.at > FOLD_LISTING_MS)
          ? null
          : was,
      );
    } catch (cause) {
      if (look < applied.current) return;
      applied.current = look; // a newer failure outranks an older answer still on its way (CodeRabbit, PR #21)
      if (signedOut(cause)) onSignedOut();
      else setLoadError(errorMessage(cause));
    }
  }, [onSignedOut]);

  // On opening, and after every change in the inbox: a check or a publish changes what a run would fold
  // (Codex, PR #21).
  useEffect(() => {
    void refresh();
  }, [refresh, changes]);

  const runGoing = fold?.run ? going(fold.run) : false;
  // While a run is going, or GitHub hasn't listed the one just started, look again; leaving the page stops it.
  useEffect(() => {
    if (!runGoing && !pressed) return;
    const timer = window.setInterval(() => void refresh(), FOLD_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [runGoing, pressed, refresh]);

  const start = async () => {
    setAsking(false);
    setStarting(true);
    setStartError(null);
    try {
      await startFold();
      setPressed({ before: runKey(fold?.run), at: Date.now() });
      await refresh();
    } catch (cause) {
      if (signedOut(cause)) onSignedOut();
      else setStartError(errorMessage(cause));
    } finally {
      setStarting(false);
    }
  };

  const waits = runGoing || starting || pressed !== null;
  const run = fold?.run;
  const when = run ? new Date(run.startedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

  return (
    <section className="admin-card admin-fold" aria-labelledby="fold-title">
      <h2 id="fold-title" className="admin-card__title">
        Weekly fold
      </h2>
      <p className="admin-card__text">
        Every Monday at 4:17 am Eastern, GitHub saves the live Community list, moves the ones you checked against the
        wiki into the curated list, runs every test, merges and deploys.
      </p>
      {fold === null ? (
        !loadError && (
          <p className="admin__loading" role="status">
            Loading…
          </p>
        )
      ) : (
        <>
          <p className="admin-card__text">{waiting(fold.checked)}</p>
          {fold.configured ? (
            <p className="admin-card__text" role="status">
              {run ? (
                <>
                  Latest run: <strong>{RUN_LABEL[run.state]}</strong>, {TRIGGER_LABEL[run.trigger]}, {when}.
                  {run.url && (
                    <>
                      {" "}
                      <a className="text-link" href={run.url} target="_blank" rel="noopener noreferrer">
                        View it on GitHub
                      </a>
                    </>
                  )}
                </>
              ) : pressed ? (
                "Started. GitHub lists it within a minute."
              ) : (
                "No run yet."
              )}
              {run && pressed && " Started a new one: GitHub lists it within a minute."}
            </p>
          ) : (
            <p className="admin-card__text">
              The button isn&rsquo;t set up yet: make a GitHub token for this repository with &ldquo;Actions: read and
              write&rdquo; and set it as <code className="admin__code">GITHUB_FOLD_TOKEN</code> on Railway (steps in{" "}
              <code className="admin__code">docs/DEPLOY.md</code>).
            </p>
          )}
          {fold.problem && (
            <p className="field__error" role="alert">
              {FOLD_PROBLEM[fold.problem]}
            </p>
          )}
          {fold.configured &&
            (asking ? (
              <div className="admin-fold__confirm" role="group" aria-label="Run the weekly fold now?">
                <p className="admin-card__text">This merges into main and deploys isaac.toys.</p>
                <div className="admin-fold__actions">
                  <button
                    ref={confirmButton}
                    type="button"
                    className="button"
                    data-variant="primary"
                    data-size="sm"
                    onClick={start}
                  >
                    Yes, run it
                  </button>
                  <button type="button" className="button" data-size="sm" onClick={() => setAsking(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="admin-fold__actions">
                <button
                  ref={runButton}
                  type="button"
                  className="button"
                  data-variant="primary"
                  data-size="sm"
                  aria-disabled={waits}
                  onClick={waits ? undefined : () => setAsking(true)}
                >
                  {starting ? "Starting…" : runGoing ? "Running…" : "Run it now"}
                </button>
              </div>
            ))}
        </>
      )}
      {[loadError, startError].map(
        (message, n) =>
          message && (
            <p key={n} className="field__error" role="alert">
              {message}
            </p>
          ),
      )}
    </section>
  );
}

/**
 * Live synergies are already on the site. Every Monday the Community backup Action moves the checked ones into
 * data/synergies.json, tests, merges and deploys (decision 0008, point 9). The export is for doing it by hand.
 */
function ExportPanel({ count }: { count: number }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const text = async () => `${JSON.stringify(await getExport(), null, 1)}\n`;

  const download = async () => {
    try {
      const blob = new Blob([await text()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `isaac-toys-submissions-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(await text());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (cause) {
      setError(errorMessage(cause, "Copying didn't work. Use the download instead."));
    }
  };

  return (
    <section className="admin-card admin-export" aria-labelledby="export-title">
      <h2 id="export-title" className="admin-card__title">
        {count} live on the site
      </h2>
      <p className="admin-card__text">
        They&rsquo;re on isaac.toys now, marked Community, and a copy is saved to the repository&rsquo;s{" "}
        <code className="admin__code">backup/community</code> branch every week.
      </p>
      <p className="admin-card__text">
        The weekly fold above moves the ones you checked against the wiki into the curated list, every Monday or
        when you run it. Nothing else to do by hand; one without a check stays Community.
      </p>
      <p className="admin-card__text">
        To do it yourself instead: download the export, run{" "}
        <code className="admin__code">python scripts/gamedata.py add-submissions &lt;file&gt;</code>, check each one
        against the wiki and record it in <code className="admin__code">data/synergy-checks.md</code>, run{" "}
        <code className="admin__code">python scripts/gamedata.py validate</code>, and open a pull request. Once it
        merges and deploys, they move to &ldquo;In the curated list&rdquo; on their own (steps in{" "}
        <code className="admin__code">docs/DEPLOY.md</code>).
      </p>
      <div className="admin-export__actions">
        <button type="button" className="button" data-variant="primary" data-size="sm" onClick={download}>
          Download export
        </button>
        <button type="button" className="button" data-size="sm" onClick={copy}>
          <Icon name={copied ? "check" : "link"} />
          {copied ? "Copied" : "Copy JSON"}
        </button>
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function SubmissionCard({
  submission: s,
  busy,
  onReview,
  onCheck,
  onDelete,
}: {
  submission: Submission;
  /** A change is on its way: the controls wait for it. */
  busy: boolean;
  onReview: (changes: Review) => void;
  /** Ask the server for a wiki check; resolves once it is back (or has failed, which the inbox reports). */
  onCheck: () => Promise<void>;
  onDelete: () => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState<Rating>(s.rating);
  const [description, setDescription] = useState(s.description);
  const [note, setNote] = useState(s.note ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checking, setChecking] = useState(false);

  const when = new Date(s.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  const startEditing = (on: boolean) => {
    setRating(s.rating);
    setDescription(s.description);
    setNote(s.note ?? "");
    setEditing(on);
  };
  // The check's words go into the editor; nothing is saved until the owner says so.
  const takeCheck = (check: WikiCheck) => {
    setRating(check.rating);
    setDescription(check.description);
    setNote(s.note ?? "");
    setEditing(true);
  };
  const check = async () => {
    setChecking(true);
    try {
      await onCheck();
    } finally {
      setChecking(false);
    }
  };
  // While a change is on its way the buttons stay put but do nothing, and say so to assistive tech.
  const guard = (run: () => void) => ({ "aria-disabled": busy, onClick: busy ? undefined : run });

  const save = (status?: Status) =>
    onReview({ rating, description: description.trim(), note: note.trim(), ...(status ? { status } : {}) });

  return (
    <article className="admin-sub" data-rating={s.rating} aria-labelledby={`${id}-title`}>
      <RatingBadge rating={s.rating} />
      <div className="admin-sub__body">
        <AdminRecipe id={`${id}-title`} members={s} />

        <div className="admin-sub__meta">
          <Tag tone={s.origin === "ai" ? "accent" : "neutral"}>{s.origin === "ai" ? "Found by the AI" : "From a visitor"}</Tag>
          <Tag>{TAB_LABEL[s.status]}</Tag>
          <Tag tone={s.check ? "accent" : "neutral"}>{s.check ? "Checked against the wiki" : "Not checked against the wiki"}</Tag>
          <span>{when}</span>
          {s.alsoSent > 0 && <span>Also sent {s.alsoSent === 1 ? "once more" : `${s.alsoSent} more times`}</span>}
        </div>

        {s.onList.length > 0 && (
          <p className="admin-sub__warning">
            <Icon name="alert" />
            The curated list already has these pickups ({s.onList.join(", ")}). If the combination is the same, the
            site shows the curated entry, not this one: treat it as a correction to make there, or reject it.
          </p>
        )}

        {s.status === "approved" && !s.check && (
          <p className="admin-sub__warning">
            <Icon name="alert" />
            Live, but it stays Community until it is checked: the weekly move into the curated list takes only checked
            ones.
          </p>
        )}

        {editing ? (
          // Locked while a change is on its way: an edit made then would not be in that request (CodeRabbit, PR #12).
          <fieldset className="admin-sub__edit" disabled={busy}>
            <fieldset className="field">
              <legend className="field__label">Rating</legend>
              <div className="segmented" role="radiogroup" aria-label="Rating">
                {RATINGS.map((r) => (
                  <button key={r} type="button" className="segmented__option" role="radio" aria-checked={rating === r} onClick={() => setRating(r)}>
                    {r}
                  </button>
                ))}
              </div>
              <span className="field__hint">
                {rating}: {ratingMeaning(rating)}
              </span>
            </fieldset>
            <div className="field">
              <label className="field__label" htmlFor={`${id}-text`}>
                Description
              </label>
              <textarea
                id={`${id}-text`}
                className="input"
                data-multiline
                value={description}
                maxLength={MAX_DESCRIPTION}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor={`${id}-note`}>
                Note to yourself <span className="field__optional">(optional)</span>
              </label>
              <input id={`${id}-note`} className="input" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} />
            </div>
          </fieldset>
        ) : (
          <>
            <p className="admin-sub__text">{s.description}</p>
            {s.note && <p className="admin-sub__note">Note: {s.note}</p>}
          </>
        )}

        {/* Below the submitted words, so the two read top to bottom as "sent" then "checked". */}
        {s.check && !editing && <CheckPanel check={s.check} busy={busy} onUse={takeCheck} />}

        {s.sourceUrl && (
          <p className="admin-sub__source">
            Source given:{" "}
            <a className="text-link" href={s.sourceUrl} target="_blank" rel="noopener noreferrer nofollow ugc">
              {s.sourceUrl}
            </a>
          </p>
        )}

        <div className="admin-sub__actions">
          {editing ? (
            <>
              <button type="button" className="button" data-variant="primary" data-size="sm" {...guard(() => save("approved"))}>
                <Icon name="check" />
                Save and publish
              </button>
              <button type="button" className="button" data-size="sm" {...guard(() => save())}>
                Save
              </button>
              <button type="button" className="button" data-variant="quiet" data-size="sm" {...guard(() => startEditing(false))}>
                Cancel
              </button>
            </>
          ) : (
            <>
              {s.status !== "approved" && (
                <button type="button" className="button" data-variant="primary" data-size="sm" {...guard(() => onReview({ status: "approved" }))}>
                  <Icon name="check" />
                  Publish
                </button>
              )}
              <button type="button" className="button" data-size="sm" {...guard(() => startEditing(true))}>
                Edit
              </button>
              <button type="button" className="button" data-size="sm" {...guard(() => void check())}>
                <Icon name="search" />
                {checking ? "Checking the wiki…" : s.check ? "Check again" : "Check against the wiki"}
              </button>
              {s.status !== "rejected" && (
                <button type="button" className="button" data-size="sm" {...guard(() => onReview({ status: "rejected" }))}>
                  <Icon name="close" />
                  Reject
                </button>
              )}
              {s.status !== "new" && (
                <button type="button" className="button" data-variant="quiet" data-size="sm" {...guard(() => onReview({ status: "new" }))}>
                  {s.status === "approved" ? "Unpublish" : "Back to new"}
                </button>
              )}
              {confirmDelete ? (
                <button type="button" className="button" data-variant="quiet" data-size="sm" {...guard(onDelete)}>
                  <Icon name="trash" />
                  Really delete
                </button>
              ) : (
                <button type="button" className="button" data-variant="quiet" data-size="sm" {...guard(() => setConfirmDelete(true))}>
                  <Icon name="trash" />
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** What the wiki check found: advice beside the submission, with the pages and lines it rests on. */
function CheckPanel({ check, busy, onUse }: { check: WikiCheck; busy: boolean; onUse: (check: WikiCheck) => void }) {
  const when = new Date(check.checkedAt).toLocaleDateString(undefined, { dateStyle: "medium" });
  return (
    <section className="admin-check" aria-label="Wiki check">
      <div className="admin-check__head">
        <RatingBadge rating={check.rating} size="sm" />
        <span className="admin-check__verdict">{VERDICT_LABEL[check.verdict]}</span>
        <span className="admin-check__when">Checked {when}</span>
      </div>
      <p className="admin-check__text">{check.description}</p>
      <p className="admin-check__why">{check.why}</p>
      {check.pages.length > 0 && (
        <p className="admin-check__pages">
          Read on the wiki:{" "}
          {check.pages.map((page, n) => (
            <span key={page.title}>
              {n > 0 && ", "}
              <a className="text-link" href={pageAt(page.title, page.revision)} target="_blank" rel="noopener noreferrer">
                {page.title}, revision {page.revision}
              </a>
            </span>
          ))}
        </p>
      )}
      {check.quotes.length > 0 && (
        <ul className="admin-check__quotes" role="list">
          {check.quotes.map((quote, n) => (
            <li key={n} className="admin-check__quote" data-found={String(quote.found)}>
              <span className="admin-check__page">{quote.page}</span>
              <code className="admin-check__line">{quote.text}</code>
              {!quote.found && (
                <span className="admin-check__missing">
                  <Icon name="alert" />
                  Not found on the page: don&rsquo;t rely on it
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="admin-check__actions">
        <button
          type="button"
          className="button"
          data-variant="primary"
          data-size="sm"
          aria-disabled={busy}
          onClick={busy ? undefined : () => onUse(check)}
        >
          Use this wording
        </button>
      </div>
    </section>
  );
}
