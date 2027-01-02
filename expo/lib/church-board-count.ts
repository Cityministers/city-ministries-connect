/** How many things on a church's board still wait for an answer: posts, prayers and people asking to join. */
export function waitingCount(board: {
  waiting: readonly unknown[];
  prayers: readonly unknown[];
  requests: readonly unknown[];
}): number {
  return board.waiting.length + board.prayers.length + board.requests.length;
}
