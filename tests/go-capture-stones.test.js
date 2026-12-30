import test from "node:test";
import assert from "node:assert/strict";
import { Group, Matrix4, Vector3, Quaternion } from "three/webgpu";
import { createGoStoneGeometry, STONE_BOTTOM } from "../games/go/stone-shape.js";
import { createGoStoneMaterials } from "../games/go/scene-materials.js";
import { stoneRadius } from "../games/go/stone-size.js";
import { GO_BOARD_TOP, boardIntersection } from "../games/go/scene-geometry.js";
import { CAPTURE_HOLD_MS, CAPTURE_DURATION_MS, stoneCapturePose,
  goCaptureTransition, createGoCaptureStones } from "../games/go/capture-stones.js";

test("captured stones hold for 70 ms, lift without reversing and fade only in the second half", () => {
  for (const ms of [0, 20, 69, CAPTURE_HOLD_MS]) {
    assert.deepEqual(stoneCapturePose(ms), { lift: 0, opacity: 1, finished: false });
  }
  let previous = stoneCapturePose(0);
  for (let ms = 0; ms <= CAPTURE_DURATION_MS; ms++) {
    const pose = stoneCapturePose(ms);
    assert.ok(pose.lift >= previous.lift && pose.lift <= 1.5);
    assert.ok(pose.opacity <= previous.opacity && pose.opacity >= 0);
    if (ms <= CAPTURE_DURATION_MS / 2) assert.equal(pose.opacity, 1);
    previous = pose;
  }
  assert.deepEqual(stoneCapturePose(CAPTURE_DURATION_MS), { lift: 1.5, opacity: 0, finished: true });
  assert.deepEqual(stoneCapturePose(5000), stoneCapturePose(CAPTURE_DURATION_MS));
});

test("only a genuine next move captures the opponent; undo, restore, skip and reduced motion do not", () => {
  const options = { before: [1, 2, 2, 0, 0], after: [1, 0, 0, 1, 0], lastIndex: 3,
    gameKey: "game", previousGameKey: "game", previousMove: 8, move: 9 };
  assert.deepEqual(goCaptureTransition(options).captured, [{ index: 1, color: 2 }, { index: 2, color: 2 }]);
  assert.deepEqual(goCaptureTransition({ ...options, before: [2, 1, 1, 0, 0], after: [2, 0, 0, 2, 0] }).captured,
    [{ index: 1, color: 1 }, { index: 2, color: 1 }]);
  for (const changed of [{ move: 7 }, { move: 8 }, { move: 10 }, { gameKey: "new" },
    { previousGameKey: undefined }, { before: [] }, { enabled: false }]) {
    const transition = goCaptureTransition({ ...options, ...changed });
    assert.equal(transition.consecutive, false);
    assert.deepEqual(transition.captured, []);
  }
  for (const after of [[0, 2, 2, 1, 0], [1, 0, 0, 1, 1], [1, 1, 0, 1, 0]]) {
    assert.deepEqual(goCaptureTransition({ ...options, after }).captured, []);
  }
  assert.deepEqual(goCaptureTransition({ ...options, after: options.before, lastIndex: -1 }).captured, []);
});

function harness() {
  const parent = new Group(), geometry = createGoStoneGeometry(), materials = createGoStoneMaterials();
  const fadingShadows = { value: 0 };
  const layer = createGoCaptureStones({ parent, geometry, materials, fadingShadows });
  return { layer, parent, materials, fadingShadows, batches: parent.children,
    close() { layer.dispose(); geometry.dispose(); materials.forEach(material => material.dispose()); } };
}

test("visual capture instances keep their exact radius and orientation, moving only along the board normal", () => {
  const h = harness();
  try {
    h.layer.add([{ index: 8, color: 2 }], 19, 1000);
    const batch = h.batches[1], matrix = new Matrix4(), position = new Vector3(), scale = new Vector3(), rotation = new Quaternion();
    const point = boardIntersection(0, 8, 19), radius = stoneRadius(19);
    for (const ms of [0, 70, 100, 200, 299]) {
      assert.equal(h.layer.update(1000 + ms).active, true);
      batch.getMatrixAt(0, matrix); matrix.decompose(position, rotation, scale);
      assert.ok(Math.abs(position.x - point.x) < 1e-7);
      assert.ok(Math.abs(position.z - point.z) < 1e-7);
      assert.ok(Math.abs(position.y - GO_BOARD_TOP - (STONE_BOTTOM + stoneCapturePose(ms).lift) * radius) < 1e-7);
      for (const value of scale) assert.ok(Math.abs(value - radius) < 1e-7);
      assert.ok(rotation.angleTo(new Quaternion()) < 1e-7);
      assert.ok(Math.abs(batch.geometry.getAttribute("goCaptureOpacity").getX(0) - stoneCapturePose(ms).opacity) < 1e-7);
    }
    assert.equal(batch.material.depthWrite, false);
    assert.equal(batch.material.transparent, true);
    assert.ok(batch.material.colorNode, "shadow coverage uses the same smooth opacity as the visible stone");
    assert.equal(h.fadingShadows.value, 1);
    assert.equal(h.materials[1].transparent, false, "live stones retain their opaque base material");
    assert.equal(h.layer.update(1300).active, false);
    assert.equal(batch.count, 0); assert.equal(batch.visible, false);
    assert.equal(h.fadingShadows.value, 0, "idle shadows do not read caster opacity");
    assert.deepEqual(h.layer.update(1301), { active: false, changed: false }, "no idle frame work");
  } finally { h.close(); }
});

test("rapid moves retain independent fades, reoccupied points remove ghosts and clearing releases all instances", () => {
  const h = harness();
  try {
    h.layer.add([{ index: 1, color: 1 }, { index: 2, color: 1 }], 19, 0);
    h.layer.add([{ index: 3, color: 2 }], 19, 100);
    h.layer.update(200);
    assert.equal(h.batches[0].count, 2); assert.equal(h.batches[1].count, 1);
    const pieces = Array(361).fill(0); pieces[2] = 2;
    h.layer.removeOccupied(pieces); h.layer.update(210);
    assert.equal(h.batches[0].count, 1);
    h.layer.update(320);
    assert.equal(h.batches[0].count, 0); assert.equal(h.batches[1].count, 1);
    assert.equal(h.layer.clear(), true);
    assert.equal(h.layer.clear(), false);
    assert.deepEqual(h.layer.update(321), { active: false, changed: false });
    assert.ok(h.batches.every(batch => batch.count === 0 && !batch.visible));
  } finally { h.close(); }
  assert.equal(h.parent.children.length, 0);
});
