import { Fragment, useCallback, useEffect, useId, useRef, useState } from "react";
import {
  REPORT_STATUSES,
  closeReport,
  getReports,
  removeReport,
  type ReportList,
  type ReportRow,
  type ReportStatus,
} from "../api/admin";
import { ApiError, errorMessage } from "../api/http";
import { REASONS } from "../api/reports";
import { RatingBadge, Tag } from "../components/Badges";
import { Icon } from "../components/Icon";
import { wikiPageUrl } from "../engine/browse";
import { AdminRecipe, memberNames } from "./AdminRecipe";

const TAB_LABEL: Record<ReportStatus | "all", string> = {
  new: "New",
  fixed: "Fixed",
  kept: "Right as it is",
  all: "All",
};

const reasonLabel = (reason: ReportRow["reason"]) => REASONS.find((r) => r.id === reason)?.label ?? reason;

interface AdminReportsProps {
  /** The session ended: back to the sign-in form. */
  onSignedOut: () => void;
  /** How many are new now, for the tab's count. */
  onCount: (waiting: number) => void;
  /** Open a live Community synergy's card in the Live tab, where its words are edited. */
  onShowLive: (submissionId: number) => void;
}

/** What visitors said looks wrong (dev plans/contracts/this-looks-wrong.md), each beside what the site says now. */
export function AdminReports({ onSignedOut, onCount, onShowLive }: AdminReportsProps) {
  const [tab, setTab] = useState<ReportStatus | "all">("new");
  // As in the inbox: the tab on screen now, for a refresh that runs after a change finishes, and a number on
  // every load so a slow answer for a tab left behind never replaces the one on screen.
  const shown = useRef(tab);
  shown.current = tab;
  const latest = useRef(0);
  const [list, setList] = useState<ReportList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const failed = useCallback(
    (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) onSignedOut();
      else setError(errorMessage(cause));
    },
    [onSignedOut],
  );

  const load = useCallback(
    async (which: ReportStatus | "all") => {
      const ticket = ++latest.current;
      try {
        const fresh = await getReports(which);
        if (ticket !== latest.current) return;
        setList(fresh);
        setError(null);
        onCount(fresh.counts.new);
      } catch (cause) {
        if (ticket === latest.current) failed(cause);
      }
    },
    [failed, onCount],
  );

  useEffect(() => {
    void load(tab);
  }, [load, tab]);

  // One change at a time, as in the inbox: every card's controls wait while one is on its way.
  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      await load(shown.current);
    } catch (cause) {
      failed(cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-reports" aria-labelledby="reports-title">
      <h2 id="reports-title" className="admin-card__title">
        Reports
      </h2>
      <p className="admin-card__text">
        What visitors said looks wrong. A report changes nothing by itself: correct a curated synergy in{" "}
        <code className="admin__code">data/synergies.json</code> by a pull request, and a Community one from its card
        in the Live tab.
      </p>

      <nav className="admin-tabs" aria-label="Reports by status">
        {[...REPORT_STATUSES, "all" as const].map((which) => (
          <button
            key={which}
            type="button"
            className="admin-tabs__tab"
            aria-pressed={tab === which}
            onClick={() => setTab(which)}
          >
            {TAB_LABEL[which]}
            {which !== "all" && list && <span className="admin-tabs__count">{list.counts[which]}</span>}
          </button>
        ))}
      </nav>

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {list === null ? (
        !error && (
          <p className="admin__loading" role="status">
            Loading…
          </p>
        )
      ) : list.reports.length === 0 ? (
        <p className="notice" data-tone="quiet">
          {tab === "new" ? "No reports are waiting." : "Nothing here."}
        </p>
      ) : (
        <ul className="admin-list" role="list">
          {list.reports.map((report) => (
            <li key={report.id}>
              <ReportCard
                report={report}
                busy={busy}
                onClose={(status) => act(() => closeReport(report.id, status))}
                onDelete={() => act(() => removeReport(report.id))}
                onShowLive={onShowLive}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The database row of a live Community synergy ("community-7" is row 7), or null for a curated one. */
const communityRow = (synergyId: string) => {
  const found = /^community-(\d+)$/.exec(synergyId);
  return found ? Number(found[1]) : null;
};

function ReportCard({
  report: r,
  busy,
  onClose,
  onDelete,
  onShowLive,
}: {
  report: ReportRow;
  /** A change is on its way: the controls wait for it. */
  busy: boolean;
  onClose: (status: ReportStatus) => void;
  onDelete: () => void;
  onShowLive: (submissionId: number) => void;
}) {
  const id = useId();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const guard = (run: () => void) => ({ "aria-disabled": busy, onClick: busy ? undefined : run });

  const { items, trinkets, characters } = memberNames(r);
  const wikiPages = [...items, ...trinkets, ...characters].map((member) => member.name);
  const when = new Date(r.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const says = r.now ?? r.reported;
  const changed = r.now && (r.now.rating !== r.reported.rating || r.now.description !== r.reported.description);
  const live = r.now ? communityRow(r.now.id) : null;

  return (
    <article className="admin-sub" data-rating={says.rating} aria-labelledby={`${id}-title`}>
      <RatingBadge rating={says.rating} />
      <div className="admin-sub__body">
        <AdminRecipe id={`${id}-title`} members={r} />

        <div className="admin-sub__meta">
          <Tag>{TAB_LABEL[r.status]}</Tag>
          <span>{when}</span>
          {r.alsoReported > 0 && (
            <span>Also reported {r.alsoReported === 1 ? "once more" : `${r.alsoReported} more times`}</span>
          )}
        </div>

        {!r.now && (
          <p className="admin-sub__warning">
            <Icon name="alert" />
            It has left the site since. These are the words it had when it was reported.
          </p>
        )}
        <p className="admin-sub__text">{says.description}</p>
        {r.now &&
          (live === null ? (
            <p className="admin-sub__note">
              In <code className="admin__code">data/synergies.json</code> as{" "}
              <code className="admin__code">{r.now.id}</code>
            </p>
          ) : (
            <p className="admin-sub__note">
              A Community synergy.{" "}
              <button type="button" className="text-link" onClick={() => onShowLive(live)}>
                Open its card in the Live tab
              </button>
            </p>
          ))}

        <section className="admin-check" aria-label="The report">
          <p className="admin-check__head">
            <span className="admin-check__when">A visitor said:</span>{" "}
            <span className="admin-check__verdict">{reasonLabel(r.reason)}</span>
          </p>
          {r.details && <p className="admin-check__text">{r.details}</p>}
          {r.sourceUrl && (
            <p className="admin-sub__source">
              Link given:{" "}
              <a className="text-link" href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow ugc">
                {r.sourceUrl}
              </a>
            </p>
          )}
          {changed && (
            <p className="admin-check__why">
              The words have changed since. The visitor saw, rated {r.reported.rating}: {r.reported.description}
            </p>
          )}
        </section>

        <p className="admin-sub__source">
          On the wiki:{" "}
          {wikiPages.map((page, n) => (
            <Fragment key={page}>
              {n > 0 && ", "}
              <a className="text-link" href={wikiPageUrl(page)} target="_blank" rel="noopener noreferrer">
                {page}
              </a>
            </Fragment>
          ))}
        </p>

        <div className="admin-sub__actions">
          {r.status !== "fixed" && (
            <button type="button" className="button" data-variant="primary" data-size="sm" {...guard(() => onClose("fixed"))}>
              <Icon name="check" />
              Fixed
            </button>
          )}
          {r.status !== "kept" && (
            <button type="button" className="button" data-size="sm" {...guard(() => onClose("kept"))}>
              Right as it is
            </button>
          )}
          {r.status !== "new" && (
            <button type="button" className="button" data-variant="quiet" data-size="sm" {...guard(() => onClose("new"))}>
              Back to new
            </button>
          )}
          <button
            type="button"
            className="button"
            data-variant="quiet"
            data-size="sm"
            {...guard(confirmDelete ? onDelete : () => setConfirmDelete(true))}
          >
            <Icon name="trash" />
            {confirmDelete ? "Really delete" : "Delete"}
          </button>
        </div>
      </div>
    </article>
  );
}
