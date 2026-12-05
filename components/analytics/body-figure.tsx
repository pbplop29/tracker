"use client";

import { BODY_PART_LABELS, type BodyPart } from "@/lib/body-parts";
import { BACK_REGIONS, FRONT_REGIONS, type BodyRegion } from "@/components/analytics/body-regions";

interface Props {
  hit: Record<BodyPart, boolean>;
  onSelect: (part: BodyPart) => void;
}

// Trained this week: green. Not trained: grey. Solid colours (mixed with the page background, never see-through)
// from CSS variables, so light and dark mode both work.
const LOOK = {
  on: { fill: "var(--brand)", edge: "color-mix(in oklab, var(--brand) 45%, var(--foreground))" },
  off: {
    fill: "color-mix(in oklab, var(--muted-foreground) 42%, var(--card))",
    edge: "color-mix(in oklab, var(--muted-foreground) 85%, var(--card))",
  },
};
const SILHOUETTE = "color-mix(in oklab, var(--muted-foreground) 24%, var(--card))"; // head, neck, forearms

function Part({ part, region, clipId, hit, onSelect }: { part: BodyPart; region: BodyRegion; clipId: string } & Props) {
  const select = () => onSelect(part);
  const look = hit[part] ? LOOK.on : LOOK.off;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${BODY_PART_LABELS[part]}, ${hit[part] ? "trained" : "not trained"} this week`}
      onClick={select}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select();
        }
      }}
      className="cursor-pointer outline-none [&:focus-visible]:opacity-70"
    >
      <clipPath id={clipId}>
        <path d={region.shape} fillRule="evenodd" />
      </clipPath>
      {/* the whole part as one shape, with a clear edge */}
      <path d={region.shape} fillRule="evenodd" strokeWidth={0.6} strokeLinejoin="round" style={{ fill: look.fill, stroke: look.edge }} />
      {/* the individual muscles, as faint lines inside it (clipped to the shape) */}
      <g clipPath={`url(#${clipId})`} className="fill-none stroke-foreground/30" strokeWidth={0.3} strokeLinejoin="round">
        {region.muscles.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
      </g>
    </g>
  );
}

// The back drawing is about 10% taller (220 units) than the front (196) and would be cut off at the feet.
const BACK_FIT = "translate(5 0) scale(0.9)";

function Figure({ regions, label, transform, ...props }: { regions: Record<string, BodyRegion>; label: string; transform?: string } & Props) {
  const { body, ...parts } = regions; // "body" is the head, neck and forearms: shown, not tappable
  return (
    <figure className="w-1/2">
      <svg viewBox="0 0 100 200" className="w-full" role="group" aria-label={`${label} view`}>
        <g transform={transform}>
        <g className="stroke-card" strokeWidth={0.5} strokeLinejoin="round" style={{ fill: SILHOUETTE }}>
          {body?.muscles.map((points, i) => (
            <polygon key={i} points={points} />
          ))}
        </g>
        {Object.entries(parts).map(([part, region]) => (
          <Part key={part} part={part as BodyPart} region={region} clipId={`clip-${label}-${part}`} {...props} />
        ))}
        </g>
      </svg>
      <figcaption className="text-center text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

export function BodyFigure(props: Props) {
  return (
    <div className="mx-auto flex w-full max-w-sm select-none">
      <Figure regions={FRONT_REGIONS} label="Front" {...props} />
      <Figure regions={BACK_REGIONS} label="Back" transform={BACK_FIT} {...props} />
    </div>
  );
}
