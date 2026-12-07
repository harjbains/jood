"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Users,
} from "lucide-react";
import { formatEventTimeRange } from "@/lib/date-utils";
import type { Adult, JoodEvent, OverlapConflict } from "@/types/calendar";

interface ConflictBannerProps {
  conflicts: OverlapConflict[];
  adultsById: Map<string, Adult>;
  onSelectEvent: (event: JoodEvent) => void;
}

export function ConflictBanner({
  conflicts,
  adultsById,
  onSelectEvent,
}: ConflictBannerProps) {
  const [expanded, setExpanded] = useState(true);

  if (conflicts.length === 0) {
    return (
      <div
        role="status"
        data-testid="conflict-status-clear"
        className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-sm text-emerald-900"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        <span className="font-medium">All clear</span>
        <span className="text-emerald-700">
          — no overlapping commitments detected.
        </span>
      </div>
    );
  }

  const sameAdultCount = conflicts.filter(
    (c) => c.severity === "same_adult"
  ).length;
  const bothAdultsCount = conflicts.filter(
    (c) => c.severity === "both_adults"
  ).length;

  const hasCritical = sameAdultCount > 0;

  return (
    <section
      aria-label="Overlapping commitments"
      data-testid="conflict-banner"
      className={`overflow-hidden rounded-xl border shadow-xs transition-colors ${
        hasCritical
          ? "border-red-200 bg-red-50/70"
          : "border-amber-200 bg-amber-50/75"
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-black/[0.02] transition-colors"
        aria-expanded={expanded}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              hasCritical
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </span>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span
              className={`font-semibold ${
                hasCritical ? "text-red-900" : "text-amber-950"
              }`}
            >
              {conflicts.length}{" "}
              {conflicts.length === 1
                ? "overlapping commitment"
                : "overlapping commitments"}{" "}
              detected
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {sameAdultCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {sameAdultCount} double-booked
                </span>
              )}
              {bothAdultsCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {bothAdultsCount} both adults busy
                </span>
              )}
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 shrink-0">
          {expanded ? "Hide" : "Review"}
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-black/5 bg-white/80 px-4 py-3">
          <ul className="space-y-2">
            {conflicts.map((conflict) => {
              const adultA = adultsById.get(conflict.eventA.adultId);
              const adultB = adultsById.get(conflict.eventB.adultId);
              const isSameAdult = conflict.severity === "same_adult";

              return (
                <li
                  key={conflict.id}
                  data-testid="conflict-item"
                  className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between ${
                    isSameAdult
                      ? "border-red-200/90 bg-red-50/40"
                      : "border-amber-200/90 bg-amber-50/40"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          isSameAdult
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {isSameAdult ? (
                          <>
                            <AlertTriangle className="h-3 w-3" />
                            Double-booked ({adultA?.displayName ?? "Adult"})
                          </>
                        ) : (
                          <>
                            <Users className="h-3 w-3" />
                            Both adults busy
                          </>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <Clock className="h-3 w-3" />
                        Overlap:{" "}
                        {formatEventTimeRange(
                          conflict.overlapStart,
                          conflict.overlapEnd
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(conflict.eventA)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-50 transition-colors"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: adultA?.colorHex ?? "#64748b" }}
                        />
                        <span>{adultA?.displayName}:</span>
                        <span className="font-semibold">
                          {conflict.eventA.title}
                        </span>
                      </button>

                      <span className="text-xs font-medium text-slate-400">
                        overlaps
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectEvent(conflict.eventB)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-50 transition-colors"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: adultB?.colorHex ?? "#64748b" }}
                        />
                        <span>{adultB?.displayName}:</span>
                        <span className="font-semibold">
                          {conflict.eventB.title}
                        </span>
                      </button>
                    </div>
                  </div>

                  <span className="text-[11px] text-slate-500 shrink-0">
                    Click either event to resolve
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
