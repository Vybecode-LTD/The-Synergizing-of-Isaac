import { useEffect, useMemo } from "react";
import { useLocation } from "react-router";
import { describePage, type PageMeta } from "../seo";
import { SITE } from "../site";

/** Title, description, heading and lede for the page on screen, from the same templates the server uses. */
export function usePage(): PageMeta {
  const { pathname } = useLocation();
  return useMemo(() => describePage(pathname), [pathname]);
}

/**
 * Keep the tab title, the meta description and the page's own address in step with client-side navigation.
 * The server writes them for the page first opened; without this, a phone's share sheet, which reads the
 * canonical link, would send that one. Like the server, a page that is not to be listed names no address.
 */
export function usePageHead(page: PageMeta): void {
  useEffect(() => {
    document.title = page.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", page.description);
    const listed = page.kind !== "notFound" && page.kind !== "admin";
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!listed) {
      canonical?.remove();
      return;
    }
    const url = `https://${SITE.domain}${page.path}`;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = url;
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", url);
  }, [page]);
}
