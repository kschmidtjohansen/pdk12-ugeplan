import React from 'react';
import { Ruler } from 'lucide-react';
import { NOT_TO_SCALE } from '@/lib/capture/plan';
import { approxArea, labelPoint, SCALE_TEXT, svgFrame, totalArea, type CapturePlan } from '@/lib/capture/planView';

/**
 * Plantegning fra en optagelse. "Ikke målfast" står altid øverst, og alle arealer har "ca." foran.
 * Tegnes med Facet-tokens (currentColor og fill-*), så den følger lys og mørk tilstand.
 */
const CapturePlanView: React.FC<{ plan: CapturePlan; address?: string | null }> = ({ plan, address }) => {
  const f = svgFrame(plan);
  const stroke = Math.max(0.06, Math.min(f.w, f.h) / 90);
  return (
    <figure className="facet-rise space-y-3">
      <p className="flex items-start gap-2 rounded-card bg-warning-soft px-3 py-2 text-sm font-medium text-warning-soft-foreground">
        <Ruler aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{NOT_TO_SCALE}
      </p>
      <div className="overflow-hidden rounded-card border border-border/60 bg-card p-2">
        <svg viewBox={f.viewBox} role="img" aria-label={`Plantegning${address ? ` af ${address}` : ''}, ikke målfast, ${plan.rooms.length} rum`}
          className="h-auto max-h-[60vh] w-full text-foreground">
          {plan.rooms.map(r => (
            <polygon key={r.id} points={r.polygon.map(([x, y]) => `${f.x(x)},${f.y(y)}`).join(' ')} className="fill-primary/10" />
          ))}
          {plan.walls.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={f.x(x1)} y1={f.y(y1)} x2={f.x(x2)} y2={f.y(y2)} stroke="currentColor" strokeWidth={stroke} strokeLinecap="square" />
          ))}
          {plan.doors.map((d, i) => (
            <circle key={i} cx={f.x(d.x)} cy={f.y(d.y)} r={d.widthM / 2} fill="none" className="stroke-primary" strokeWidth={stroke / 2} strokeDasharray={`${stroke} ${stroke}`} />
          ))}
          {plan.rooms.map(r => {
            const [lx, ly] = labelPoint(r.polygon);
            const size = Math.max(0.22, Math.min(f.w, f.h) / 28);
            return (
              <text key={r.id} x={f.x(lx)} y={f.y(ly)} textAnchor="middle" fontSize={size} className="fill-foreground">
                <tspan x={f.x(lx)} fontWeight={600}>{r.name}</tspan>
                <tspan x={f.x(lx)} dy={size * 1.25} className="fill-muted-foreground">{approxArea(r.areaM2)}</tspan>
              </text>
            );
          })}
        </svg>
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>{plan.rooms.length} rum · i alt {approxArea(totalArea(plan))}</span>
        <span>Loftshøjde ca. {plan.ceilingHeightM.toLocaleString('da-DK', { maximumFractionDigits: 2 })} m</span>
        <span>{SCALE_TEXT[plan.scaleSource]}</span>
      </figcaption>
    </figure>
  );
};

export default CapturePlanView;
