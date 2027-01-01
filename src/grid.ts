// @ottili/foundation-design — subpath "./grid"
//
// The DataGrid, as a model with no pixels in it.
//
// Everything a grid argues about — which row is selected after a filter changes, where the
// cursor goes when the column under it is hidden, whether "select all" means the page or the
// query — is decided here once, and both renderers ask. The DOM grid and the terminal table
// disagreeing about what "select all" selected is not a rendering difference; it is two
// products.

export const MODULE_ID = 'ottili.foundation.design/grid' as const;

export type CellValue = string | number | boolean | null;
export type ColumnType = 'text' | 'number' | 'date' | 'status' | 'boolean' | 'actions';

export interface ColumnDef {
  readonly id: string;
  readonly headerKey: string;
  readonly type: ColumnType;
  readonly sortable: boolean;
  readonly filterable: boolean;
  readonly width: number;
  readonly minWidth: number;
  readonly pin: 'start' | 'end' | null;
  readonly hidden: boolean;
}

export interface Row {
  readonly id: string;
  readonly cells: Readonly<Record<string, CellValue>>;
}

export type SortDirection = 'asc' | 'desc';
export interface SortSpec {
  readonly columnId: string;
  readonly direction: SortDirection;
}

export type FilterOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'starts_with'
  | 'greater_than'
  | 'less_than'
  | 'is_any_of'
  | 'is_empty';

export interface FilterSpec {
  readonly columnId: string;
  readonly operator: FilterOperator;
  readonly value: CellValue | readonly CellValue[];
}

export type SelectionMode = 'explicit' | 'all_filtered';

export interface Selection {
  readonly mode: SelectionMode;
  /** In `explicit` mode the chosen ids; in `all_filtered` mode the ids explicitly excluded. */
  readonly ids: readonly string[];
}

export interface GridCursor {
  readonly rowIndex: number;
  readonly columnId: string;
}

export interface GridState {
  readonly columns: readonly ColumnDef[];
  readonly sort: readonly SortSpec[];
  readonly filters: readonly FilterSpec[];
  readonly selection: Selection;
  readonly cursor: GridCursor | null;
}

export const EMPTY_SELECTION: Selection = Object.freeze({
  mode: 'explicit',
  ids: Object.freeze([]),
});

// ------------------------------------------------------------------------------------ ordering

/**
 * Compare two cells of a known type.
 *
 * `null` sorts last in both directions. Ascending-with-nulls-first and descending-with-nulls-
 * last is the arithmetically consistent choice and the wrong one for a person: someone sorting a
 * renewal date descending is looking for the soonest renewal, and a screenful of rows with no
 * renewal date is not that. Missing data is not an extreme value; it is missing.
 */
export function compareCells(a: CellValue, b: CellValue, type: ColumnType): number {
  const aMissing = a === null || a === '';
  const bMissing = b === null || b === '';
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;
  if (type === 'number') return Number(a) - Number(b);
  if (type === 'date') return Date.parse(String(a)) - Date.parse(String(b));
  if (type === 'boolean') return Number(Boolean(a)) - Number(Boolean(b));
  return String(a).localeCompare(String(b), 'en', { numeric: true, sensitivity: 'base' });
}

/**
 * Multi-key sort, stable, with `null` pinned to the end after the direction is applied.
 *
 * The direction flip happens before the missing-value rule, not after, which is what keeps a
 * descending sort from dragging every empty cell to the top.
 */
export function applySort(
  rows: readonly Row[],
  sort: readonly SortSpec[],
  columns: readonly ColumnDef[],
): readonly Row[] {
  if (sort.length === 0) return rows;
  const typeOf = new Map(columns.map((c) => [c.id, c.type]));
  const indexed = rows.map((row, index) => ({ row, index }));
  indexed.sort((left, right) => {
    for (const spec of sort) {
      const type = typeOf.get(spec.columnId) ?? 'text';
      const a = left.row.cells[spec.columnId] ?? null;
      const b = right.row.cells[spec.columnId] ?? null;
      const aMissing = a === null || a === '';
      const bMissing = b === null || b === '';
      if (aMissing !== bMissing) return aMissing ? 1 : -1;
      const raw = compareCells(a, b, type);
      if (raw !== 0) return spec.direction === 'asc' ? raw : -raw;
    }
    return left.index - right.index;
  });
  return Object.freeze(indexed.map((entry) => entry.row));
}

