import test from "node:test";
import assert from "node:assert/strict";
import { goRecordToReview, goRecordAnalysisKey } from "../games/go/history.js";
import { createGoRecordVariation } from "../games/go/record-variation.js";
import { goAiPosition, isGoAiTurn } from "../games/go/ai-position.js";

function record(points, settings = {}) {
  return {
    id: "original", matchId: "original", createdAt: 1000,
    settings: { size: 9, rules: "chinese", komi: 7, handicap: 0,
      blackMode: "player1", opponent: "ai", ...settings },
    moves: points.map((point, index) => ({ color: index % 2 ? "W" : "B",
      ...(point ? { row: point[0], column: point[1] } : { pass: true }),
      elapsedFromStartMs: (index + 1) * 1000 })),
    result: { winnerColor: "B" }, resume: { state: { ended: true } },
    analysis: { formatVersion: 1, key: "original", results: [{ blackWinRate: .6 }] },
  };
}
const play = (variation, index, row, column) => variation.play(index, { type: "play", row, column });

test("trial moves alternate from the selected frame, preserve clocks and never modify the original record", () => {
  const source = record([[1, 1], [9, 9], [2, 2], [8, 8]]);
  const original = structuredClone(source), replay = goRecordToReview(source);
  const frames = structuredClone(replay.frames), trial = createGoRecordVariation(source, replay.frames);
  assert.equal(trial.active, false);
  let result = play(trial, 1, 4, 4);
  assert.equal(result.accepted, true);
  assert.equal(trial.active, true);
  assert.equal(trial.origin, 1);
  assert.equal(trial.frames.length, 3);
  assert.equal(result.state.board[3][3], 2, "White follows the selected Black move");
  assert.equal(result.state.board[8][8], 0, "original future moves are not included");
  assert.equal(isGoAiTurn(result.state), false, "the original AI opponent never takes over a trial");
  assert.deepEqual(result.state.timeUsed, replay.frames[1].timeUsed);
  result = play(trial, 2, 5, 5);
  assert.equal(result.state.board[4][4], 1);
  assert.deepEqual(result.state.timeUsed, replay.frames[1].timeUsed);
  assert.equal(trial.frames.at(-1).elapsedFromStartMs, replay.frames[1].elapsedFromStartMs);
  assert.deepEqual(source, original);
  assert.deepEqual(replay.frames, frames);
  assert.notEqual(goRecordAnalysisKey(trial.record, "model"), goRecordAnalysisKey(source, "model"));
  assert.equal(trial.reset(), 1);
  assert.equal(trial.frames, replay.frames);
  assert.equal(trial.active, false);
});

test("stepping backward and playing replaces only the disposable tail, including branching earlier than the first trial", () => {
  const source = record([[1, 1], [9, 9], [2, 2]]), replay = goRecordToReview(source);
  const trial = createGoRecordVariation(source, replay.frames);
  play(trial, 2, 4, 4); play(trial, 3, 5, 5);
  assert.equal(play(trial, 2, 3, 3).accepted, true);
  assert.equal(trial.frames.length, 4);
  assert.equal(trial.frames.at(-1).board[3][3], 0);
  assert.equal(trial.frames.at(-1).board[4][4], 0);
  assert.equal(trial.frames.at(-1).board[2][2], 1);
  play(trial, 0, 7, 7);
  assert.equal(trial.origin, 0);
  assert.equal(trial.frames.length, 2);
  assert.equal(trial.frames.at(-1).board[0][0], 0);
  assert.equal(trial.reset(), 0);
  assert.equal(play(trial, 3, 6, 6).accepted, true);
  assert.equal(trial.frames.at(-1).board[1][1], 1, "reset restores the original timeline");
  assert.equal(trial.frames.at(-1).board[6][6], 0);
});

test("trials reuse capture, suicide and ko rules, and rejected moves leave the timeline unchanged", () => {
  const source = record([[1, 2], [1, 1]]), replay = goRecordToReview(source);
  const trial = createGoRecordVariation(source, replay.frames);
  const capture = play(trial, 2, 2, 1);
  assert.equal(capture.accepted, true);
  assert.equal(capture.state.board[0][0], 0);
  assert.deepEqual(capture.state.captures, [1, 0]);
  const previous = trial.frames;
  assert.equal(play(trial, 3, 1, 1).error.code, "SUICIDE");
  assert.equal(play(trial, 3, 1, 2).error.code, "OCCUPIED");
  assert.equal(trial.frames, previous);

  const koRecord = record([[1, 2], [1, 3], [2, 1], [2, 4], [3, 2], [3, 3], [9, 9], [2, 2], [2, 3]]);
  const koReplay = goRecordToReview(koRecord), koTrial = createGoRecordVariation(koRecord, koReplay.frames);
  assert.equal(play(koTrial, 9, 2, 2).error.code, "KO", "reconstruct the board before the selected move");
  assert.equal(koTrial.active, false);
  assert.equal(play(koTrial, 9, 8, 8).accepted, true);
  assert.equal(play(koTrial, 10, 7, 7).accepted, true);
  assert.equal(play(koTrial, 11, 2, 2).accepted, true);
  const frames = koTrial.frames, frame = frames.at(-1);
  const position = goAiPosition({ ...koReplay.state, ...frame, moves: frame.moveNumber }, frames);
  assert.equal(position.moveHistory.length, 12);
  assert.equal(position.previousBoard[1][2], "black");
  assert.equal(position.board[1][2], null);
});

test("finished double-pass records and handicap games can be explored with the correct color", () => {
  const source = record([[1, 1], null, null]), replay = goRecordToReview(source);
  assert.equal(replay.state.phase, "scoring");
  const trial = createGoRecordVariation(source, replay.frames);
  assert.equal(play(trial, 3, 4, 4).accepted, true);
  assert.equal(trial.frames.at(-1).board[3][3], 2);
  const handicap = record([], { handicap: 2, blackMode: "player2" });
  const initial = goRecordToReview(handicap), variation = createGoRecordVariation(handicap, initial.frames);
  const result = play(variation, 0, 5, 5);
  assert.equal(result.state.blackIndex, 2);
  assert.equal(result.state.board[4][4], 2, "White plays first after the handicap placement");
  assert.equal(result.state.board.flat().filter(color => color === 1).length, 2);
  assert.equal(goRecordToReview(source, -1), undefined);
  assert.equal(goRecordToReview(source, 4), undefined);
});
