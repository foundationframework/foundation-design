# @ottili/foundation-design

The renderer-independent half of the Ottili Foundation design system: semantic tokens, product
themes, component and pattern semantics, the headless DataGrid, board and chart models, the
English and German message catalogue, and the tenant customization engine.

Nothing here touches a DOM, a terminal or React. `@ottili/foundation-ui` renders it to elements
and `@ottili/foundation-tui` renders it to lines; neither depends on the other, so a decision can
only reach both renderers by first becoming renderer-neutral in this package.

The canonical contract is `contract://platform/foundation-surface/v2`
(`ottili.foundation.surface/v2`). This package holds no schema of its own.