/** Toggle a column's sort through ascending, descending and off, keeping other keys. */
export function cycleSort(
  sort: readonly SortSpec[],
  columnId: string,
  additive: boolean,
): readonly SortSpec[] {
  const existing = sort.find((s) => s.columnId === columnId);
  const others = additive ? sort.filter((s) => s.columnId !== columnId) : [];
  if (existing === undefined)
    return Object.freeze([...others, { columnId, direction: 'asc' as const }]);
  if (existing.direction === 'asc') {
    return Object.freeze([...others, { columnId, direction: 'desc' as const }]);
  }
  return Object.freeze(others);
}

// ------------------------------------------------------------------------------------ filtering

export function matches(row: Row, filter: FilterSpec): boolean {
  const cell = row.cells[filter.columnId] ?? null;
  switch (filter.operator) {
    case 'is_empty':
      return cell === null || cell === '';
    case 'equals':
      return cell === filter.value;
    case 'not_equals':
      return cell !== filter.value;
    case 'contains':
      return (
        cell !== null && String(cell).toLowerCase().includes(String(filter.value).toLowerCase())
      );
    case 'starts_with':
      return (
        cell !== null && String(cell).toLowerCase().startsWith(String(filter.value).toLowerCase())
      );
    case 'greater_than':
      return cell !== null && Number(cell) > Number(filter.value);
    case 'less_than':
      return cell !== null && Number(cell) < Number(filter.value);
    case 'is_any_of':
      return Array.isArray(filter.value) && filter.value.includes(cell);
  }
}

/**
 * Apply every filter, including filters on hidden columns.
 *
 * Hiding a column does not drop its filter. It would be friendlier if it did — right up to the
 * moment someone hides a column, sees the row count stay low, and reports that the grid is
 * losing records. The renderer's job is to keep the filter chip visible while the column is not.
 */
export function applyFilters(rows: readonly Row[], filters: readonly FilterSpec[]): readonly Row[] {
  if (filters.length === 0) return rows;
  return Object.freeze(rows.filter((row) => filters.every((filter) => matches(row, filter))));
}

export function visibleRows(rows: readonly Row[], state: GridState): readonly Row[] {
  return applySort(applyFilters(rows, state.filters), state.sort, state.columns);
}

// ------------------------------------------------------------------------------------ selection

export function isSelected(selection: Selection, id: string): boolean {
  return selection.mode === 'explicit' ? selection.ids.includes(id) : !selection.ids.includes(id);
}

export function toggleRow(selection: Selection, id: string): Selection {
  const present = selection.ids.includes(id);
  const ids = present ? selection.ids.filter((x) => x !== id) : [...selection.ids, id];
  return Object.freeze({ mode: selection.mode, ids: Object.freeze(ids) });
}

/**
 * Select the whole filtered set.
 *
 * The mode is stored, not the ids. A stored id list is a photograph of the query at one instant,
 * and the bulk action that runs against it a second later silently misses the rows that arrived
 * in between — which for an approve-all is a queue that never empties and for a delete-all is
 * worse.
 */
export function selectAllFiltered(): Selection {
  return Object.freeze({ mode: 'all_filtered', ids: Object.freeze([]) });
}

export function clearSelection(): Selection {
  return EMPTY_SELECTION;
}

/** How many rows a bulk action would touch, given the currently filtered set. */
export function selectionCount(selection: Selection, filteredTotal: number): number {
  return selection.mode === 'explicit'
    ? selection.ids.length
    : Math.max(0, filteredTotal - selection.ids.length);
}

