// PLT-W1-51: design-token layout vocabulary.
//
// Breakpoints, container widths and container-query sizes are data, not taste. The ladder is
// read top-down by a renderer, so the first match is the widest applicable and the narrowest
// entry is the floor every page honours. These tests pin that ordering and the two helpers that
// read it, so a later job cannot reorder the ladder without the tests noticing.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BREAKPOINTS,
  CONTAINERS,
  CONTAINER_QUERY_SIZES,
  LAYOUT_MIN_WIDTH_PX,
  LAYOUT_SINGLE_COLUMN_MAX_PX,
  queryForBreakpoint,
  containerAt,
  LayoutResolutionError,
} from '../../dist/tokens/layout.js';

test('layout tokens: the ladder climbs and the floor is 320 px', () => {
  assert.strictEqual(LAYOUT_MIN_WIDTH_PX, 320);
  assert.strictEqual(LAYOUT_SINGLE_COLUMN_MAX_PX, 600);
  // Every entry's max is at least the previous one's, so the ladder is monotonic.
  for (let i = 1; i < BREAKPOINTS.length; i += 1) {
    assert.ok(
      BREAKPOINTS[i].maxPx >= BREAKPOINTS[i - 1].maxPx,
      `breakpoint ${BREAKPOINTS[i].name} is below ${BREAKPOINTS[i - 1].name}`,
    );
  }
  assert.strictEqual(BREAKPOINTS[0].maxPx, 379);
  assert.strictEqual(BREAKPOINTS[BREAKPOINTS.length - 1].maxPx, Infinity);
});

test('layout tokens: every breakpoint names a declared container', () => {
  const names = new Set(CONTAINERS.map((c) => c.name));
  for (const bp of BREAKPOINTS) assert.ok(names.has(bp.container), `${bp.container} is not declared`);
});

test('layout tokens: queryForBreakpoint returns a media query, or "all" for the top entry', () => {
  assert.strictEqual(queryForBreakpoint('xs'), '(max-width: 379px)');
  assert.strictEqual(queryForBreakpoint('md'), '(max-width: 767px)');
  assert.strictEqual(queryForBreakpoint('3xl'), 'all');
});

test('layout tokens: queryForBreakpoint throws on an unknown name', () => {
  assert.throws(() => queryForBreakpoint('nope'), LayoutResolutionError);
});

test('layout tokens: containerAt picks the container for the widest applicable breakpoint', () => {
  assert.strictEqual(containerAt(0), 'narrow');
  assert.strictEqual(containerAt(320), 'narrow');
  assert.strictEqual(containerAt(380), 'narrow');
  assert.strictEqual(containerAt(600), 'single');
  // 768 is past md's 767 edge, so the first matching breakpoint is lg.
  assert.strictEqual(containerAt(768), 'double');
  assert.strictEqual(containerAt(1024), 'double');
  assert.strictEqual(containerAt(1536), 'triple');
  assert.strictEqual(containerAt(4000), 'triple');
});

test('layout tokens: container query sizes start at the reflow floor and are sorted', () => {
  assert.strictEqual(CONTAINER_QUERY_SIZES[0], 320);
  for (let i = 1; i < CONTAINER_QUERY_SIZES.length; i += 1) {
    assert.ok(CONTAINER_QUERY_SIZES[i] > CONTAINER_QUERY_SIZES[i - 1]);
  }
});
