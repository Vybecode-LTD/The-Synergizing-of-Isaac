// The site in a real browser, through the server that serves it: the build in the address bar, the theme
// switch and its memory, the logo, Back, the pages, a real 404, the footer, the phone layout, and no
// console error or CSP refusal anywhere. `npm run e2e`; how to run it is in docs/TESTING.md.
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const data = (name: string): unknown[] =>
  JSON.parse(readFileSync(new URL(`../../data/${name}`, import.meta.url), "utf-8")) as unknown[];
const SYNERGIES = data("synergies.json").length;
const ITEMS = data("items.json") as { pools?: string[] }[];
const inPool = (pool: string) => ITEMS.filter((i) => i.pools?.includes(pool)).length;
const CHARACTERS = data("characters.json").length;
const DETAILS = JSON.parse(readFileSync(new URL("../../data/details.json", import.meta.url), "utf-8")) as {
  items: Record<string, { lines?: string[]; abyss?: string[]; wisp?: string[] }>;
  cards: Record<string, { lines?: string[] }>;
};
const CARDS = data("cards.json").length;
const PILLS = data("pills.json").length;
const LOCUSTS = Object.values(DETAILS.items).filter((detail) => detail.abyss).length;
const WISPS = Object.values(DETAILS.items).filter((detail) => detail.wisp).length;
const DETAILS_CHUNK = /\/assets\/details-[\w-]+\.js$/;
const STRATEGIES = JSON.parse(readFileSync(new URL("../../data/strategies.json", import.meta.url), "utf-8")) as {
  characters: Record<string, { short: string; approaches: { name: string }[]; paths: Record<string, string> }>;
};
const STRATEGIES_CHUNK = /\/assets\/strategies-[\w-]+\.js$/;
const read = (name: string) => JSON.parse(readFileSync(new URL(`../../data/${name}`, import.meta.url), "utf-8")) as unknown;
const GUIDE_INDEX = read("guide-index.json") as Record<"rooms" | "bosses" | "challenges", { slug: string; name: string; health?: number }[]>;
const GUIDES = read("guides.json") as Record<string, Record<string, { short: string; parts: Record<string, string[]> }>>;
const GUIDES_CHUNK = /\/assets\/guides-[\w-]+\.js$/;
const MODS = read("mod-index.json") as { slug: string; name: string; version: string; size?: number }[];
const MOD_TEXTS = read("mods.json") as Record<string, { short: string }>;
const MODS_CHUNK = /\/assets\/mods-[\w-]+\.js$/;

/**
 * Holds a chunk back until `release()`: what is on the page meanwhile came with the page.
 * `asked` settles when the page requests the chunk, `count()` says how often it has.
 */
async function hold(page: Page, chunk: RegExp) {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  let seen!: () => void;
  const asked = new Promise<void>((resolve) => (seen = resolve));
  let requests = 0;
  await page.route(chunk, async (route) => {
    requests += 1;
    seen();
    await held;
    await route.continue();
  });
  return { release, asked, count: () => requests };
}
const holdDetails = (page: Page) => hold(page, DETAILS_CHUNK);