/**
 * Selection after a filter change.
 *
 * An explicit selection keeps only the rows that are still visible: a bulk action offered over
 * rows the person can no longer see is an action they cannot review. An `all_filtered` selection
 * is reset outright, because "all of them" now means a different set and silently redefining it
 * is how the wrong invoices get approved.
 */
export function reconcileSelection(selection: Selection, visible: readonly Row[]): Selection {
  if (selection.mode === 'all_filtered') return EMPTY_SELECTION;
  const present = new Set(visible.map((r) => r.id));
  return Object.freeze({
    mode: 'explicit' as const,
    ids: Object.freeze(selection.ids.filter((id) => present.has(id))),
  });
}

// ------------------------------------------------------------------------------------ columns

export const MAX_PINNED_FRACTION = 0.5;

export type ColumnRejection =
  | 'below_min_width'
  | 'above_max_width'
  | 'pinned_width_exceeds_viewport'
  | 'unknown_column';

/**
 * The widest a single column may become.
 *
 * A resize with no upper bound lets one drag push a column past any viewport, at which point
 * every other column is off-screen and the only way back is a reset the product may not offer.
 * It is also the value a resize handle reports as its `aria-valuemax`, and a separator with no
 * maximum has no meaningful value to report.
 */
export const MAX_COLUMN_WIDTH = 960;

export function orderedColumns(columns: readonly ColumnDef[]): readonly ColumnDef[] {
  const start = columns.filter((c) => c.pin === 'start' && !c.hidden);
  const middle = columns.filter((c) => c.pin === null && !c.hidden);
  const end = columns.filter((c) => c.pin === 'end' && !c.hidden);
  return Object.freeze([...start, ...middle, ...end]);
}

export function resizeColumn(
  columns: readonly ColumnDef[],
  columnId: string,
  width: number,
): { readonly columns: readonly ColumnDef[]; readonly rejection: ColumnRejection | null } {
  const target = columns.find((c) => c.id === columnId);
  if (target === undefined) return { columns, rejection: 'unknown_column' };
  if (width < target.minWidth) return { columns, rejection: 'below_min_width' };
  if (width > MAX_COLUMN_WIDTH) return { columns, rejection: 'above_max_width' };
  return {
    columns: Object.freeze(
      columns.map((c) => (c.id === columnId ? Object.freeze({ ...c, width }) : c)),
    ),
    rejection: null,
  };
}

/**
 * Pin a column, unless pinning it would leave nothing to scroll.
 *
 * Half the viewport is the ceiling. Without one, a person can pin every column, and the grid
 * then has a horizontal scrollbar that moves nothing — a state that looks like a rendering bug
 * and is actually a configuration the product allowed.
 */
export function pinColumn(
  columns: readonly ColumnDef[],
  columnId: string,
  pin: 'start' | 'end' | null,
  viewportWidth: number,
): { readonly columns: readonly ColumnDef[]; readonly rejection: ColumnRejection | null } {
  const target = columns.find((c) => c.id === columnId);
  if (target === undefined) return { columns, rejection: 'unknown_column' };
  const next = columns.map((c) => (c.id === columnId ? Object.freeze({ ...c, pin }) : c));
  const pinnedWidth = next
    .filter((c) => c.pin !== null && !c.hidden)
    .reduce((sum, c) => sum + c.width, 0);
  if (pin !== null && pinnedWidth > viewportWidth * MAX_PINNED_FRACTION) {
    return { columns, rejection: 'pinned_width_exceeds_viewport' };
  }
  return { columns: Object.freeze(next), rejection: null };
}

export function setColumnHidden(
  columns: readonly ColumnDef[],
  columnId: string,
  hidden: boolean,
): readonly ColumnDef[] {
  return Object.freeze(
    columns.map((c) => (c.id === columnId ? Object.freeze({ ...c, hidden }) : c)),
  );
}

