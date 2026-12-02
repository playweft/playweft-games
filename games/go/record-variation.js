import { createGoReplayFrame, goRecordToReview } from "./history.js";
import { applySoloGoAction } from "./solo.js";

// One disposable variation. The source record, its result and resume snapshot
// never enter the write path; stepping back only replaces the trial's tail.
export function createGoRecordVariation(record, originalFrames) {
  let frames = originalFrames, origin;
  const states = new Map();
  return {
    get active() { return origin !== undefined; },
    get origin() { return origin; },
    get frames() { return frames; },
    get record() {
      return { ...record, moves: frames.slice(1).map(frame => ({
        color: frame.move.color === 1 ? "B" : "W",
        pass: frame.move.pass, row: frame.move.row, column: frame.move.column,
        elapsedFromStartMs: frame.elapsedFromStartMs,
      })) };
    },
    play(index, action) {
      if (!Number.isInteger(index) || !frames[index] || action.type !== "play") {
        return { accepted: false, error: { code: "INVALID_ACTION" } };
      }
      const source = states.get(index) ?? goRecordToReview({
        ...record, settings: { ...record.settings, opponent: "local" },
      }, index)?.state;
      if (!source) return { accepted: false, error: { code: "INVALID_ACTION" } };
      const position = {
        ...source, settings: { ...source.settings, opponent: "local" },
        phase: "playing", ended: false, current: frames[index].current,
        // A final double pass may also be explored. Historical ko and the
        // first pass remain intact; only the completed scoring session resets.
        consecutivePasses: source.phase === "scoring" ? 0 : source.consecutivePasses,
        turnStartedAt: 0,
      };
      const result = applySoloGoAction(position, action, { now: 0 });
      if (!result.accepted) return result;
      const next = result.state;
      const frame = createGoReplayFrame(next, {
        number: next.moves, color: position.current === position.blackIndex ? 1 : 2,
        pass: false, row: action.row, column: action.column,
      });
      origin = Math.min(origin ?? index, index);
      frames = [...frames.slice(0, index + 1), frame];
      for (const key of states.keys()) if (key > index) states.delete(key);
      states.set(index + 1, next);
      return result;
    },
    reset() {
      const index = origin;
      frames = originalFrames; origin = undefined; states.clear();
      return index;
    },
  };
}
