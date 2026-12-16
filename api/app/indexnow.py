"""Tells the search engines that share IndexNow (Bing among them) which pages exist.

    python -m app.indexnow https://isaac.toys          # read the live sitemap and say what would be sent
    python -m app.indexnow https://isaac.toys --send   # send it

Bing's crawler had not asked for one page in the site's first three weeks (dev plans/seo-2026-12-16.md), though
the sitemap was given to it by hand. Google does not use IndexNow; it reads the sitemap.

It sends this site's own public addresses and nothing else. Protocol: https://www.indexnow.org/documentation
(read 2026-12-16): one POST holds up to 10,000 addresses, and the key is proven by a file on the site.
"""

from __future__ import annotations

import argparse
import re
import sys
from urllib.parse import urlparse

import httpx

# Not a secret: the protocol has the site publish it at /<key>.txt, which is all that it proves.
KEY = "7b99724eabe9ed6088c34fed065ede15"
ENDPOINT = "https://www.bing.com/indexnow"
MOST = 10_000


def main(argv: list[str] | None = None, transport: httpx.BaseTransport | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.indexnow", description="Send the live sitemap to IndexNow.")
    parser.add_argument("site", help="https://isaac.toys")
    parser.add_argument("--send", action="store_true", help="really send it; without this, only say what would go")
    options = parser.parse_args(argv)
    site = options.site.rstrip("/")

    with httpx.Client(transport=transport, timeout=30) as http:
        sitemap = http.get(f"{site}/sitemap.xml").raise_for_status().text
        urls = re.findall(r"<loc>([^<]+)</loc>", sitemap)
        if not 0 < len(urls) <= MOST or any(not url.startswith(site + "/") for url in urls):
            print(f"{site}/sitemap.xml lists {len(urls)} pages, or pages of another site: nothing sent")
            return 1
        print(f"{len(urls)} pages in {site}/sitemap.xml, from {urls[0]} to {urls[-1]}")
        if not options.send:
            print("Dry run: nothing sent. Add --send to send them.")
            return 0

        # An engine refuses a key it cannot read back, so look first.
        key_file = f"{site}/{KEY}.txt"
        proof = http.get(key_file)
        if proof.status_code != 200 or proof.text.strip() != KEY:
            print(f"{key_file} does not hold the key (status {proof.status_code}): nothing sent")
            return 1
        answer = http.post(
            ENDPOINT, json={"host": urlparse(site).netloc, "key": KEY, "keyLocation": key_file, "urlList": urls}
        )
    accepted = answer.status_code in (200, 202)  # 202: taken, the key still to be checked
    print(f"{ENDPOINT} answered {answer.status_code}: {'accepted' if accepted else 'refused'}")
    if not accepted and answer.text.strip():
        print(f"It said: {answer.text.strip()[:500]}")
    return 0 if accepted else 1


if __name__ == "__main__":
    sys.exit(main())