/** Where the things above the choices sit: the search box, the shelf and the button under it. */
async function builderBoxes(page: Page) {
  const boxes = [];
  for (const part of [
    page.getByRole("combobox", { name: "Add an item or trinket" }),
    page.getByRole("list", { name: "Your build" }),
    page.getByRole("button", { name: "What each one does" }),
    results(page),
  ]) {
    boxes.push(await part.boundingBox());
  }
  return boxes;
}

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** The footer's brandmark has loaded, is decorative, is `size` wide, and sits left of the credit, notice and link. */
async function expectBrandmark(page: Page, size: number) {
  const footer = page.getByRole("contentinfo");
  const mark = footer.locator("img.site-footer__mark");
  await expect(mark).toHaveAttribute("alt", "");
  await expect.poll(() => mark.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const markBox = (await mark.boundingBox())!;
  const textBox = (await footer.locator(".site-footer__text").boundingBox())!;
  expect(markBox.width).toBe(size);
  expect(markBox.x + markBox.width).toBeLessThan(textBox.x);
  expect(markBox.y).toBeLessThan(textBox.y + textBox.height);
  expect(markBox.y + markBox.height).toBeGreaterThan(textBox.y);
}
const results = (page: Page) => page.locator("#synergies-title");
const startHeading = (page: Page) => page.getByRole("heading", { name: "Start with what’s in your run" });
const theme = (page: Page) => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
const canvas = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const logo = (page: Page) => page.getByRole("link", { name: "isaac.toys, home" });

test.describe("desktop", () => {
  test.use({ viewport: DESKTOP, colorScheme: "light" });

  test("home is an empty builder, served with its CSP, and the footer credits CarbonDSP beside its brandmark", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-security-policy"]).toContain("script-src 'self'");
    await expect(h1(page)).toHaveText("Binding of Isaac synergy builder");
    await expect(startHeading(page)).toBeVisible();
    await expect(page).toHaveTitle("Binding of Isaac Synergy Builder for Repentance | isaac.toys");

    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("Built by CarbonDSP for the TBOI community.")).toBeVisible();
    await expect(footer.getByRole("link", { name: "CarbonDSP" })).toHaveAttribute("href", "https://carbondsp.com/");
    await expect(footer.getByText(/is an unofficial fan project/)).toBeVisible();
    await expect(footer.getByRole("link", { name: "About, sources and credits" })).toHaveAttribute("href", "/about");
    await expectBrandmark(page, 128);
  });

  test("builds from the search box with the keyboard, and the address is the build", async ({ page }) => {
    await page.goto("/");
    const picker = page.getByRole("combobox", { name: "Add an item or trinket" });
    await picker.fill("brimst");
    await expect(page.getByRole("option").first()).toContainText("Brimstone");
    await picker.press("Enter");
    await expect(results(page)).toHaveText("No known synergy yet");
    await picker.fill("tammy");
    await picker.press("Enter");
    await expect(results(page)).toHaveText("1 synergy");
    await expect(page.getByText(/fires 10 Brimstone lasers in all directions/)).toBeVisible();

    const ids = new URL(page.url()).searchParams.get("i")?.split(".").sort();
    expect(ids).toEqual(["118", "38"]);
    await page.reload();
    await expect(results(page)).toHaveText("1 synergy");
  });

  test("compares two choices against the build, keeps them for the tab, and takes the best fit", async ({ page }) => {
    await page.goto("/?i=118");
    const picker = page.getByRole("combobox", { name: "Add a pickup you could take" });
    for (const name of ["tammy", "breakfast"]) {
      await picker.fill(name);
      await picker.press("Enter");
    }
    const choices = page.getByRole("list", { name: "Your choices" });
    const tammy = choices.getByRole("listitem", { name: "Tammy's Head", exact: true });
    await expect(tammy.getByText("Best fit")).toBeVisible();
    await expect(tammy.getByText("S synergy with Brimstone")).toBeVisible();
    await expect(choices.getByRole("listitem", { name: "Breakfast", exact: true })).toContainText(
      "No known synergy with this build.",
    );

    await page.reload();
    await expect(tammy.getByText("Best fit")).toBeVisible();
    await tammy.getByRole("button", { name: "Take Tammy's Head" }).click();
    await expect(results(page)).toHaveText("1 synergy");
    await expect(choices).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get("i")?.split(".").sort()).toEqual(["118", "38"]);
  });

  test("installs as an app, and with the network cut still opens a build, an item and a pool", async ({
    page,
    context,
    problems,
  }) => {
    await page.goto("/");
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    const manifest = (await (await page.request.get(href!)).json()) as {
      display: string;
      start_url: string;
      icons: { src: string; sizes: string }[];
    };
    expect(manifest).toMatchObject({ display: "standalone", start_url: "/" });
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of manifest.icons) {
      const response = await page.request.get(icon.src);
      expect(response.headers()["content-type"], icon.src).toBe("image/png");
    }

    // The worker takes over the page once it has stored everything it lists.
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    const stored = await page.evaluate(async () => {
      const name = (await caches.keys()).find((key) => key.startsWith("isaac-toys-"));
      return name ? (await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname) : [];
    });
    expect(stored).toContain("/");
    expect(stored.some((path) => path.startsWith("/assets/data-"))).toBe(true);
    // The game's descriptions load on demand online, and are stored with the rest for offline.
    expect(stored.some((path) => path.startsWith("/assets/details-"))).toBe(true);
    const sheet = stored.find((path) => /^\/assets\/items-[\w-]+\.webp$/.test(path));
    expect(sheet, "the item sheet, under a name that changes with its content").toBeDefined();

    // Online, a page still comes from the server, and the worker then refreshes its stored "/", so an offline
    // visit shows the Community synergies as last seen (Codex on PR #28). The date header counts whole seconds.
    const storedDate = () =>
      page.evaluate(async () => {
        const name = (await caches.keys()).find((key) => key.startsWith("isaac-toys-"));
        const kept = name ? await (await caches.open(name)).match("/") : undefined;
        return kept?.headers.get("date") ?? null;
      });
    const installed = await storedDate();
    expect(installed).not.toBeNull();
    await page.waitForTimeout(1_100);
    const online = await page.goto("/items/brimstone");
    expect(online!.fromServiceWorker()).toBe(true);
    expect(await online!.text()).toContain("<title>Brimstone");
    await expect.poll(storedDate).not.toBe(installed);

    await context.setOffline(true);
    try {
      await page.goto("/?i=118.38");
      await expect(results(page)).toHaveText("1 synergy");
      // The sprite sheet comes from the worker's store: no network could give it now.
      expect(await page.evaluate(async (path) => (await fetch(path!)).ok, sheet)).toBe(true);
      await page.goto("/items/brimstone");
      await expect(h1(page)).toContainText("Brimstone");
      await expect(page.getByRole("region", { name: "What the game says" }).getByRole("listitem").first()).toBeVisible();
      await page.goto("/pools/devil-room");
      await expect(h1(page)).toHaveText("Devil Room items");
    } finally {
      await context.setOffline(false);
    }
    // With no network, a visit's own tags (Google's, on the live site) can't load: that and only that is expected.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("ERR_INTERNET_DISCONNECTED")));
  });

  test("the theme switch pins dark before the app runs, and switches back", async ({ page }) => {
    await page.goto("/?i=118.38");
    await expect(results(page)).toHaveText("1 synergy");
    expect(await theme(page)).toBeNull();
    const light = await canvas(page);

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    expect(await theme(page)).toBe("dark");
    const bars = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => `${m.dataset.themeColor}: ${m.media}`),
    );
    expect(bars).toEqual(["light: not all", "dark: all"]);
    const dark = await canvas(page);
    expect(dark).not.toBe(light);

    // theme.js runs before the app: read the attribute at the earliest point the page allows.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        (window as unknown as { themeAtDomReady: string | null }).themeAtDomReady =
          document.documentElement.getAttribute("data-theme");
      });
    });
    await page.reload();
    await expect(results(page)).toHaveText("1 synergy");
    expect(await page.evaluate(() => (window as unknown as { themeAtDomReady: string | null }).themeAtDomReady)).toBe("dark");
    expect(await canvas(page)).toBe(dark);

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    expect(await theme(page)).toBe("light");
    expect(await canvas(page)).toBe(light);
  });

  test("the logo goes home to an empty builder, and Back brings the build back", async ({ page }) => {
    await page.goto("/?i=118.38");
    await expect(results(page)).toHaveText("1 synergy");
    await logo(page).click();
    await expect(startHeading(page)).toBeVisible();
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe("/");
    await page.goBack();
    await expect(results(page)).toHaveText("1 synergy");

    await nav(page).getByRole("link", { name: "Items" }).click();
    await expect(h1(page)).toHaveText("All Repentance items");
    await logo(page).click();
    await expect(startHeading(page)).toBeVisible();
  });

  test("an item opens from the item list with its own title", async ({ page }) => {
    await page.goto("/items");
    await expect(h1(page)).toHaveText("All Repentance items");
    await page.locator('a[href="/items/brimstone"]').first().click();
    await expect(page).toHaveURL(/\/items\/brimstone$/);
    await expect(h1(page)).toHaveText("Brimstone");
    await expect(page).toHaveTitle("Brimstone Synergies in The Binding of Isaac | isaac.toys");
  });

  // dev plans/contracts/game-descriptions.md: the lines come in a chunk of their own, after the page.
  test("an item's page says what the game says, a trinket's what gold changes, a character's what Birthright does", async ({
    page,
  }) => {
    const chunk = page.waitForResponse((response) => /\/assets\/details-[\w-]+\.js$/.test(response.url()));
    await page.goto("/items/the-inner-eye");
    expect((await chunk).ok()).toBe(true);
    const words = page.getByRole("region", { name: "What the game says" });
    await expect(words.getByText("Fires 3 tears in a cone shape")).toBeVisible();
    await expect(words.getByText("With another copy")).toBeVisible();
    await expect(words.getByText(/as of Repentance\+ \d+(\.\d+)+\. A number can differ in Repentance\.$/)).toBeVisible();
    // The page does not jump sideways or lose its synergies when the lines arrive.
    await expect(page.locator("#item-synergies")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // The label opens the list of every item's locust (dev plans/contracts/game-lines-and-lookups.md).
    await words.getByRole("link", { name: "Abyss locust" }).click();
    await expect(page).toHaveURL(/\/abyss-locusts$/);
    await expect(h1(page)).toHaveText("Abyss locusts");
    await expect(page.locator(".lookup__row")).toHaveCount(LOCUSTS);

    await page.goto("/trinkets/missing-poster");
    await expect(page.getByRole("region", { name: "What the game says" }).getByText("Golden and with Mom's Box")).toBeVisible();

    await page.goto("/characters/azazel");
    await expect(page.getByText("Massively increases the width of Azazel's Brimstone beam")).toBeVisible();
    await page.locator("dt").getByRole("link", { name: "Birthright" }).click();
    await expect(page).toHaveURL(/\/birthright$/);
    await expect(h1(page)).toHaveText("Birthright for every character");
    await expect(page.locator(".lookup__row")).toHaveCount(CHARACTERS);
  });

  test("a pool on an item page opens that pool's page, and the builder finds a room", async ({ page }) => {
    await page.goto("/items/brimstone");
    await page.getByRole("link", { name: "Devil Room" }).click();
    await expect(page).toHaveURL(/\/pools\/devil-room$/);
    await expect(h1(page)).toHaveText("Devil Room items");
    await expect(page).toHaveTitle("Devil Room Items: Binding of Isaac Repentance | isaac.toys");
    // The pool itself, then what Repentance+ adds to it.
    await expect(page.getByRole("list", { name: "Devil Room items" }).locator(".tile")).toHaveCount(inPool("devil"));
    await expect(page.getByRole("list", { name: "Also in this pool in Repentance+" }).locator(".tile")).toHaveCount(1);

    await page.goto("/transformations/guppy");
    await expect(h1(page)).toHaveText("Guppy");
    await expect(page.getByRole("list", { name: "Guppy" }).locator(".tile")).toHaveCount(8);

    await page.goto("/");
    await page.getByRole("combobox", { name: "Add an item or trinket" }).fill("angel room");
    await page.getByRole("option", { name: `See all ${inPool("angel")} on the Items page` }).click();
    await expect(page).toHaveURL(/\/items\?q=angel\+room$/);
    await expect(page.locator(".tile")).toHaveCount(inPool("angel"));
  });

  // dev plans/contracts/unlock-checklist.md: the checklist lives in this browser and the whole site reads it.
  test("a tick on the unlocks checklist shows on the item's page and clears its Locked mark in the builder", async ({ page }) => {
    const d6InPicker = async () => {
      await page.getByRole("combobox", { name: "Add an item or trinket" }).fill("the d6");
      return page.getByRole("option").filter({ hasText: "The D6" }).first();
    };
    await page.goto("/unlocks");
    await expect(h1(page)).toHaveText("Unlocks checklist");
    await expect(page).toHaveTitle(/Unlocks Checklist/);
    await page.getByRole("checkbox", { name: "Magdalene #1" }).check();
    await expect(page.locator(".unlocks__progress")).toHaveText(/^1 of \d+ ticked$/);

    await page.goto("/");
    await expect((await d6InPicker()).getByText("Locked")).toBeVisible();

    await page.goto("/unlocks#achievement-29");
    const row = page.locator("#achievement-29");
    await expect(row).toBeInViewport();
    await row.getByRole("checkbox", { name: "The D6 #29" }).check();

    await page.goto("/items/the-d6");
    await expect(page.getByText("Kill Isaac with Blue Baby (achievement 29)")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "I have this unlocked" })).toBeChecked();

    await page.goto("/");
    await expect((await d6InPicker()).getByText("Locked")).toHaveCount(0);
  });

  test("the synergy list shows every synergy in data/ and every Community one the site has", async ({ page, request }) => {
    // A fresh image (CI) has no Community synergies; a deployed site has the ones published since the last
    // weekly fold (decision 0008), which the list counts with the curated ones.
    const response = await request.get("/api/community");
    expect(response.ok()).toBe(true);
    const community = ((await response.json()) as { entries: unknown[] }).entries.length;
    await page.goto("/synergies");
    await expect(h1(page)).toHaveText("All Repentance synergies");
    await expect(page.getByText(`${SYNERGIES + community} synergies`, { exact: true })).toBeVisible();
  });

  // dev plans/contracts/this-looks-wrong.md. This never sends a report: the same test runs against live.
  test("a synergy can be reported: the dialog asks for what it needs, and Escape gives the focus back", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/reports")) sent.push(request.method());
    });
    await page.goto("/items/brimstone");
    const button = page.getByRole("button", { name: "This looks wrong: Brimstone + Tammy's Head" });
    await button.click();
    const dialog = page.getByRole("dialog", { name: "This looks wrong" });
    await expect(dialog.getByRole("radio")).toHaveCount(5);

    const send = dialog.getByRole("button", { name: "Send report" });
    await send.click();
    await expect(dialog.getByText("Pick the closest one.")).toBeVisible();
    await dialog.getByRole("radio", { name: "Something else" }).check();
    await send.click();
    await expect(dialog.getByText("Say what looks wrong, in a sentence or two.")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "What should it say?" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    expect(sent).toEqual([]);
  });

  test("the owner's inbox loads on its own, is never indexed, and asks for a sign-in or the set-up", async ({ page }) => {
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex");
    await expect(h1(page)).toHaveText("Synergy inbox");
    await expect(page).toHaveTitle("Synergy Inbox | isaac.toys");
    // Either the site has an admin set (Railway variables) or it explains how to set one; never the inbox itself.
    const signIn = page.getByRole("form", { name: "Sign in" });
    const setUp = page.getByRole("heading", { name: "The inbox isn’t set up on this site" });
    await expect(signIn.or(setUp)).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
    // A visitor's pages never load the inbox's code.
    await page.goto("/");
    const scripts = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name));
    expect(scripts.filter((name) => /AdminPage-[\w-]+\.js$/.test(name))).toEqual([]);
  });

  test("an address that leads nowhere is a real 404, and so is one in the wrong case", async ({ page, problems }) => {
    for (const path of ["/no-such-room", "/Items"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(h1(page)).toHaveText("This room is empty");
    }
    // Chrome reports the 404 document itself as a failed load; that one is the point of the test.
    const expected = problems.filter((p) => /status of 404/.test(p));
    expect(expected.length).toBeLessThanOrEqual(2);
    problems.splice(0, problems.length, ...problems.filter((p) => !expected.includes(p)));
  });
});

