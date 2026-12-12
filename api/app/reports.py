"""Reports visitors send about a live synergy: "This looks wrong" (decision 0008, point 11).

A report changes nothing by itself. Its words are shown to the signed-in owner at /admin and go nowhere
else: never to the model, the wiki check, a log line, a public page, the export or the weekly backup.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field

from .gamedata import GameData
from .settings import Settings
from .store import LimitReached, Report, Store
from .submissions import MAX_URL, check_url, plain_text
from .web import problem

log = logging.getLogger("isaac_toys.reports")

MAX_DETAILS = 600
SITE_KEY = "report:*"

# What each one says to a visitor and to the owner is in web/src/api/reports.ts.
Reason = Literal["no_effect", "repentance_plus", "too_high", "too_low", "other"]


class ReportRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    synergy_id: str = Field(alias="synergyId", max_length=200)
    reason: Reason
    # Bounded generously here so an overlong text gets a sentence back, not a schema error.
    details: str = Field(default="", max_length=4 * MAX_DETAILS)
    source_url: str | None = Field(default=None, alias="sourceUrl", max_length=4 * MAX_URL)
    # A field people never see. A bot that fills every box fills this one too.
    website: str = Field(default="", max_length=500)


def routes(
    settings: Settings,
    view: Callable[[], GameData],
    store: Store,
    visitor_of: Callable[[Request], str],
) -> APIRouter:
    """`view` is the list the site shows now, Community synergies included."""
    router = APIRouter(prefix="/api/reports")

    @router.post("")
    def report(body: ReportRequest, request: Request) -> dict[str, object]:
        if body.website.strip():
            log.info("honeypot filled: report dropped")
            return {"received": True}
        # The browser names a synergy; what it is and what it says are read from the list, never from the request.
        synergy = next((s for s in view().synergies if s.id == body.synergy_id), None)
        if synergy is None:
            raise problem(404, "not_listed")
        details = plain_text(body.details)
        if len(details) > MAX_DETAILS:
            raise problem(422, "invalid", f"Keep it to {MAX_DETAILS} characters.")
        if body.reason == "other" and not details:
            raise problem(422, "invalid", "Say what looks wrong.")
        entry = Report(
            synergy_id=synergy.id,
            item_ids=tuple(sorted(synergy.item_ids)),
            trinket_ids=tuple(sorted(synergy.trinket_ids)),
            characters=tuple(sorted(synergy.character_slugs)),
            rating=synergy.rating,
            description=synergy.description,
            reason=body.reason,
            details=details or None,
            source_url=check_url(body.source_url),
        )
        visitor = visitor_of(request)
        try:
            repeat = store.report(
                entry,
                visitor,
                counter=f"report:{visitor}",
                per_visitor=settings.reports_per_visitor_per_day,
                site_key=SITE_KEY,
                site=settings.reports_site_per_day,
            )
        except LimitReached as refused:
            raise problem(429, "reports_limited") from refused
        return {"received": True, "duplicate": repeat}

    return router
