import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D } from "three/webgpu";
import { attribute, varying, vec4, materialColor } from "three/tsl";
import { boardIntersection, GO_BOARD_TOP } from "./scene-geometry.js";
import { stoneRadius } from "./stone-size.js";
import { STONE_BOTTOM } from "./stone-shape.js";

export const CAPTURE_HOLD_MS = 70;
export const CAPTURE_DURATION_MS = 300;
const smooth = t => t * t * (3 - 2 * t);

export function stoneCapturePose(elapsed) {
  const time = Math.max(0, elapsed);
  const lift = Math.min(1, Math.max(0, (time - CAPTURE_HOLD_MS) / (CAPTURE_DURATION_MS - CAPTURE_HOLD_MS)));
  const fade = Math.min(1, Math.max(0, (time - CAPTURE_DURATION_MS / 2) / (CAPTURE_DURATION_MS / 2)));
  return { lift: 1.5 * smooth(lift), opacity: 1 - smooth(fade), finished: time >= CAPTURE_DURATION_MS };
}

// A genuine forward placement adds one stone and can only remove the opponent.
// Move number and game identity distinguish undo/resume/navigation from captures.
export function goCaptureTransition({ before, after, lastIndex, gameKey, previousGameKey,
  move, previousMove, enabled = true }) {
  const consecutive = enabled && Boolean(gameKey) && gameKey === previousGameKey &&
    move === previousMove + 1 && before.length === after.length;
  const result = { consecutive, captured: [] };
  if (!consecutive) return result;
  const color = after[lastIndex];
  if ((color !== 1 && color !== 2) || before[lastIndex] !== 0) return result;
  const removed = [];
  for (let i = 0; i < after.length; i++) {
    if (before[i] === after[i] || i === lastIndex) continue;
    if (before[i] === 3 - color && after[i] === 0) removed.push({ index: i, color: before[i] });
    else return result;
  }
  return { consecutive, captured: removed };
}

function captureMaterial(base) {
  const material = base.clone();
  material.transparent = true;
  material.depthWrite = false;
  const opacity = varying(attribute("goCaptureOpacity", "float"));
  material.colorNode = vec4(materialColor.rgb, opacity);
  return material;
}

export function createGoCaptureStones({ parent, geometry, materials, fadingShadows }) {
  const entries = new Map(), dummy = new Object3D();
  const batches = materials.map(base => {
    const shape = geometry.clone();
    shape.setAttribute("goCaptureOpacity", new InstancedBufferAttribute(new Float32Array(361), 1).setUsage(DynamicDrawUsage));
    const batch = new InstancedMesh(shape, captureMaterial(base), 361);
    batch.instanceMatrix.setUsage(DynamicDrawUsage);
    batch.castShadow = batch.receiveShadow = true;
    batch.frustumCulled = false;
    batch.count = 0;
    batch.visible = false;
    parent.add(batch);
    return batch;
  });

  return {
    add(stones, size, now) {
      for (const stone of stones) entries.set(stone.index, { ...stone, size, started: now });
    },
    removeOccupied(pieces) {
      for (const [index] of entries) if (pieces[index] !== 0) entries.delete(index);
    },
    update(now) {
      if (!entries.size && batches.every(batch => batch.count === 0)) return { active: false, changed: false };
      const counts = [0, 0];
      if (fadingShadows) fadingShadows.value = 0;
      for (const batch of batches) batch.instanceMatrix.clearUpdateRanges();
      for (const [index, stone] of entries) {
        const pose = stoneCapturePose(now - stone.started);
        if (pose.finished) { entries.delete(index); continue; }
        if (fadingShadows && pose.opacity < 1) fadingShadows.value = 1;
        const radius = stoneRadius(stone.size);
        const point = boardIntersection(Math.floor(index / stone.size), index % stone.size, stone.size);
        dummy.position.set(point.x, GO_BOARD_TOP + (STONE_BOTTOM + pose.lift) * radius, point.z);
        dummy.quaternion.identity();
        dummy.scale.setScalar(radius);
        dummy.updateMatrix();
        const batch = batches[stone.color - 1], slot = counts[stone.color - 1]++;
        batch.setMatrixAt(slot, dummy.matrix);
        batch.geometry.getAttribute("goCaptureOpacity").setX(slot, pose.opacity);
      }
      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        batch.count = counts[i];
        batch.visible = counts[i] > 0;
        if (batch.count) {
          batch.instanceMatrix.addUpdateRange(0, batch.count * 16);
          batch.instanceMatrix.needsUpdate = true;
          const opacity = batch.geometry.getAttribute("goCaptureOpacity");
          opacity.clearUpdateRanges(); opacity.addUpdateRange(0, batch.count); opacity.needsUpdate = true;
        }
      }
      return { active: entries.size > 0, changed: true };
    },
    clear() {
      const changed = entries.size > 0 || batches.some(batch => batch.count > 0);
      entries.clear();
      if (fadingShadows) fadingShadows.value = 0;
      for (const batch of batches) { batch.count = 0; batch.visible = false; }
      return changed;
    },
    dispose() {
      this.clear();
      for (const batch of batches) {
        batch.removeFromParent();
        batch.dispose(); batch.geometry.dispose(); batch.material.dispose();
      }
    },
  };
}
