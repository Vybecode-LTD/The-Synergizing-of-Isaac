import { lazy, Suspense, useEffect } from "react";
// Files, never inlined into the script: the browser keeps them across deploys that change only the app.
import brandmark from "./assets/brand/carbondsp-reverse-128.png?no-inline";
import brandmark2x from "./assets/brand/carbondsp-reverse-256.png?no-inline";
import { Link, NavLink, Outlet, Route, Routes, useLocation } from "react-router";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Icon } from "./components/Icon";
import { BuildProvider } from "./hooks/BuildStore";
import { usePage, usePageHead } from "./hooks/usePage";
import { useTheme } from "./hooks/useTheme";
import { AboutPage } from "./pages/AboutPage";
import { BuilderPage, EMPTIED } from "./pages/BuilderPage";
import { CharacterPage, CharactersPage } from "./pages/CharacterPages";
import { GuideListPage, GuidePage } from "./pages/GuidePages";
import { ItemPage, ItemsPage } from "./pages/ItemPages";
import { ModPage, ModsPage } from "./pages/ModPages";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AbyssLocustsPage, BirthrightPage, VirtuesWispsPage } from "./pages/LookupPages";
import { CardPage, CardsPage, PillPage, PillsPage } from "./pages/PocketPages";
import { PoolPage, PoolsPage } from "./pages/PoolPages";
import { StrategiesPage, StrategyPage } from "./pages/StrategyPages";
import { SynergiesPage } from "./pages/SynergiesPage";
import { TransformationPage, TransformationsPage } from "./pages/TransformationPages";
import { TrinketPage, TrinketsPage } from "./pages/TrinketPages";
import { UnlocksPage } from "./pages/UnlocksPage";
import { pageContent } from "./seo";
import { SITE, wordmarkParts } from "./site";

// The owner's inbox is a chunk of its own: no visitor downloads it.
const AdminPage = lazy(() => import("./pages/AdminPage"));

const NAV = [
  { to: "/", label: "Builder", end: true },
  { to: "/items", label: "Items" },
  { to: "/trinkets", label: "Trinkets" },
  { to: "/characters", label: "Characters" },
  { to: "/synergies", label: "Synergies" },
  { to: "/strategies", label: pageContent.copy.strategiesLink },
  { to: "/mods", label: pageContent.modWords.link },
];

/** The pages the header has no room for. */
const FOOTER_LINKS = [
  { to: "/rooms", label: pageContent.guideWords.rooms.link },
  { to: "/bosses", label: pageContent.guideWords.bosses.link },
  { to: "/challenges", label: pageContent.guideWords.challenges.link },
  { to: "/pools", label: pageContent.copy.poolsLink },
  { to: "/transformations", label: pageContent.copy.transformationsLink },
  { to: "/cards", label: pageContent.copy.cardsLink },
  { to: "/pills", label: pageContent.copy.pillsLink },
  { to: "/unlocks", label: pageContent.copy.unlocksLink },
  { to: "/about", label: "About, sources and credits" },
];

function Wordmark() {
  const [name, tld] = wordmarkParts();
  return (
    // Home is an empty builder; the Builder link is the one that brings your build back.
    <Link className="wordmark" to="/" state={EMPTIED} aria-label={`${SITE.domain}, home`}>
      <span>
        {name}
        <span className="wordmark__tld">{tld}</span>
      </span>
    </Link>
  );
}

/** Light or dark. It names the theme it switches to, and shows that theme's sign. */
function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button type="button" className="icon-button theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

