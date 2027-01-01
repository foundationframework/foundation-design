/**
 * The Ottili kit's palette: the look of the Foundation.
 *
 * These are the values of `@ottili/foundation-ui/kit-tokens.css`, held here so that the design
 * token graph (DOM theme, terminal renderer, tenant themes) resolves to the same colours the kit
 * paints. `tests/foundation/kit-palette.test.mjs` fails when the two differ.
 */

/** Kit token name (without `--ottili-kit-`) to its light and dark value. */
export const KIT_PALETTE: Readonly<Record<string, readonly [light: string, dark: string]>> =
  Object.freeze({
    bg: Object.freeze(['#ffffff', '#0f0f12'] as const),
    'bg-subtle': Object.freeze(['#fafafb', '#141418'] as const),
    'bg-muted': Object.freeze(['#f4f4f6', '#1b1b21'] as const),
    'bg-emphasis': Object.freeze(['#ebebef', '#25252d'] as const),
    'bg-inverse': Object.freeze(['#18181b', '#f4f4f5'] as const),
    border: Object.freeze(['#e7e7ec', '#26262e'] as const),
    'border-strong': Object.freeze(['#d5d5dd', '#363640'] as const),
    text: Object.freeze(['#18181b', '#ededf1'] as const),
    'text-secondary': Object.freeze(['#4f4f58', '#b9b9c3'] as const),
    'text-muted': Object.freeze(['#6a6a73', '#8c8c98'] as const),
    'text-faint': Object.freeze(['#a1a1aa', '#5f5f6b'] as const),
    'text-inverse': Object.freeze(['#fafafa', '#111114'] as const),
    accent: Object.freeze(['#6d28d9', '#7c3aed'] as const),
    'accent-hover': Object.freeze(['#5b21b6', '#8b5cf6'] as const),
    'accent-soft': Object.freeze(['#f4f0fe', 'rgba(139, 92, 246, 0.13)'] as const),
    'accent-soft-strong': Object.freeze(['#e9e0fd', 'rgba(139, 92, 246, 0.24)'] as const),
    'accent-text': Object.freeze(['#6227c9', '#b8a1fb'] as const),
    'on-accent': Object.freeze(['#ffffff', '#ffffff'] as const),
    success: Object.freeze(['#15803d', '#4ade80'] as const),
    'success-soft': Object.freeze(['#ecfdf3', 'rgba(74, 222, 128, 0.1)'] as const),
    warning: Object.freeze(['#b45309', '#fbbf24'] as const),
    'warning-soft': Object.freeze(['#fffaeb', 'rgba(251, 191, 36, 0.1)'] as const),
    danger: Object.freeze(['#c62828', '#f87171'] as const),
    'danger-soft': Object.freeze(['#fef3f2', 'rgba(248, 113, 113, 0.1)'] as const),
    info: Object.freeze(['#1d5fd1', '#60a5fa'] as const),
    'info-soft': Object.freeze(['#eff5ff', 'rgba(96, 165, 250, 0.1)'] as const),
    overlay: Object.freeze(['rgba(24, 24, 27, 0.32)', 'rgba(0, 0, 0, 0.55)'] as const),
    'success-solid': Object.freeze(['#15803d', '#15803d'] as const),
    'warning-solid': Object.freeze(['#b45309', '#b45309'] as const),
    'danger-solid': Object.freeze(['#c62828', '#dc2626'] as const),
    'info-solid': Object.freeze(['#1d5fd1', '#2563eb'] as const),
    'on-solid': Object.freeze(['#ffffff', '#ffffff'] as const),
  });

/**
 * Semantic colour role to the kit token that paints it.
 *
 * Control borders (`color.border.default`, `.control`, `.strong`) are not listed: they owe 3:1
 * against their card (WCAG 1.4.11) and stay derived from the neutral ramp.
 */
export const KIT_ROLE_MAP: Readonly<Record<string, string>> = Object.freeze({
  'color.surface.canvas': 'bg-subtle',
  'color.surface.raised': 'bg',
  'color.surface.sunken': 'bg-muted',
  'color.surface.overlay': 'bg',
  'color.surface.inverse': 'bg-inverse',
  'color.surface.selected': 'accent-soft',
  'color.surface.hover': 'bg-muted',
  'color.surface.zone': 'bg-subtle',
  'color.surface.sidebar': 'bg-subtle',
  'color.surface.band': 'bg-subtle',
  'color.surface.active': 'accent-soft-strong',
  'color.text.primary': 'text',
  'color.text.secondary': 'text-secondary',
  'color.text.muted': 'text-muted',
  'color.text.inverse': 'text-inverse',
  'color.text.brand': 'accent-text',
  'color.text.active': 'accent-text',
  'color.text.success': 'success',
  'color.text.warning': 'warning',
  'color.text.danger': 'danger',
  'color.text.informative': 'info',
  'color.border.subtle': 'border',
  'color.border.brand': 'accent',
  'color.border.danger': 'danger',
  'color.fill.brand': 'accent',
  'color.fill.brand-hover': 'accent-hover',
  'color.fill.neutral': 'bg-muted',
  'color.fill.success': 'success-solid',
  'color.fill.warning': 'warning-solid',
  'color.fill.danger': 'danger-solid',
  'color.fill.informative': 'info-solid',
  'color.fill.success-subtle': 'success-soft',
  'color.fill.warning-subtle': 'warning-soft',
  'color.fill.danger-subtle': 'danger-soft',
  'color.fill.informative-subtle': 'info-soft',
});
