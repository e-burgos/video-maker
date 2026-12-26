import { formatFilterNumber } from './format-filter-number';
import type { GainAutomationCurve, GainAutomationSegment } from './gain-automation-curve';

type PiecewiseGainAutomationCurve = Extract<GainAutomationCurve, { kind: 'piecewise' }>;

function formatHeaderTerm(curve: PiecewiseGainAutomationCurve): string {
  return `lt(t,${formatFilterNumber(curve.firstSeconds)})*(${formatFilterNumber(curve.firstGainDb)})`;
}

function formatSegmentTerm(segment: GainAutomationSegment): string {
  const start = formatFilterNumber(segment.startSeconds);
  const end = formatFilterNumber(segment.endSeconds);
  const gain = formatFilterNumber(segment.startGainDb);
  const slope = formatFilterNumber(segment.slopeDbPerSecond);

  return `gte(t,${start})*lt(t,${end})*((${gain})+(${slope})*(t-${start}))`;
}

function formatTailTerm(curve: PiecewiseGainAutomationCurve): string {
  return `gte(t,${formatFilterNumber(curve.lastSeconds)})*(${formatFilterNumber(curve.lastGainDb)})`;
}

const MAX_TERMS_PER_GROUP = 40;

function sumWithinFfmpegDepth(terms: readonly string[]): string {
  if (terms.length <= MAX_TERMS_PER_GROUP) {
    return terms.join('+');
  }

  const groups = Array.from({ length: Math.ceil(terms.length / MAX_TERMS_PER_GROUP) }, (_, index) =>
    terms.slice(index * MAX_TERMS_PER_GROUP, (index + 1) * MAX_TERMS_PER_GROUP),
  );

  return sumWithinFfmpegDepth(groups.map((group) => `(${group.join('+')})`));
}

export function serializeGainAutomationCurve(curve: GainAutomationCurve): string {
  if (curve.kind === 'constant') {
    return `volume=${formatFilterNumber(curve.volume)}`;
  }

  const terms = [formatHeaderTerm(curve), ...curve.segments.map(formatSegmentTerm), formatTailTerm(curve)];

  return `volume=volume='min(1,pow(10,(${sumWithinFfmpegDepth(terms)})/20))':eval=frame`;
}