/** The id an address names after its "#". A stray % there is not an escape: "#100%" is taken as written. */
function namedRow(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

function Shell() {
  const { pathname, hash } = useLocation();
  usePageHead(usePage());
  // A new page starts at the top, or at the row its address names (/unlocks#achievement-29); changing the build
  // on the same page does not move you.
  useEffect(() => {
    const target = hash ? document.getElementById(namedRow(hash)) : null;
    if (target) target.scrollIntoView?.();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Wordmark />
          <nav className="site-nav" aria-label="Main">
            {NAV.map((item) => (
              <NavLink key={item.to} className="site-nav__link" to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="site-main" tabIndex={-1}>
        {/* A page that breaks leaves the header, the menu and the footer working. */}
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          {/* The brand kit's reverse brandmark (white C), the one it gives for dark surfaces such as this band. */}
          <img
            className="site-footer__mark"
            src={brandmark}
            srcSet={`${brandmark2x} 2x`}
            alt=""
            width={128}
            height={128}
            decoding="async"
          />
          <div className="site-footer__text stack stack--tight">
            <p className="site-footer__credit">
              Built by{" "}
              <a className="site-footer__link" href="https://carbondsp.com/">
                CarbonDSP
              </a>{" "}
              for the TBOI community.
            </p>
            <p>
              {SITE.domain} is an unofficial fan project, not affiliated with or endorsed by Edmund McMillen or
              Nicalis. The Binding of Isaac and its artwork belong to their owners.
            </p>
          </div>
          <nav className="site-footer__nav" aria-label="More pages">
            <ul className="site-footer__links" role="list">
              {FOOTER_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <Link className="site-footer__link" to={to}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
}

function Site() {
  return (
    <BuildProvider>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<BuilderPage />} />
          {/* Addresses are case-sensitive, as they are on the server: /Items is a 404 there, so it is here. */}
          <Route path="items" caseSensitive element={<ItemsPage />} />
          <Route path="items/:slug" caseSensitive element={<ItemPage />} />
          <Route path="trinkets" caseSensitive element={<TrinketsPage />} />
          <Route path="trinkets/:slug" caseSensitive element={<TrinketPage />} />
          <Route path="characters" caseSensitive element={<CharactersPage />} />
          <Route path="characters/:slug" caseSensitive element={<CharacterPage />} />
          <Route path="synergies" caseSensitive element={<SynergiesPage />} />
          <Route path="pools" caseSensitive element={<PoolsPage />} />
          <Route path="pools/:slug" caseSensitive element={<PoolPage />} />
          <Route path="transformations" caseSensitive element={<TransformationsPage />} />
          <Route path="transformations/:slug" caseSensitive element={<TransformationPage />} />
          <Route path="cards" caseSensitive element={<CardsPage />} />
          <Route path="cards/:slug" caseSensitive element={<CardPage />} />
          <Route path="pills" caseSensitive element={<PillsPage />} />
          <Route path="pills/:slug" caseSensitive element={<PillPage />} />
          <Route path="unlocks" caseSensitive element={<UnlocksPage />} />
          <Route path="abyss-locusts" caseSensitive element={<AbyssLocustsPage />} />
          <Route path="book-of-virtues-wisps" caseSensitive element={<VirtuesWispsPage />} />
          <Route path="birthright" caseSensitive element={<BirthrightPage />} />
          <Route path="strategies" caseSensitive element={<StrategiesPage />} />
          <Route path="strategies/:slug" caseSensitive element={<StrategyPage />} />
          <Route path="rooms" caseSensitive element={<GuideListPage key="rooms" section="rooms" />} />
          <Route path="rooms/:slug" caseSensitive element={<GuidePage section="rooms" />} />
          <Route path="bosses" caseSensitive element={<GuideListPage key="bosses" section="bosses" />} />
          <Route path="bosses/:slug" caseSensitive element={<GuidePage section="bosses" />} />
          <Route path="challenges" caseSensitive element={<GuideListPage key="challenges" section="challenges" />} />
          <Route path="challenges/:slug" caseSensitive element={<GuidePage section="challenges" />} />
          <Route path="mods" caseSensitive element={<ModsPage />} />
          <Route path="mods/:slug" caseSensitive element={<ModPage />} />
          <Route path="about" caseSensitive element={<AboutPage />} />
          <Route
            path="admin"
            caseSensitive
            element={
              <Suspense fallback={<p className="admin__loading">Loading the inbox…</p>}>
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BuildProvider>
  );
}

export function App() {
  const { pathname } = useLocation();
  return (
    // For what breaks outside a page: the header, or the build kept in the browser.
    <ErrorBoundary resetKey={pathname} outermost>
      <Site />
    </ErrorBoundary>
  );
}
