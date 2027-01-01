// @ottili/foundation-design — subpath "./board"
//
// The board (Kanban), and the only part of it that is hard: what to do with a realtime event
// that arrives out of order.
//
// A board is the surface where two people drag the same card at the same time, and where a
// websocket delivers the second move before the first. Every card therefore carries a revision,
// every event names the revision it expects to replace, and an event that does not fit is
// classified rather than applied. "Last write wins" is a decision to let the slower network win,
// and on a board it is visible: a card walks backwards across the screen.

export const MODULE_ID = 'ottili.foundation.design/board' as const;

export interface BoardCard {
  readonly id: string;
  readonly columnId: string;
  /** Sparse ordering key. Gaps let a card be inserted between two others without renumbering. */
  readonly position: number;
  readonly revision: number;
  readonly companyId: string;
  readonly titleKey: string;
  readonly title: string;
}

export interface BoardColumn {
  readonly id: string;
  readonly titleKey: string;
  readonly limit: number | null;
}

export interface Board {
  readonly companyId: string;
  readonly columns: readonly BoardColumn[];
  readonly cards: readonly BoardCard[];
}

export type BoardEvent =
  | {
      readonly type: 'card_created';
      readonly card: BoardCard;
      readonly from_revision: 0;
    }
  | {
      readonly type: 'card_moved';
      readonly card_id: string;
      readonly company_id: string;
      readonly to_column: string;
      readonly to_position: number;
      readonly from_revision: number;
      readonly to_revision: number;
    }
  | {
      readonly type: 'card_updated';
      readonly card_id: string;
      readonly company_id: string;
      readonly title: string;
      readonly from_revision: number;
      readonly to_revision: number;
    }
  | {
      readonly type: 'card_deleted';
      readonly card_id: string;
      readonly company_id: string;
      readonly from_revision: number;
      readonly to_revision: number;
    };

export type BoardVerdict =
  | 'applied'
  | 'duplicate'
  | 'stale'
  | 'gap'
  | 'unknown_card'
  | 'foreign_company'
  | 'column_unknown'
  | 'limit_exceeded';

export interface BoardOutcome {
  readonly verdict: BoardVerdict;
  readonly board: Board;
  /** True when the client must refetch: it has provably missed an event it cannot reconstruct. */
  readonly resyncRequired: boolean;
}

const outcome = (verdict: BoardVerdict, board: Board, resync = false): BoardOutcome =>
  Object.freeze({ verdict, board, resyncRequired: resync });

function eventCompany(event: BoardEvent): string {
  return event.type === 'card_created' ? event.card.companyId : event.company_id;
}

function eventCardId(event: BoardEvent): string {
  return event.type === 'card_created' ? event.card.id : event.card_id;
}

/**
 * Apply one realtime event.
 *
 * The order of the checks is the whole design, and it is the same order the event inbox in
 * workstream G uses:
 *
 *   1. tenant, before anything is read — an event for another company is not a board event that
 *      happens to be wrong, it is a leak, and it must not even be classified against local state;
 *   2. existence;
 *   3. `to_revision <= current` is a replay the client already has — ignore it silently, because
 *      a websocket that reconnects and replays its buffer is normal, not an error;
 *   4. `from_revision !== current` is a gap — the client has provably missed an event, and no
 *      amount of applying this one repairs that. It asks for a resync instead of guessing.
 *
 * Only after all four does the event change anything.
 */
export function applyEvent(board: Board, event: BoardEvent): BoardOutcome {
  if (eventCompany(event) !== board.companyId) return outcome('foreign_company', board);

  const id = eventCardId(event);
  const current = board.cards.find((c) => c.id === id) ?? null;

  if (event.type === 'card_created') {
    if (current !== null) {
      return current.revision >= event.card.revision
        ? outcome('duplicate', board)
        : outcome('gap', board, true);
    }
    if (!board.columns.some((c) => c.id === event.card.columnId)) {
      return outcome('column_unknown', board);
    }
    return outcome(
      'applied',
      Object.freeze({ ...board, cards: Object.freeze([...board.cards, event.card]) }),
    );
  }

  if (current === null) {
    // A move or update for a card this client has never seen means the create was missed.
    return outcome('unknown_card', board, true);
  }
  if (event.to_revision <= current.revision) {
    return outcome(event.to_revision === current.revision ? 'duplicate' : 'stale', board);
  }
  if (event.from_revision !== current.revision) {
    return outcome('gap', board, true);
  }

  switch (event.type) {
    case 'card_moved': {
      const column = board.columns.find((c) => c.id === event.to_column);
      if (column === undefined) return outcome('column_unknown', board);
      const occupancy = board.cards.filter(
        (c) => c.columnId === event.to_column && c.id !== event.card_id,
      ).length;
      if (column.limit !== null && occupancy >= column.limit) {
        // The limit is reported, not enforced by dropping the event: the server already accepted
        // the move, and a client that refused it would show a board nobody else is looking at.
        return outcome(
          'limit_exceeded',
          replaceCard(board, {
            ...current,
            columnId: event.to_column,
            position: event.to_position,
            revision: event.to_revision,
          }),
        );
      }
      return outcome(
        'applied',
        replaceCard(board, {
          ...current,
          columnId: event.to_column,
          position: event.to_position,
          revision: event.to_revision,
        }),
      );
    }
    case 'card_updated':
      return outcome(
        'applied',
        replaceCard(board, { ...current, title: event.title, revision: event.to_revision }),
      );
    case 'card_deleted':
      return outcome(
        'applied',
        Object.freeze({
          ...board,
          cards: Object.freeze(board.cards.filter((c) => c.id !== event.card_id)),
        }),
      );
  }
}

