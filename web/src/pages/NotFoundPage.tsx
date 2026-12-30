import { Link } from "react-router";
import { PageHead } from "../components/Browse";
import { pageContent } from "../seo";

const LISTS = {
  item: { to: "/items", label: "all items" },
  trinket: { to: "/trinkets", label: "all trinkets" },
  character: { to: "/characters", label: "all characters" },
  pool: { to: "/pools", label: "all item pools" },
  transformation: { to: "/transformations", label: "all transformations" },
  card: { to: "/cards", label: "all cards and runes" },
  pill: { to: "/pills", label: "all pills" },
  strategy: { to: "/strategies", label: "all strategies" },
  room: { to: "/rooms", label: "all rooms" },
  boss: { to: "/bosses", label: "all bosses" },
  challenge: { to: "/challenges", label: "all challenges" },
  mod: { to: "/mods", label: "all mods" },
} as const;

/** Shown for an address that leads nowhere. The server answers the same address with a real 404. */
export function NotFoundPage({ what }: { what?: keyof typeof LISTS }) {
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
