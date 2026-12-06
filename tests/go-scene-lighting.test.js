import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { DataTexture, DataUtils, EquirectangularReflectionMapping, Scene } from "three/webgpu";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { createGoStoneMaterials, createBowlStoneMaterial } from "../games/go/scene-materials.js";
import { createGoRecommendationMarker } from "../games/go/recommendation-marker.js";
import { createGoLighting } from "../games/go/scene-lighting.js";

function harness(backend = { isWebGPUBackend: true }, supported = true) {
  const scene = new Scene(), source = new DataTexture();
  let complete, fail, requests = 0, invalidations = 0, disposals = 0;
  source.addEventListener("dispose", () => { disposals++; });
  const lighting = createGoLighting(scene, { backend, hasFeature: () => supported }, {
    environmentUrl: "studio.hdr", invalidate() { invalidations++; },
    loader: { load(url, onLoad, _progress, onError) {
      assert.equal(url, "studio.hdr"); requests++; complete = onLoad; fail = onError;
      return source;
    } },
  });
  return { scene, source, lighting, complete: () => complete(source), fail: () => fail(new Error("offline")),
    get requests() { return requests; }, get invalidations() { return invalidations; },
    get disposals() { return disposals; } };
}

test("the bundled small environment retains HDR radiance instead of a tone-mapped preview", async () => {
  const bytes = await readFile(new URL("../games/go/assets/studio-light-256.hdr", import.meta.url));
  assert.ok(bytes.length < 128_000, "keep the lighting download small");
  const source = new HDRLoader().createDataTexture(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  try {
    assert.equal(source.image.width, 256); assert.equal(source.image.height, 128);
    const values = Array.from(source.image.data, DataUtils.fromHalfFloat);
    assert.ok(values.every(value => Number.isFinite(value) && value >= 0));
    assert.ok(values.some(value => value > 1), "retain light source brightness above display white");
  } finally { source.dispose(); }
});

test("unsupported render targets skip the HDR download and use a single diffuse fallback", () => {
  const h = harness({ isWebGLBackend: true }, false);
  assert.equal(h.requests, 0);
  assert.equal(h.scene.environment, null);
  assert.equal(h.scene.children.filter(child => child.isHemisphereLight).length, 1);
  h.lighting.dispose(); assert.equal(h.scene.children.length, 0);
});

test("materials inherit one loaded environment without duplicate sky fill on either backend", () => {
  for (const backend of [{ isWebGPUBackend: true }, { isWebGLBackend: true }]) {
    const h = harness(backend);
    assert.equal(h.scene.environment, null, "wait for decoded lighting data");
    h.complete();
    assert.equal(h.requests, 1); assert.equal(h.invalidations, 1);
    assert.equal(h.scene.environment, h.source);
    assert.equal(h.source.mapping, EquirectangularReflectionMapping);
    assert.equal(h.scene.children.some(child => child.isHemisphereLight), false);
    const stones = createGoStoneMaterials(), marker = createGoRecommendationMarker();
    for (const material of [...stones, ...stones.map(createBowlStoneMaterial),
      ...stones.map(stone => stone.clone()), marker.material]) {
      assert.equal(material.envMap, null);
      assert.equal(material.envMapIntensity, 1, "no per-material light compensation");
      material.dispose();
    }
    for (const stone of stones) {
      assert.equal(stone.metalness, 0); assert.equal(stone.transmission, 0); assert.equal(stone.clearcoat, 0);
    }
    marker.geometry.dispose(); h.lighting.dispose();
    assert.equal(h.scene.environment, null); assert.equal(h.disposals, 1);
  }
});

test("an HDR download failure remains playable with shared diffuse light", t => {
  t.mock.method(console, "warn", () => {});
  const h = harness(); h.fail();
  assert.equal(h.scene.environment, null);
  assert.equal(h.scene.children.filter(child => child.isHemisphereLight).length, 1);
  assert.equal(h.invalidations, 1); assert.equal(h.requests, 1);
  h.lighting.dispose(); assert.equal(h.scene.children.length, 0);
});

test("a late environment cannot reattach lighting or trigger a frame after disposal", () => {
  const h = harness(); h.lighting.dispose(); h.complete();
  assert.equal(h.scene.environment, null); assert.equal(h.scene.children.length, 0);
  assert.equal(h.invalidations, 0);
  assert.ok(h.disposals >= 1);
});
