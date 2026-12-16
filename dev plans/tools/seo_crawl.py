"""Crawl every sitemap URL of a site as a non-JS crawler sees it and report on-page SEO facts.
Usage: crawl.py <base> <out.json> [concurrency]"""
import concurrent.futures as cf
import collections
import gzip
import html.parser
import json
import re
import statistics
import sys
import time
import urllib.error
import urllib.request

BASE = sys.argv[1].rstrip("/")
OUT = sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 4
UA = "Mozilla/5.0 (compatible; site-owner-audit/1.0)"


class P(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""; self.meta = {}; self.canon = None; self.heads = []; self.links = []
        self.ld = []; self.text = []; self.imgs = 0; self._cap = None; self._buf = ""; self._skip = 0
        self.inmain = False; self.main = []

    def handle_starttag(self, t, a):
        a = dict(a)
        if t == "title": self._cap = "title"; self._buf = ""
        elif t == "meta":
            k = a.get("name") or a.get("property")
            if k: self.meta[k] = a.get("content", "")
        elif t == "link" and a.get("rel") == "canonical": self.canon = a.get("href")
        elif t in ("h1", "h2", "h3", "h4"): self._cap = t; self._buf = ""
        elif t == "a" and a.get("href"): self.links.append(a["href"])
        elif t == "script":
            self._skip += 1
            if a.get("type") == "application/ld+json": self._cap = "ld"; self._buf = ""
        elif t == "main": self.inmain = True
        elif t == "img": self.imgs += 1

    def handle_endtag(self, t):
        if t == "title" and self._cap == "title": self.title = self._buf; self._cap = None
        elif t in ("h1", "h2", "h3", "h4") and self._cap == t: self.heads.append((t, self._buf.strip())); self._cap = None
        elif t == "script":
            self._skip -= 1
            if self._cap == "ld": self.ld.append(self._buf); self._cap = None
        elif t == "main": self.inmain = False

    def handle_data(self, d):
        if self._cap: self._buf += d
        if self.inmain and not self._skip: self.main.append(d)


def get(url):
    r = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
    t = time.perf_counter()
    try:
        with urllib.request.urlopen(r, timeout=40) as resp:
            ttfb = time.perf_counter() - t
            body = resp.read(); status = resp.status; hdr = dict(resp.headers)
    except urllib.error.HTTPError as e:
        ttfb = time.perf_counter() - t; body = e.read(); status = e.code; hdr = dict(e.headers)
    wire = len(body)
    if hdr.get("content-encoding", hdr.get("Content-Encoding")) == "gzip": body = gzip.decompress(body)
    return status, hdr, body.decode("utf-8", "replace"), ttfb, wire


def page(url):
    s, h, b, ttfb, wire = get(url)
    p = P(); p.feed(b)
    ld_types, bad = [], 0
    for x in p.ld:
        try: ld_types.append(json.loads(x).get("@type"))
        except Exception: bad += 1
    return {"url": url, "status": s, "title": p.title, "desc": p.meta.get("description", ""), "canon": p.canon,
            "robots": p.meta.get("robots"), "og": {k: v for k, v in p.meta.items() if k.startswith(("og:", "twitter:"))},
            "heads": p.heads, "links": sorted(set(p.links)), "nlinks": len(p.links), "ld": ld_types, "ldbad": bad,
            "words": len(re.findall(r"\w[\w'’-]*", " ".join(p.main))), "ttfb": round(ttfb, 3), "wire": wire, "bytes": len(b),
            "imgs": p.imgs}


if __name__ == "__main__":
    s, _, sm, _, _ = get(BASE + "/sitemap.xml")
    urls = re.findall(r"<loc>([^<]+)</loc>", sm)
    live = [re.sub(r"^https?://[^/]+", BASE, u) for u in urls]
    with cf.ThreadPoolExecutor(N) as ex: rows = list(ex.map(page, live))
    json.dump({"urls": urls, "rows": rows}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print("sitemap", s, len(urls), "statuses", collections.Counter(r["status"] for r in rows))

    def sec(u):
        x = re.sub(r"^https?://[^/]+", "", u).strip("/").split("/")
        return (x[0] or "home") + ("/*" if len(x) > 1 else "")
    g = collections.defaultdict(list)
    for r in rows: g[sec(r["url"])].append(r)
    print(f"{'section':20}{'n':>5}{'words med':>10}{'<100w':>7}{'title>60':>9}{'title<30':>9}{'desc<110':>9}{'desc>160':>9}{'links med':>10}{'ttfb med':>9}{'bytes med':>10}")
    for k, v in g.items():
        w = [r["words"] for r in v]
        print(f"{k:20}{len(v):>5}{statistics.median(w):>10}{sum(x<100 for x in w):>7}{sum(len(r['title'])>60 for r in v):>9}{sum(len(r['title'])<30 for r in v):>9}"
              f"{sum(len(r['desc'])<110 for r in v):>9}{sum(len(r['desc'])>160 for r in v):>9}{statistics.median(r['nlinks'] for r in v):>10}{statistics.median(r['ttfb'] for r in v):>9}{statistics.median(r['bytes'] for r in v):>10}")
    for f in ("title", "desc"):
        c = collections.Counter(r[f] for r in rows); d = [(k, n) for k, n in c.items() if n > 1]
        print("dup", f, len(d), d[:5])
    print("no canonical / mismatch", sum(not r["canon"] for r in rows), sum(re.sub(r"^https?://[^/]+", "", r["canon"] or "") != re.sub(r"^https?://[^/]+", "", r["url"]) for r in rows))
    print("h1 != 1", [r["url"] for r in rows if sum(t == "h1" for t, _ in r["heads"]) != 1][:5])
    def skips(h):
        lv = [int(t[1]) for t, _ in h]; return any(b - a > 1 for a, b in zip(lv, lv[1:]))
    print("skips", sum(skips(r["heads"]) for r in rows), "bad ld", sum(r["ldbad"] for r in rows), collections.Counter(str(r["ld"]) for r in rows))
    inl = collections.Counter(); have = {re.sub(r"^https?://[^/]+", "", u) for u in urls}
    for r in rows:
        me = re.sub(r"^https?://[^/]+", "", r["url"])
        for l in r["links"]:
            if l.startswith("/") and l.split("?")[0].split("#")[0] != me: inl[l.split("?")[0].split("#")[0] or "/"] += 1
    print("orphans", sorted(have - set(inl))[:20], "broken internal", sorted(x for x in inl if x not in have)[:20])
    few = [u for u in have if inl[u] <= 1]; print("inlinks<=1", len(few), few[:10])
    print("ttfb p50/p95/max", sorted(r["ttfb"] for r in rows)[len(rows)//2], sorted(r["ttfb"] for r in rows)[int(len(rows)*.95)], max(r["ttfb"] for r in rows))
    print("biggest", [(r["url"], r["bytes"], r["wire"]) for r in sorted(rows, key=lambda r: -r["bytes"])[:6]])
