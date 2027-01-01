// @ottili/foundation-design — subpath "./chart"
//
// Charts, with two properties that are usually afterthoughts and are requirements here.
//
// Deterministic identity: every element id is derived from the chart id and the series key, never
// from a counter or a random value. A chart that numbers its gradients from a module-level
// counter renders differently depending on how many charts rendered before it, which makes every
// visual baseline a lottery and every `aria-labelledby` a guess.
//
// An accessible alternative that is actually equivalent: `describeChart` and `chartTable` are
// generated from the same model the path data comes from. A hand-written summary beside a chart
// is a second source of truth that stops being true on the first data change.

export const MODULE_ID = 'ottili.foundation.design/chart' as const;

export interface DataPoint {
  readonly x: string;
  readonly y: number | null;
}

export interface ChartSeries {
  readonly key: string;
  readonly labelKey: string;
  readonly points: readonly DataPoint[];
  /** `projected` renders dashed and is excluded from totals, per the visualisation sheet. */
  readonly kind: 'actual' | 'projected';
}

export type ChartType = 'line' | 'area' | 'bar' | 'stacked-bar' | 'donut' | 'sparkline';

export interface ChartSpec {
  readonly id: string;
  readonly type: ChartType;
  readonly titleKey: string;
  readonly series: readonly ChartSeries[];
  readonly width: number;
  readonly height: number;
  readonly unitKey: string;
  /** Force a zero baseline. Default is decided by `shouldStartAtZero`. */
  readonly zeroBaseline?: boolean;
}

const SLUG = /[^a-z0-9]+/g;

/** Deterministic, collision-free within one chart, stable across renders and machines. */
export function elementId(chartId: string, part: string, index?: number): string {
  const base = `ottili-chart-${chartId.toLowerCase().replace(SLUG, '-')}-${part.toLowerCase().replace(SLUG, '-')}`;
  return index === undefined ? base : `${base}-${index}`;
}

export interface Scale {
  readonly min: number;
  readonly max: number;
  readonly ticks: readonly number[];
}

/**
 * Whether the value axis must include zero.
 *
 * A bar chart always must: bar length encodes magnitude, and a truncated bar chart overstates
 * every difference. A line chart need not, unless the data is close enough to zero that omitting
 * it would exaggerate — the rule here is that a series whose range is less than half its maximum
 * gets a zero baseline, which is the case where truncation does the most damage.
 */
export function shouldStartAtZero(type: ChartType, min: number, max: number): boolean {
  if (type === 'bar' || type === 'stacked-bar' || type === 'area' || type === 'donut') return true;
  if (min < 0) return false;
  return max > 0 && max - min < max / 2;
}

/**
 * A tick ladder a person can read.
 *
 * The step is a 1, 2 or 5 times a power of ten, which is what produces axis labels like 250k
 * rather than 237,412. The alternative — dividing the range by the tick count — is arithmetically
 * fine and produces an axis nobody can compare two charts on.
 */
export function niceScale(values: readonly number[], startAtZero: boolean, targetTicks = 5): Scale {
  const present = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (present.length === 0) return Object.freeze({ min: 0, max: 1, ticks: Object.freeze([0, 1]) });
  const rawMin = startAtZero ? Math.min(0, ...present) : Math.min(...present);
  const rawMax = Math.max(...present, rawMin + 1);
  const span = rawMax - rawMin;
  const roughStep = span / Math.max(1, targetTicks);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6);
  }
  return Object.freeze({ min, max, ticks: Object.freeze(ticks) });
}

export interface RenderedSeries {
  readonly key: string;
  readonly labelKey: string;
  readonly seriesIndex: number;
  readonly pathId: string;
  readonly markerId: string;
  readonly kind: ChartSeries['kind'];
  readonly points: readonly {
    readonly x: number;
    readonly y: number | null;
    readonly raw: DataPoint;
  }[];
}

export interface ChartModel {
  readonly spec: ChartSpec;
  readonly rootId: string;
  readonly titleId: string;
  readonly descriptionId: string;
  readonly tableId: string;
  readonly scale: Scale;
  readonly categories: readonly string[];
  readonly series: readonly RenderedSeries[];
}

/**
 * Build the model.
 *
 * Categories come from the union of the series' x values in first-seen order, not from the
 * longest series. Two series that cover different date ranges then align on the dates they
 * share instead of silently shifting one of them by a day.
 */
