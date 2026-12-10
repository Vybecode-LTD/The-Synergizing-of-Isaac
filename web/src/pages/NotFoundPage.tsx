import { Link } from "react-router";
import { PageHead } from "../components/Browse";
import { pageContent } from "../seo";

const LISTS: Record<string, { to: string; label: string }> = {
  item: { to: "/items", label: "all items" },
  trinket: { to: "/trinkets", label: "all trinkets" },
  character: { to: "/characters", label: "all characters" },
  pool: { to: "/pools", label: "all item pools" },
  transformation: { to: "/transformations", label: "all transformations" },
};

/** Shown for an address that leads nowhere. The server answers the same address with a real 404. */
export function NotFoundPage({ what }: { what?: "item" | "trinket" | "character" | "pool" | "transformation" }) {
  const list = what ? LISTS[what] : undefined;
  return (
    <div className="page">
      <PageHead
        title={pageContent.notFound.h1}
        lede={
          what
            ? `There is no ${what} at this address. The name in the link may be misspelled.`
            : pageContent.notFound.lede
        }
      />
      <div className="entity__actions">
        <Link className="button" data-variant="primary" to="/">
          Open the builder
        </Link>
        {list && (
          <Link className="button" to={list.to}>
            Browse {list.label}
          </Link>
        )}
      </div>
    </div>
  );
}
