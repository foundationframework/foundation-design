# @ottili/foundation-design/charts

SSR-safe SVG charts: line, bar, area, stacked, donut, sparkline, heatmap, funnel, gauge.

## Usage

```ts
import { renderChartToString } from '@ottili/foundation-design/charts';
import { buildChart } from '@ottili/foundation-design/chart';

const model = buildChart({ id: 'sales', type: 'bar', series: [...], categories: [...] });
const out = renderChartToString({ kind: 'spec', spec: model.spec });
// out.svg, out.description, out.table
```

See `docs/foundation/charts/CHARTS.md` for the full surface and accessibility notes.