function replaceCard(board: Board, card: BoardCard): Board {
  return Object.freeze({
    ...board,
    cards: Object.freeze(board.cards.map((c) => (c.id === card.id ? Object.freeze(card) : c))),
  });
}

/**
 * Apply a burst of events that may have arrived in any order.
 *
 * Events are sorted by target revision per card before they are applied, which repairs simple
 * transposition — the common case, where two updates raced through one connection. It does not
 * invent the missing middle of a gap: if a hole remains after sorting, the outcome still asks
 * for a resync, because a board reconstructed across a hole is a board that shows a card in a
 * column nobody moved it to.
 */
export function applyBurst(
  board: Board,
  events: readonly BoardEvent[],
): {
  readonly board: Board;
  readonly verdicts: readonly BoardVerdict[];
  readonly resyncRequired: boolean;
} {
  const ordered = [...events].sort((a, b) => {
    const cardA = eventCardId(a);
    const cardB = eventCardId(b);
    if (cardA !== cardB) return cardA < cardB ? -1 : 1;
    const revA = a.type === 'card_created' ? a.card.revision : a.to_revision;
    const revB = b.type === 'card_created' ? b.card.revision : b.to_revision;
    return revA - revB;
  });
  let next = board;
  let resync = false;
  const verdicts: BoardVerdict[] = [];
  for (const event of ordered) {
    const result = applyEvent(next, event);
    next = result.board;
    resync = resync || result.resyncRequired;
    verdicts.push(result.verdict);
  }
  return { board: next, verdicts: Object.freeze(verdicts), resyncRequired: resync };
}

// ------------------------------------------------------------------------------- local moves

export interface PendingMove {
  readonly cardId: string;
  readonly toColumn: string;
  readonly toPosition: number;
  readonly baseRevision: number;
}

/**
 * Start an optimistic move.
 *
 * The base revision is captured now and compared when the server answers. Without it, a move
 * that the server rejected and a move that the server accepted look identical on the client,
 * and the card quietly stays where the person dropped it.
 */
export function beginMove(
  board: Board,
  cardId: string,
  toColumn: string,
  toPosition: number,
): { readonly board: Board; readonly pending: PendingMove | null } {
  const card = board.cards.find((c) => c.id === cardId);
  if (card === undefined || !board.columns.some((c) => c.id === toColumn)) {
    return { board, pending: null };
  }
  return {
    board: replaceCard(board, { ...card, columnId: toColumn, position: toPosition }),
    pending: Object.freeze({
      cardId,
      toColumn,
      toPosition,
      baseRevision: card.revision,
    }),
  };
}

export type MoveSettlement = 'confirmed' | 'conflict';

/**
 * Settle an optimistic move against what the server actually recorded.
 *
 * A confirmation must match both the base revision and the destination. A server that accepted
 * the move but placed the card somewhere else — because a rule reordered it — is a conflict, not
 * a confirmation: the person needs to see where it went.
 */
export function settleMove(
  pending: PendingMove,
  server: {
    readonly from_revision: number;
    readonly to_column: string;
    readonly to_position: number;
  },
): MoveSettlement {
  return pending.baseRevision === server.from_revision &&
    pending.toColumn === server.to_column &&
    pending.toPosition === server.to_position
    ? 'confirmed'
    : 'conflict';
}

/** Cards of one column in render order. Ties break on id so two clients agree. */
export function columnCards(board: Board, columnId: string): readonly BoardCard[] {
  return Object.freeze(
    board.cards
      .filter((c) => c.columnId === columnId)
      .sort((a, b) =>
        a.position === b.position ? (a.id < b.id ? -1 : 1) : a.position - b.position,
      ),
  );
}