export function buildChart(spec: ChartSpec): ChartModel {
  const categories: string[] = [];
  for (const series of spec.series) {
    for (const point of series.points) {
      if (!categories.includes(point.x)) categories.push(point.x);
    }
  }
  const values = spec.series.flatMap((s) =>
    s.points.map((p) => p.y).filter((v): v is number => v !== null),
  );
  const min = values.length === 0 ? 0 : Math.min(...values);
  const max = values.length === 0 ? 1 : Math.max(...values);
  const zero = spec.zeroBaseline ?? shouldStartAtZero(spec.type, min, max);
  const scale = niceScale(values, zero);
  const plotWidth = Math.max(1, spec.width);
  const plotHeight = Math.max(1, spec.height);
  const span = scale.max - scale.min || 1;

  const series = spec.series.map((s, seriesIndex) => {
    const byX = new Map(s.points.map((p) => [p.x, p]));
    return Object.freeze({
      key: s.key,
      labelKey: s.labelKey,
      seriesIndex,
      pathId: elementId(spec.id, `series-${s.key}`),
      markerId: elementId(spec.id, `marker-${s.key}`),
      kind: s.kind,
      points: Object.freeze(
        categories.map((category, index) => {
          const raw = byX.get(category) ?? { x: category, y: null };
          const x =
            categories.length === 1 ? plotWidth / 2 : (index / (categories.length - 1)) * plotWidth;
          const y = raw.y === null ? null : plotHeight - ((raw.y - scale.min) / span) * plotHeight;
          return Object.freeze({ x: round(x), y: y === null ? null : round(y), raw });
        }),
      ),
    });
  });

  return Object.freeze({
    spec,
    rootId: elementId(spec.id, 'root'),
    titleId: elementId(spec.id, 'title'),
    descriptionId: elementId(spec.id, 'desc'),
    tableId: elementId(spec.id, 'table'),
    scale,
    categories: Object.freeze(categories),
    series: Object.freeze(series),
  });
}

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * SVG path data for one series.
 *
 * A `null` value breaks the path rather than interpolating across it. Interpolation draws a
 * confident straight line through a gap in the data, which is the one thing a chart of an
 * incomplete series must not do.
 */
export function linePath(series: RenderedSeries): string {
  const parts: string[] = [];
  let open = false;
  for (const point of series.points) {
    if (point.y === null) {
      open = false;
      continue;
    }
    parts.push(`${open ? 'L' : 'M'}${point.x} ${point.y}`);
    open = true;
  }
  return parts.join(' ');
}

export interface ChartTableRow {
  readonly category: string;
  readonly values: readonly (number | null)[];
}

/** The chart as a table. Same numbers, same order, generated from the same model. */
export function chartTable(model: ChartModel): readonly ChartTableRow[] {
  return Object.freeze(
    model.categories.map((category, index) =>
      Object.freeze({
        category,
        values: Object.freeze(
          model.series.map(
            (s) => (s.points[index] as { raw: DataPoint } | undefined)?.raw.y ?? null,
          ),
        ),
      }),
    ),
  );
}

export interface ChartDescription {
  readonly seriesCount: number;
  readonly categoryCount: number;
  readonly firstCategory: string | null;
  readonly lastCategory: string | null;
  readonly summaries: readonly {
    readonly key: string;
    readonly labelKey: string;
    readonly kind: ChartSeries['kind'];
    readonly first: number | null;
    readonly last: number | null;
    readonly min: number | null;
    readonly max: number | null;
    readonly missing: number;
    readonly direction: 'rising' | 'falling' | 'flat' | 'unknown';
  }[];
}

/**
 * The structured description a renderer turns into the chart's text alternative.
 *
 * It returns numbers and keys, not a sentence. A sentence here would be product copy in the
 * design system and untranslatable besides; the renderer composes it from the message catalogue
 * in the reader's own language.
 */
export function describeChart(model: ChartModel): ChartDescription {
  return Object.freeze({
    seriesCount: model.series.length,
    categoryCount: model.categories.length,
    firstCategory: model.categories[0] ?? null,
    lastCategory: model.categories[model.categories.length - 1] ?? null,
    summaries: Object.freeze(
      model.series.map((s) => {
        const values = s.points.map((p) => p.raw.y);
        const present = values.filter((v): v is number => v !== null);
        const first = present[0] ?? null;
        const last = present[present.length - 1] ?? null;
        const direction =
          first === null || last === null
            ? ('unknown' as const)
            : last > first
              ? ('rising' as const)
              : last < first
                ? ('falling' as const)
                : ('flat' as const);
        return Object.freeze({
          key: s.key,
          labelKey: s.labelKey,
          kind: s.kind,
          first,
          last,
          min: present.length === 0 ? null : Math.min(...present),
          max: present.length === 0 ? null : Math.max(...present),
          missing: values.length - present.length,
          direction,
        });
      }),
    ),
  });
}

/**
 * Series totals, excluding projections.
 *
 * A projected series is a model output, and adding it to a total turns a forecast into a
 * reported figure. The visualisation sheet draws projections dashed for the same reason.
 */
export function actualTotal(model: ChartModel): number {
  return model.series
    .filter((s) => s.kind === 'actual')
    .flatMap((s) => s.points.map((p) => p.raw.y))
    .reduce<number>((sum, v) => sum + (v ?? 0), 0);
}