// ------------------------------------------------------------------------------------ keyboard

export type GridKey =
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown'
  | 'Ctrl+Home'
  | 'Ctrl+End';

/**
 * Move the cell cursor.
 *
 * The cursor walks `orderedColumns`, so pinned columns are part of one sequence rather than a
 * separate tab stop — a person arrowing right through a grid should not fall out of it and land
 * in the pinned actions column by surprise. Hidden columns are skipped entirely: a cursor on a
 * column nobody can see is a focus ring nobody can find.
 */
export function moveCursor(
  cursor: GridCursor,
  key: GridKey,
  rowCount: number,
  columns: readonly ColumnDef[],
  pageSize: number,
): GridCursor {
  const order = orderedColumns(columns);
  if (order.length === 0 || rowCount === 0) return cursor;
  const columnIndex = Math.max(
    0,
    order.findIndex((c) => c.id === cursor.columnId),
  );
  const clampRow = (n: number): number => Math.min(rowCount - 1, Math.max(0, n));
  const at = (rowIndex: number, index: number): GridCursor =>
    Object.freeze({
      rowIndex: clampRow(rowIndex),
      columnId: (order[Math.min(order.length - 1, Math.max(0, index))] as ColumnDef).id,
    });

  switch (key) {
    case 'ArrowUp':
      return at(cursor.rowIndex - 1, columnIndex);
    case 'ArrowDown':
      return at(cursor.rowIndex + 1, columnIndex);
    case 'ArrowLeft':
      return at(cursor.rowIndex, columnIndex - 1);
    case 'ArrowRight':
      return at(cursor.rowIndex, columnIndex + 1);
    case 'Home':
      return at(cursor.rowIndex, 0);
    case 'End':
      return at(cursor.rowIndex, order.length - 1);
    case 'PageUp':
      return at(cursor.rowIndex - pageSize, columnIndex);
    case 'PageDown':
      return at(cursor.rowIndex + pageSize, columnIndex);
    case 'Ctrl+Home':
      return at(0, 0);
    case 'Ctrl+End':
      return at(rowCount - 1, order.length - 1);
  }
}

/** Where the cursor goes when the column under it disappears. */
export function reconcileCursor(
  cursor: GridCursor | null,
  columns: readonly ColumnDef[],
): GridCursor | null {
  if (cursor === null) return null;
  const order = orderedColumns(columns);
  if (order.length === 0) return null;
  if (order.some((c) => c.id === cursor.columnId)) return cursor;
  return Object.freeze({ rowIndex: cursor.rowIndex, columnId: (order[0] as ColumnDef).id });
}

// ------------------------------------------------------------------------------ virtualisation

export interface Window {
  readonly start: number;
  readonly end: number;
}

/**
 * The row window to render.
 *
 * Overscan is applied on both sides and the window is clamped to the data, so a fast scroll to
 * the end does not ask for rows past the last one. The window is half-open: `end` is exclusive,
 * which is the convention every caller here uses and the one place an off-by-one would show up
 * as a missing final row that only appears at certain scroll positions.
 */
export function visibleWindow(
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  rowCount: number,
  overscan = 4,
): Window {
  if (rowHeight <= 0 || rowCount <= 0) return Object.freeze({ start: 0, end: 0 });
  const first = Math.floor(scrollTop / rowHeight);
  const visible = Math.ceil(viewportHeight / rowHeight);
  const start = Math.max(0, first - overscan);
  const end = Math.min(rowCount, first + visible + overscan);
  return Object.freeze({ start, end: Math.max(start, end) });
}

/** Scroll offset that brings a row fully into view, or `null` when it already is. */
export function scrollToRow(
  rowIndex: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
): number | null {
  const top = rowIndex * rowHeight;
  const bottom = top + rowHeight;
  if (top < scrollTop) return top;
  if (bottom > scrollTop + viewportHeight) return bottom - viewportHeight;
  return null;
}