// dev plans/contracts/game-lines-and-lookups.md. The offline worker is off here: once it controls a page it
// answers the chunk from its store, and these tests are about what shows before the chunk arrives.
test.describe("the game's lines, before and after their chunk arrives", () => {
  test.use({ viewport: DESKTOP, colorScheme: "light", serviceWorkers: "block" });

  test("the Abyss locusts page lists every locust before the chunk arrives, and the filter narrows them", async ({ page }) => {
    const chunk = await holdDetails(page);
    const response = await page.goto("/abyss-locusts");
    expect(response?.status()).toBe(200);
    await expect(h1(page)).toHaveText("Abyss locusts");
    await expect(page).toHaveTitle("Every Abyss Locust: Binding of Isaac Repentance | isaac.toys");
    await chunk.asked;
    // The chunk is still held back: these rows came with the page.
    const rows = page.locator(".lookup__row");
    await expect(rows).toHaveCount(LOCUSTS);
    await expect(page.locator(".count")).toHaveText(`${LOCUSTS} items`);
    const before = [await rows.first().boundingBox(), await rows.nth(40).boundingBox()];

    const arrived = page.waitForResponse((r) => DETAILS_CHUNK.test(r.url()));
    chunk.release();
    expect((await arrived).ok()).toBe(true);
    await expect(rows).toHaveCount(LOCUSTS);
    expect([await rows.first().boundingBox(), await rows.nth(40).boundingBox()]).toEqual(before);

    await page.getByRole("searchbox", { name: "Search Abyss locusts" }).fill("brimstone");
    await expect(page.locator(".count")).toHaveText(new RegExp(`^\\d+ of ${LOCUSTS} items$`));
    expect(await rows.count()).toBeLessThan(20);
    const brimstone = rows.filter({ has: page.getByRole("link", { name: "Brimstone", exact: true }) });
    await expect(brimstone).toContainText(DETAILS.items["118"]!.abyss![0]!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // A row opens the item, and the item's label leads back to the list.
    await brimstone.getByRole("link", { name: "Brimstone", exact: true }).click();
    await expect(page).toHaveURL(/\/items\/brimstone$/);
    await page.getByRole("region", { name: "What the game says" }).getByRole("link", { name: "Abyss locust" }).click();
    await expect(page).toHaveURL(/\/abyss-locusts$/);
    await expect(rows).toHaveCount(LOCUSTS);
  });

  test("the wisp and Birthright pages answer with a row each, and link the item they are about", async ({ page }) => {
    const wisps = await page.goto("/book-of-virtues-wisps");
    expect(wisps?.status()).toBe(200);
    await expect(h1(page)).toHaveText("Book of Virtues wisps");
    await expect(page.locator(".lookup__row")).toHaveCount(WISPS);
    await expect(page.getByRole("link", { name: "More about Book of Virtues" })).toHaveAttribute("href", "/items/book-of-virtues");

    const birthright = await page.goto("/birthright");
    expect(birthright?.status()).toBe(200);
    await expect(page).toHaveTitle(`All ${CHARACTERS} Birthright Effects: Binding of Isaac | isaac.toys`);
    await expect(page.locator(".lookup__row")).toHaveCount(CHARACTERS);
    await page.getByRole("searchbox", { name: "Search Birthright for every character" }).fill("brimstone beam");
    await expect(page.locator(".lookup__row")).toHaveCount(1);
    await expect(page.locator(".lookup__row").getByRole("link", { name: "Azazel", exact: true })).toBeVisible();
    await expect(page.locator(".count")).toHaveText(`1 of ${CHARACTERS} characters`);
  });

  // dev plans/contracts/cards-runes-pills-pages.md
  test("the cards page has every card's lines before the chunk arrives, and the filter narrows them", async ({ page }) => {
    const chunk = await holdDetails(page);
    const response = await page.goto("/cards");
    expect(response?.status()).toBe(200);
    await expect(h1(page)).toHaveText("Cards and runes");
    await expect(page).toHaveTitle(`All ${CARDS} Cards and Runes: Binding of Isaac | isaac.toys`);
    await chunk.asked;
    // The chunk is still held back: these lines came with the page.
    const rows = page.locator(".lookup__row");
    await expect(rows).toHaveCount(CARDS);
    await expect(page.locator(".lookup__row:has(.game-lines li)")).toHaveCount(CARDS);
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(7);
    const last = rows.last();
    const before = await last.boundingBox();

    const arrived = page.waitForResponse((r) => DETAILS_CHUNK.test(r.url()));
    chunk.release();
    expect((await arrived).ok()).toBe(true);
    await expect(rows).toHaveCount(CARDS);
    expect(await last.boundingBox()).toEqual(before);

    await page.getByRole("searchbox", { name: "Search Cards and runes" }).fill("hagalaz");
    await expect(rows).toHaveCount(1);
    await expect(page.locator(".count")).toHaveText(`1 of ${CARDS} cards and runes`);
    await expect(rows).toContainText(DETAILS.cards["32"]!.lines![0]!);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Runes"]);
  });

  test("a card reached inside the app shows its lines, its picture and the way on", async ({ page }) => {
    await page.goto("/items/tarot-cloth");
    // The row on an item that changes cards, then a card, then another of its type.
    await page.locator(".facts").getByRole("link", { name: "Cards and runes" }).click();
    await expect(page).toHaveURL(/\/cards$/);
    await page.getByRole("link", { name: "XIV - Temperance", exact: true }).click();
    await expect(page).toHaveURL(/\/cards\/temperance$/);
    await expect(page).toHaveTitle("XIV - Temperance: Binding of Isaac Tarot Card | isaac.toys");
    const said = page.getByRole("region", { name: "What the game says" });
    await expect(said).toContainText(DETAILS.cards["15"]!.lines![0]!);
    await expect(said).toContainText("In Greed Mode");
    // The sheet the pictures are cut from is really served.
    const picture = page.locator('.entity__art .sprite[data-kind="own"]');
    await expect(picture).toHaveCSS("background-image", /\/assets\/own-[\w-]+\.webp/);
    const image = await picture.evaluate((element) => getComputedStyle(element).backgroundImage.slice(5, -2));
    expect((await page.request.get(image)).headers()["content-type"]).toBe("image/webp");
    await page.getByRole("region", { name: "More tarot cards" }).getByRole("link").first().click();
    await expect(page).not.toHaveURL(/temperance/);
    await expect(said).toBeVisible();
  });

  test("the pills page and a pill's page answer, and an unknown one is a real 404", async ({ page }) => {
    expect((await page.goto("/pills"))?.status()).toBe(200);
    await expect(page.locator(".lookup__row")).toHaveCount(PILLS);
    expect((await page.goto("/pills/range-down"))?.status()).toBe(200);
    await expect(page.getByRole("region", { name: "What the game says" })).toContainText("Horse pill");
    expect((await page.request.get("/pills/range-sideways")).status()).toBe(404);
    expect((await page.request.get("/cards/0-the-fool")).status()).toBe(404);
  });

  test("a builder nobody has touched never asks for the chunk; the box asks at its first focus", async ({ page }) => {
    const chunk = await holdDetails(page);
    await page.goto("/?i=118.38");
    await expect(results(page)).toHaveText("1 synergy");
    await page.waitForLoadState("networkidle");
    expect(chunk.count()).toBe(0);

    await page.getByRole("combobox", { name: "Add an item or trinket" }).focus();
    await chunk.asked;
    expect(chunk.count()).toBe(1);
    chunk.release();
  });

  test("a search reads what the game says, in the item list and in the builder's box", async ({ page }) => {
    // A Pony's name and short line say none of these words; its game lines do.
    await page.goto("/items");
    const arrived = page.waitForResponse((r) => DETAILS_CHUNK.test(r.url()));
    await page.getByRole("searchbox", { name: "Search items" }).fill("flight");
    expect((await arrived).ok()).toBe(true);
    await expect(page.locator(".tile").filter({ hasText: "A Pony" })).toHaveCount(1);

    await page.goto("/");
    const picker = page.getByRole("combobox", { name: "Add an item or trinket" });
    await picker.fill("invulnerable dashing");
    const pony = page.getByRole("option").filter({ hasText: "A Pony" });
    // The line that answered the search comes first in the row.
    await expect(pony.locator(".picker__effect")).toHaveText(
      /^Isaac is invulnerable and deals contact damage while dashing · Dash across the screen/,
    );
    await pony.click();
    await expect(page.getByRole("list", { name: "Your build" }).getByRole("link", { name: "A Pony" })).toBeVisible();
  });

  test("what each one does opens under the shelf with the game's lines, and closes", async ({ page }) => {
    const chunk = await holdDetails(page);
    await page.goto("/?i=118.38");
    await page.waitForLoadState("networkidle");
    expect(chunk.count()).toBe(0);
    await page.getByRole("button", { name: "What each one does" }).click();
    const list = page.getByRole("list", { name: "What each pickup does" });
    // Until the chunk arrives, each pickup's short line.
    await expect(list.locator(".build-words__row")).toHaveCount(2);
    await expect(list.getByText("Tears become blood laser, hits 9 times")).toBeVisible();
    chunk.release();
    await expect(list.getByText(DETAILS.items["118"]!.lines![0]!)).toBeVisible();
    await expect(list.getByText(DETAILS.items["38"]!.lines![0]!)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Hide what each one does" }).click();
    await expect(list).toBeHidden();
  });

  test("with a build and two choices remembered, nothing above the choices moves when the chunk arrives", async ({ page }) => {
    await page.addInitScript(() => {
      const picks = [38, 130].map((id) => ({ kind: "item", id }));
      sessionStorage.setItem("isaac-toys:choices:v1", JSON.stringify(picks));
    });
    const chunk = await holdDetails(page);
    await page.goto("/?i=118.105");
    await expect(page.locator(".choice")).toHaveCount(2);
    // The cards want the game's lines at once; until they arrive each shows its short line.
    await chunk.asked;
    const pony = page.getByRole("list", { name: "Your choices" }).getByRole("listitem", { name: "A Pony", exact: true });
    await expect(pony.getByRole("list", { name: "What the game says about A Pony" })).toHaveCount(0);
    const before = await builderBoxes(page);
    expect(before.every((box) => box !== null && box.height > 0)).toBe(true);

    chunk.release();
    await expect(pony.getByRole("list", { name: "What the game says about A Pony" }).getByRole("listitem")).toHaveCount(
      DETAILS.items["130"]!.lines!.length,
    );
    expect(await builderBoxes(page)).toEqual(before);
  });
});

// dev plans/contracts/strategies.md
test.describe("the strategies", () => {
  test.use({ viewport: DESKTOP, colorScheme: "light", serviceWorkers: "block" });

  test("the menu leads to every path and character, and a path's page to a character's", async ({ page }) => {
    await page.goto("/");
    await nav(page).getByRole("link", { name: "Strategies" }).click();
    await expect(h1(page)).toHaveText("Strategies");
    await expect(page.locator('main a[href^="/strategies/"]')).toHaveCount(CHARACTERS + 10);
    await page.getByRole("region", { name: "Pick a path" }).getByRole("link", { name: /^Mother/ }).click();
    await expect(page).toHaveURL(/\/strategies\/mother$/);
    await expect(h1(page)).toHaveText("How to beat Mother");
    const notes = page.locator(".strategy-note");
    await expect(notes).toHaveCount(CHARACTERS);
    await notes.getByRole("link", { name: "Azazel", exact: true }).click();
    await expect(page).toHaveTitle("How to Win as Azazel: Binding of Isaac Strategy | isaac.toys");
    await expect(notes).toHaveCount(10);
    await expect(page.locator(".strategy-card h3")).toHaveText(STRATEGIES.characters.azazel!.approaches.map((a) => a.name));

    // What a path unlocks opens the checklist at that achievement, clear of the header.
    await notes.filter({ hasText: STRATEGIES.characters.azazel!.paths.mother! }).getByRole("link", { name: "Devil's Crown" }).click();
    await expect(page).toHaveURL(/\/unlocks#achievement-\d+$/);
    const target = page.locator(new URL(page.url()).hash);
    await expect(target).toBeInViewport();
    const header = (await page.locator(".site-header").boundingBox())!;
    await expect.poll(async () => (await target.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  });

  for (const [path, count] of [["/strategies/azazel", 10], ["/strategies/mother", CHARACTERS]] as const) {
    test(`${path} has all its words before the chunk arrives, and nothing moves when it does`, async ({ page }) => {
      const chunk = await hold(page, STRATEGIES_CHUNK);
      expect((await page.goto(path))?.status()).toBe(200);
      await chunk.asked;
      const notes = page.locator(".strategy-note");
      await expect(notes).toHaveCount(count);
      const boxes = () => notes.evaluateAll((all) => all.map((n) => [n.getBoundingClientRect().top + scrollY, n.textContent]));
      const before = await boxes();
      const arrived = page.waitForResponse((r) => STRATEGIES_CHUNK.test(r.url()));
      chunk.release();
      expect((await arrived).ok()).toBe(true);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(await boxes()).toEqual(before);
    });
  }

  test("a character's page reached inside the app waits for the chunk, and the list never asks for it", async ({ page }) => {
    const chunk = await hold(page, STRATEGIES_CHUNK);
    await page.goto("/strategies");
    await expect(h1(page)).toHaveText("Strategies");
    await page.waitForLoadState("networkidle");
    expect(chunk.count()).toBe(0);
    await page.getByRole("link", { name: "Tainted Lost" }).click();
    await expect(page.getByRole("status")).toHaveText("Loading the strategy…");
    await chunk.asked;
    chunk.release();
    await expect(page.getByText(STRATEGIES.characters["tainted-lost"]!.short)).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
  });

  test("an address with no strategy is a real 404", async ({ page, problems }) => {
    expect((await page.goto("/strategies/the-void"))?.status()).toBe(404);
    await expect(h1(page)).toHaveText("This room is empty");
    problems.splice(0, problems.length, ...problems.filter((p) => !/status of 404/.test(p)));
  });
});

// dev plans/contracts/guides.md
test.describe("the guides", () => {
  test.use({ viewport: DESKTOP, colorScheme: "light", serviceWorkers: "block" });

  test("the strategies and the footer lead to all three, and each list to every page on it", async ({ page }) => {
    await page.goto("/strategies");
    const more = page.getByRole("region", { name: "More guides" });
    for (const [section, name] of [["rooms", "Rooms"], ["bosses", "Bosses"], ["challenges", "Challenges"]] as const) {
      await expect(more.locator(`a[href="/${section}"]`)).toBeVisible();
      await page.getByRole("navigation", { name: "More pages" }).getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${section}$`));
      await expect(h1(page)).toHaveText(name);
      const links = page.locator(`main a[href^="/${section}/"]`);
      await expect(links).toHaveCount(GUIDE_INDEX[section].length);
      await page.goBack();
    }
  });

  test("a boss leads on to the next page of its kind, and a challenge to what it unlocks", async ({ page }) => {
    await page.goto("/bosses");
    await page.locator('main a[href="/bosses/dogma"]').click();
    await expect(h1(page)).toHaveText("Dogma");
    await expect(page).toHaveTitle("Dogma Boss Guide: Binding of Isaac | isaac.toys");
    for (const line of GUIDES.bosses!.dogma!.parts.beat!) await expect(page.getByText(line)).toBeVisible();
    await page.getByRole("region", { name: "See also" }).getByRole("link", { name: "The Beast", exact: true }).click();
    await expect(h1(page)).toHaveText("The Beast");
    expect(await page.evaluate(() => scrollY)).toBe(0);

    await page.goto("/challenges/darkness-falls");
    await page.getByRole("link", { name: "Rune of Dagaz" }).click();
    await expect(page).toHaveURL(/\/unlocks#achievement-92$/);
    await expect(page.locator("#achievement-92")).toBeInViewport();
  });

  for (const path of ["/rooms/sacrifice-room", "/bosses/hush", "/challenges/pong"]) {
    test(`${path} has all its words before the chunk arrives, and nothing moves when it does`, async ({ page }) => {
      const chunk = await hold(page, GUIDES_CHUNK);
      expect((await page.goto(path))?.status()).toBe(200);
      await chunk.asked;
      const [, section, slug] = path.split("/");
      await expect(page.getByText(GUIDES[section!]![slug!]!.short)).toBeVisible();
      const parts = page.locator("main .section");
      const boxes = () => parts.evaluateAll((all) => all.map((n) => [n.getBoundingClientRect().top + scrollY, n.textContent]));
      const before = await boxes();
      expect(before.length).toBeGreaterThanOrEqual(4);
      const arrived = page.waitForResponse((r) => GUIDES_CHUNK.test(r.url()));
      chunk.release();
      expect((await arrived).ok()).toBe(true);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(await boxes()).toEqual(before);
    });
  }

  test("a list never asks for the guides, and a page reached from it waits for them", async ({ page }) => {
    const chunk = await hold(page, GUIDES_CHUNK);
    await page.goto("/rooms");
    await expect(h1(page)).toHaveText("Rooms");
    await page.waitForLoadState("networkidle");
    expect(chunk.count()).toBe(0);
    await page.locator('main a[href="/rooms/shop"]').click();
    await expect(page.getByRole("status")).toBeVisible();
    await chunk.asked;
    chunk.release();
    await expect(page.getByText(GUIDES.rooms!.shop!.short)).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
  });

  test("a boss's badge and health stand in the middle of its tile", async ({ page }) => {
    await page.goto("/bosses");
    const tiles = page.locator("main .tile");
    await expect(tiles).toHaveCount(GUIDE_INDEX.bosses.length);
    await expect(page.locator("main .guide-health")).toHaveCount(GUIDE_INDEX.bosses.filter((b) => b.health).length);
    // Its words are 14px at 144 across: any smaller than this and a phone can't show them.
    const badges = page.locator("main .boss-badge");
    await expect(badges).toHaveCount(GUIDE_INDEX.bosses.length);
    expect((await badges.first().boundingBox())!.width).toBeGreaterThanOrEqual(120);
    expect(await badges.first().evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth))).toBeGreaterThan(0);
    const off = await tiles.evaluateAll((all) => {
      const middle = (el: Element) => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2;
      const parts = (t: Element) => [...t.querySelectorAll(".boss-badge, .guide-health")];
      return all.filter((t) => parts(t).some((el) => Math.abs(middle(el) - middle(t)) > 1)).map((t) => t.textContent);
    });
    expect(off).toEqual([]);
  });

  test("the skip link still leads to the page's own content", async ({ page }) => {
    await page.goto("/rooms");
    // The link is the app's. A Tab pressed while the server's copy still stands is lost when the app replaces it.
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });

  test("an address with no guide is a real 404", async ({ page, problems }) => {
    expect((await page.goto("/bosses/nobody"))?.status()).toBe(404);
    await expect(h1(page)).toHaveText("This room is empty");
    problems.splice(0, problems.length, ...problems.filter((p) => !/status of 404/.test(p)));
  });
});

// dev plans/contracts/mods.md
test.describe("the mods", () => {
  test.use({ viewport: DESKTOP, colorScheme: "light" });

  test("the menu leads to the list, the list to a mod, and its button saves the zip under its version", async ({ page }) => {
    await page.goto("/");
    await nav(page).getByRole("link", { name: "Mods", exact: true }).click();
    await expect(h1(page)).toHaveText("Mods");
    await expect(page.locator('main a[href^="/mods/"]')).toHaveCount(MODS.length);
    // A picture that failed to load has no width.
    await expect
      .poll(() => page.locator("main .tile img").evaluateAll((all) => all.map((img) => (img as HTMLImageElement).naturalWidth)))
      .toEqual(MODS.map(() => 64));

    const ready = MODS.filter((mod) => mod.size !== undefined);
    expect(ready.length).toBeGreaterThan(0);
    for (const { slug, name, version, size } of ready) {
      await page.goto("/mods");
      await page.locator(`main a[href="/mods/${slug}"]`).click();
      await expect(h1(page)).toHaveText(name);
      const saving = page.waitForEvent("download");
      await page.getByRole("link", { name: `Download ${name}` }).click();
      const saved = await saving;
      expect(saved.suggestedFilename()).toBe(`${slug}-${version}.zip`);
      const bytes = readFileSync(await saved.path());
      expect(bytes.length).toBe(size);
      expect(bytes.subarray(0, 2).toString()).toBe("PK");
      // The page is still there: a download is not a visit.
      await expect(page).toHaveURL(new RegExp(`/mods/${slug}$`));
    }
  });

  test("a mod in testing says so, and has nothing to download", async ({ page, request }) => {
    for (const { slug } of MODS.filter((mod) => mod.size === undefined)) {
      await page.goto(`/mods/${slug}`);
      await expect(page.getByText("In testing", { exact: true })).toBeVisible();
      await expect(page.locator('main a[href^="/downloads/"]')).toHaveCount(0);
      expect((await request.get(`/downloads/${slug}.zip`)).status()).toBe(404);
    }
  });

  test("a page has all its words before the chunk arrives, and nothing moves when it does", async ({ page }) => {
    const chunk = await hold(page, MODS_CHUNK);
    await page.goto("/mods/pawn-shop");
    await chunk.asked;
    await expect(page.getByText(MOD_TEXTS["pawn-shop"]!.short)).toBeVisible();
    const boxes = () =>
      page.locator("main .section").evaluateAll((all) => all.map((n) => [n.getBoundingClientRect().top + scrollY, n.textContent]));
    const before = await boxes();
    expect(before.length).toBeGreaterThanOrEqual(6);
    const arrived = page.waitForResponse((r) => MODS_CHUNK.test(r.url()));
    chunk.release();
    expect((await arrived).ok()).toBe(true);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await boxes()).toEqual(before);
  });

  test("an address with no mod is a real 404", async ({ page, problems }) => {
    expect((await page.goto("/mods/forger"))?.status()).toBe(404);
    await expect(h1(page)).toHaveText("This room is empty");
    problems.splice(0, problems.length, ...problems.filter((p) => !/status of 404/.test(p)));
  });
});

// dev plans/contracts/layout-polish.md, sections 2 and 3
for (const [name, viewport] of [["desktop", DESKTOP], ["phone", PHONE]] as const) {
  test.describe(`the layout, ${name}`, () => {
    test.use({ viewport });

    test("every page divides its parts the same way: a rule, with the same space above it as below", async ({ page }) => {
      const spaces = new Map<string, string[]>();
      for (const path of [
        "/", "/?i=118.38", "/items/the-bible", "/trinkets/swallowed-penny", "/characters/cain", "/cards/temperance",
        "/cards", "/unlocks", "/about", "/strategies", "/strategies/azazel", "/strategies/the-beast",
        "/rooms", "/rooms/sacrifice-room", "/bosses", "/bosses/seven-deadly-sins", "/challenges", "/challenges/pong",
        "/mods/pawn-shop", "/mods/loan-shark",
      ]) {
        await page.goto(path);
        const parts = page.locator(".page > * + :is(.section, .page)");
        await expect(parts.first(), path).toBeVisible();
        const found = await parts.evaluateAll((all) =>
          all.map((part) => {
            const style = getComputedStyle(part);
            const above = part.getBoundingClientRect().top - part.previousElementSibling!.getBoundingClientRect().bottom;
            return [style.borderTopStyle, style.borderTopWidth, Math.round(above), Math.round(parseFloat(style.paddingTop))].join(" ");
          }),
        );
        for (const space of found) spaces.set(space, [...(spaces.get(space) ?? []), path]);
      }
      expect([...spaces.keys()], JSON.stringify([...spaces])).toHaveLength(1);
      const [style, width, above, below] = [...spaces.keys()][0]!.split(" ");
      expect([style, width]).toEqual(["solid", "2px"]);
      expect(Number(above)).toBeGreaterThanOrEqual(24);
      expect(below).toBe(above);
    });
  });
}

test("the Abyss locust and the wisp have pictures of their own beside them", async ({ page }) => {
  await page.goto("/items/the-bible");
  const notes = page.locator(".game-note");
  await expect(notes).toHaveCount(2);
  const cells = [];
  for (const label of ["Abyss locust", "Book of Virtues wisp"]) {
    const note = notes.filter({ has: page.getByRole("link", { name: label }) });
    const picture = note.locator(".game-note__picture .sprite");
    const [chip, words] = [(await picture.boundingBox())!, (await note.locator("dd").boundingBox())!];
    expect(chip.x + chip.width, label).toBeLessThan(words.x);
    // The picture's own cell is on the sheet the server sends, and it has something drawn in it.
    cells.push(
      await picture.evaluate(async (el) => {
        const style = getComputedStyle(el);
        const image = new Image();
        image.src = /url\("(.+?)"\)/.exec(style.backgroundImage)![1]!;
        await image.decode();
        const cell = Number(style.getPropertyValue("--sprite-x"));
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 32;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, -cell * 32, 0);
        const inked = context.getImageData(0, 0, 32, 32).data.filter((v, i) => i % 4 === 3 && v > 0).length;
        return { cell, inked: inked > 100 };
      }),
    );
  }
  expect(cells.map(({ inked }) => inked)).toEqual([true, true]);
  expect(cells[0]!.cell).not.toBe(cells[1]!.cell);
});

test.describe("phone", () => {
  test.use({ viewport: PHONE, colorScheme: "dark" });

  test("the header keeps the switch beside the wordmark, and a light choice overrides a dark system", async ({ page }) => {
    await page.goto("/items");
    await expect(h1(page)).toHaveText("All Repentance items");
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    const mark = await box(".wordmark");
    const toggle = await box(".theme-toggle");
    const navBox = await box(".site-nav");
    expect(Math.abs(mark.y + mark.height / 2 - (toggle.y + toggle.height / 2))).toBeLessThan(12);
    expect(toggle.x + toggle.width).toBeGreaterThan(PHONE.width - 40);
    expect(navBox.y).toBeGreaterThanOrEqual(toggle.y + toggle.height - 1);
    expect(toggle.width).toBeGreaterThanOrEqual(44);
    expect(toggle.height).toBeGreaterThanOrEqual(44);

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    expect(await theme(page)).toBe("light");
  });

  test("the header shows all seven pages on a phone, four over three, each a full-size target", async ({ page }) => {
    for (const width of [320, 360, PHONE.width]) {
      await page.setViewportSize({ width, height: PHONE.height });
      await page.goto("/items");
      const links = await nav(page).getByRole("link").all();
      expect(links).toHaveLength(7);
      const rows: number[] = [];
      for (const link of links) {
        const box = (await link.boundingBox())!;
        rows.push(Math.round(box.y));
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      const [first, second] = [rows[0]!, rows[4]!];
      expect(second).toBeGreaterThan(first);
      expect(rows).toEqual([first, first, first, first, second, second, second]);
    }
  });

  test("the menu is one row with nothing cut off at each width where the header changes shape", async ({ page }) => {
    // Either side of 45rem (two rows of links below it) and of 64rem (the menu under the wordmark below it).
    for (const width of [720, 768, 1023, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/items");
      await expect(nav(page).getByRole("link")).toHaveCount(7);
      const { rows, hidden } = await nav(page).evaluate((menu) => ({
        rows: new Set([...menu.querySelectorAll("a")].map((link) => Math.round(link.getBoundingClientRect().y))).size,
        hidden: menu.scrollWidth - menu.clientWidth,
      }));
      expect({ width, rows, hidden }).toEqual({ width, rows: 1, hidden: 0 });
    }
  });

  test("the menu stays as the page scrolls; the wordmark's row leaves, and comes back for the keyboard", async ({ page }) => {
    await page.goto("/items");
    const top = async (selector: string) => (await page.locator(selector).first().boundingBox())!.y;
    const bottom = async (selector: string) => {
      const box = (await page.locator(selector).first().boundingBox())!;
      return box.y + box.height;
    };
    await expect(h1(page)).toBeVisible();
    expect(await top(".wordmark")).toBeGreaterThanOrEqual(0);
    await page.evaluate(() => scrollTo(0, 1200));
    // The logo's sticker may peek a few pixels over the edge; its row is gone and every link is in view.
    await expect.poll(() => bottom(".theme-toggle")).toBeLessThanOrEqual(0);
    expect(await top(".site-nav__link")).toBeGreaterThanOrEqual(0);
    expect(await bottom(".site-header")).toBeLessThanOrEqual(110);
    await page.keyboard.press("Tab");
    for (let i = 0; i < 4 && !(await page.evaluate(() => document.activeElement?.matches(".wordmark"))); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(page.locator(".wordmark")).toBeFocused();
    await expect.poll(() => top(".wordmark")).toBeGreaterThanOrEqual(0);
  });

  test("no sideways scroll at phone width with four choices on the builder", async ({ page }) => {
    await page.addInitScript(() => {
      const picks = [38, 25, 1, 22].map((id) => ({ kind: "item", id }));
      sessionStorage.setItem("isaac-toys:choices:v1", JSON.stringify(picks));
    });
    await page.goto("/?i=118");
    await expect(page.locator(".choice")).toHaveCount(4);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(PHONE.width);
  });

  // dev plans/contracts/game-lines-and-lookups.md: long lines wrap; nothing pushes the page sideways.
  test("the locust list and the list under the shelf fit a phone", async ({ page }) => {
    const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    await page.goto("/abyss-locusts");
    await expect(page.locator(".lookup__row")).toHaveCount(LOCUSTS);
    expect(await scrollWidth()).toBeLessThanOrEqual(PHONE.width);

    // Book of Virtues has five long lines of its own.
    await page.goto("/?i=118.584");
    await page.getByRole("button", { name: "What each one does" }).click();
    const list = page.getByRole("list", { name: "What each pickup does" });
    await expect(list.getByText(DETAILS.items["584"]!.lines![0]!)).toBeVisible();
    expect(await scrollWidth()).toBeLessThanOrEqual(PHONE.width);
  });

  // dev plans/contracts/cards-runes-pills-pages.md: the longest names and lines wrap.
  test("the cards, the pills and a page of each fit a phone", async ({ page }) => {
    for (const path of ["/cards", "/cards/get-out-of-jail-free-card", "/pills", "/pills/feels-like-im-walking-on-sunshine"]) {
      expect((await page.goto(path))?.status(), path).toBe(200);
      await expect(page.locator(".game-lines li, .entity").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(PHONE.width);
    }
  });

  test("the report dialog fits a phone, and every reason is a full-size target", async ({ page }) => {
    await page.goto("/?i=118.38");
    await page.getByRole("button", { name: /^This looks wrong/ }).click();
    const dialog = page.getByRole("dialog", { name: "This looks wrong" });
    await expect(dialog).toBeVisible();
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width);
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    for (const reason of await dialog.locator("label:has(input[type=radio])").all()) {
      expect((await reason.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  for (const path of ["/", "/?i=118.38", "/items/brimstone", "/synergies", "/unlocks", "/about", "/admin", "/strategies", "/strategies/tainted-magdalene", "/strategies/the-beast", "/rooms", "/rooms/sacrifice-room", "/bosses", "/bosses/seven-deadly-sins", "/challenges/darkness-falls", "/mods", "/mods/pawn-shop", "/mods/loan-shark"]) {
    test(`no sideways scroll at phone width on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(h1(page)).toBeVisible();
      await expect(page.getByRole("contentinfo").getByRole("link", { name: "CarbonDSP" })).toBeVisible();
      await expectBrandmark(page, 80);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(PHONE.width);
    });
  }
});
