import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BAND_RANGE,
  EFFORT_SCALE,
  EXPOSURE_SCALE,
  IMPACT_SCALE,
  LEVEL_ORDER,
  OVERRIDE_REASON_LABEL,
  URGENCY_SCALE,
  WEIGHTS,
  formulaRaw,
  formulaScore,
  levelForScore,
  type Scale,
} from "@/lib/scoring";
import { priorityMeta } from "@/lib/ui";
import { Card, CardHeader, LevelBadge } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Methodology" };

type ScaleRow = { score: Scale; label: string; meaning: string };

function ScaleTable({ rows, caption }: { rows: ScaleRow[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-left text-[14px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-[13px] text-mute">
            <th scope="col" className="w-14 py-2 pr-3 font-medium">Score</th>
            <th scope="col" className="w-32 py-2 pr-3 font-medium">Level</th>
            <th scope="col" className="py-2 font-medium">What it means</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.score}>
              <td className="py-2.5 pr-3 font-semibold tabular-nums text-ink">{r.score}</td>
              <td className="py-2.5 pr-3 font-medium text-ink-2">{r.label}</td>
              <td className="py-2.5 text-slate">{r.meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card label={title}>
      <CardHeader title={title} description={description} />
      <div className="space-y-4 px-5 pb-5 pt-4 text-[14px] leading-relaxed text-slate">{children}</div>
    </Card>
  );
}

function Dimension({
  name,
  weight,
  question,
  rows,
  note,
}: {
  name: string;
  weight: number;
  question: string;
  rows: ScaleRow[];
  note?: string;
}) {
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-ink">{name}</h3>
        <p className="text-[13px] font-semibold text-sonar-ink">Weight {Math.round(weight * 100)}%</p>
      </div>
      <p className="mt-1 text-[14px] text-slate">{question}</p>
      <div className="mt-3">
        <ScaleTable rows={rows} caption={`${name} scale`} />
      </div>
      {note ? <p className="mt-3 text-[13px] text-mute">{note}</p> : null}
    </div>
  );
}

export default function Page() {
  // The worked example is calculated by the same functions the app uses.
  const ex = { impact: 4, urgency: 2, exposure: 3 };
  const exRaw = formulaRaw(ex.impact, ex.urgency, ex.exposure);
  const exScore = formulaScore(ex.impact, ex.urgency, ex.exposure);
  const exLevel = levelForScore(exScore);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Methodology</h1>
        <p className="mt-0.5 max-w-2xl text-[14px] text-slate">
          How every change gets its priority score, in plain language. The same rules drive every page.
        </p>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 lg:mx-0">
        <Block title="What risk scoring means">
          <p>
            Each API change gets a <strong className="text-ink">priority score from 0 to 100</strong>. It answers one
            question: <em>how much attention does this change need from us, and how soon?</em> The score is used to put
            changes in order, so the most important work comes first.
          </p>
          <p>
            Three things go into the score: how bad the consequences could be (<strong className="text-ink">Impact</strong>
            ), how soon action is needed (<strong className="text-ink">Urgency</strong>) and how widely it could spread (
            <strong className="text-ink">Exposure</strong>). Each is rated from 1 to 5, and each has a weight.
          </p>
        </Block>

        <Block title="Where the records come from" description="Every change links back to the vendor's own documentation.">
          <p>
            Records come only from official sources: vendor changelogs, deprecation schedules, migration guides and API
            documentation from Amazon, Shopify and eBay. Blogs, forums and third-party summaries are not used as evidence.
            Each change lists its sources, how each page was checked, and the date it was last verified.
          </p>
          <p>Every change keeps three kinds of information apart:</p>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {[
              ["From official sources", "Dates, affected methods, who is affected and the vendor’s migration guidance, as the source states them."],
              ["Change Radar analysis", "Potential business impact, affected workflows, recommended action, the Impact, Exposure and Effort ratings, and confidence. This is our judgement, not a vendor statement."],
              ["Not confirmed", "Anything we could not verify, such as whether a removal really took effect, or a deadline the vendor has not published."],
            ].map(([name, text]) => (
              <li key={name} className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3">
                <span className="w-44 shrink-0 font-semibold text-ink">{name}</span>
                <span className="min-w-0 flex-1">{text}</span>
              </li>
            ))}
          </ul>
          <p>
            <strong className="text-ink">Dates.</strong> A deadline is only ever a date a vendor published. If a vendor moved a
            date, the earlier dates are kept as history. If the sources disagree with each other, the change is left out until
            the conflict is resolved. A removal date that has passed is not treated as proof that the removal happened.
          </p>
          <p>
            <strong className="text-ink">No customer data.</strong> Nothing here is measured from a real integration, so no
            revenue, failed-order or other business results are shown.
          </p>
        </Block>

        <Block title="The three dimensions" description="Each is rated 1 to 5. Higher means more concern.">
          <Dimension
            name="Impact"
            weight={WEIGHTS.impact}
            question="How severe are the consequences if the change is not handled?"
            rows={IMPACT_SCALE}
          />
          <Dimension
            name="Urgency"
            weight={WEIGHTS.urgency}
            question="How soon does action have to happen? Calculated from the deadline, never typed in by hand."
            rows={URGENCY_SCALE}
            note="If there is no deadline, urgency is shown as Unknown. See “Unknown deadlines” below."
          />
          <Dimension
            name="Exposure"
            weight={WEIGHTS.exposure}
            question="How widely could the change reach across integrations and business functions?"
            rows={EXPOSURE_SCALE}
            note="For now, exposure is a generic estimate of potential breadth. It is not measured against any real integration."
          />
        </Block>

        <Block title="The formula">
          <p
            className="overflow-x-auto rounded-xl border border-line bg-canvas px-4 py-3 text-[15px] font-semibold tabular-nums text-ink"
            aria-label="Priority score equals 25 times, open bracket, 0.45 times impact plus 0.30 times urgency plus 0.25 times exposure minus 1, close bracket"
          >
            Priority Score = 25 × (0.45 × Impact + 0.30 × Urgency + 0.25 × Exposure − 1)
          </p>
          <p>
            The result is rounded to the nearest whole number and kept between 0 and 100. A change rated 1 on everything
            scores 0. A change rated 5 on everything scores 100.
          </p>
          <div className="rounded-xl border border-line p-4">
            <p className="text-[13px] font-semibold text-mute">Worked example</p>
            <p className="mt-1">
              Impact {ex.impact}, Urgency {ex.urgency}, Exposure {ex.exposure}:
            </p>
            <p className="mt-1 tabular-nums text-ink">
              25 × (0.45 × {ex.impact} + 0.30 × {ex.urgency} + 0.25 × {ex.exposure} − 1) = {exRaw.toFixed(2)}, which rounds
              to <strong>{exScore}</strong>, a <LevelBadge level={exLevel} /> priority.
            </p>
          </div>
        </Block>

        <Block title="Priority bands" description="The score decides the level.">
          <ul className="divide-y divide-line rounded-xl border border-line">
            {LEVEL_ORDER.map((l) => (
              <li key={l} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="w-24 shrink-0">
                  <LevelBadge level={l} />
                </span>
                <span className="w-28 shrink-0 font-semibold tabular-nums text-ink">
                  {BAND_RANGE[l][0]} to {BAND_RANGE[l][1]}
                </span>
                <span className="min-w-0 flex-1 text-slate">{priorityMeta[l].meaning}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Safeguards and special rules" description="The formula is a starting point. These rules keep it sensible.">
          <div className="space-y-3">
            <div className="rounded-xl border border-line p-4">
              <h3 className="font-semibold text-ink">Critical override</h3>
              <p className="mt-1">
                A <strong className="text-ink">confirmed</strong> serious problem makes a change Critical even if the
                formula gives a lower score. The final score is set to the bottom of the Critical band (72). The reasons
                that can trigger it:
              </p>
              <ul className="mt-2 list-disc space-y-0.5 pl-5">
                {Object.values(OVERRIDE_REASON_LABEL).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="mt-2">
                A claim that is not confirmed never triggers an override. Every override is explained on the change.
              </p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <h3 className="font-semibold text-ink">Confirmed deprecations are at least Medium</h3>
              <p className="mt-1">
                A deprecation that is confirmed and not optional is raised to Medium (score 35) if the formula would give
                Low. This does not apply to deprecations that are optional or informational, or that are not confirmed.
              </p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <h3 className="font-semibold text-ink">Overdue does not automatically mean Critical</h3>
              <p className="mt-1">
                A deadline in the past gives the top Urgency rating (5), but only that. The score still depends on impact
                and exposure. Before treating an overdue change as an emergency, check whether the old API is really
                decommissioned, whether it still works, whether the deadline was extended, and whether you are affected.
              </p>
            </div>
          </div>
        </Block>

        <Block title="Unknown deadlines">
          <p>
            Some changes have no deadline in the source. In that case Urgency is shown as{" "}
            <strong className="text-ink">Unknown</strong>, and the screen says “Unknown deadline”. We never invent a
            deadline.
          </p>
          <p>
            Because a score still has to be shown, urgency is counted as 1 (the minimum). That is the{" "}
            <strong className="text-ink">floor</strong>. The score is marked{" "}
            <strong className="text-ink">provisional</strong> and shown as “at least”. The change also shows its{" "}
            <strong className="text-ink">potential maximum</strong>, which is the score if the deadline turned out to be
            within 7 days. Both ends are final scores: the safeguards above (the confirmed-deprecation minimum and the
            Critical override) are applied to each. This way a missing date can never make a change look more urgent
            than the facts support, and the range never promises a lower score than the rules allow.
          </p>
        </Block>

        <Block title="Confidence">
          <p>Every assessment carries a confidence level, shown next to the score. It describes how well the facts are known.</p>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {[
              ["High", "The source clearly states what changes, when, and who is affected."],
              ["Medium", "Some details are unclear or may still change."],
              ["Low", "Key facts are unconfirmed, vague or missing. Treat the priority as a starting point and verify the source."],
            ].map(([name, text]) => (
              <li key={name} className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3">
                <span className={`w-20 shrink-0 font-semibold ${name === "Low" ? "text-medium-ink" : "text-ink"}`}>{name}</span>
                <span className="min-w-0 flex-1">{text}</span>
              </li>
            ))}
          </ul>
          <p>Low-confidence assessments are flagged everywhere a score appears.</p>
        </Block>

        <Block title="Migration effort is not priority">
          <p>
            <strong className="text-ink">Migration effort</strong> says how much work the fix is. Priority says how much
            the change matters. They are different questions, so effort is shown next to the score and is{" "}
            <strong className="text-ink">never part of the formula</strong>.
          </p>
          <p>
            A critical change can be a five-minute fix, and a low-priority change can be a huge project. Seeing both lets a
            team decide, for example, to do the quick critical fix today and schedule the big low-priority project.
          </p>
          <ScaleTable rows={EFFORT_SCALE} caption="Migration effort scale" />
        </Block>

        <Block title="Generic scores versus personalized scores">
          <p>Today every score is a <strong className="text-ink">generic assessment</strong>:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Exposure is an <strong className="text-ink">estimate</strong> of how far a change could reach in a typical
              integration. It does not know which APIs your integrations really use.
            </li>
            <li>
              Impact is a judgement of consequences. It is not a measured figure, and it is not a forecast of revenue or
              order loss.
            </li>
            <li>No customer operational data is connected, so the app never shows measured business results.</li>
          </ul>
          <p>
            If usage data for a specific integration becomes available, a separate, personalized exposure will be
            calculated from it. It will be shown next to the generic estimate, not mixed into it.
          </p>
        </Block>
      </div>
    </div>
  );
}
