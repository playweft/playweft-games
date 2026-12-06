import assert from "node:assert/strict";
import test from "node:test";
import { createGoRenderer } from "../games/go/renderer.js";

function harness({ gpu = {}, failGPU = false, failGL = false, failImport = false } = {}) {
  const loaded = [], instances = [];
  class GPU {
    constructor(parameters) { this.parameters = parameters; this.api = "webgpu"; }
    dispose() { this.disposed = true; }
  }
  class GL extends GPU {
    constructor(parameters) { super(parameters); this.api = "webgl2"; this.gl = {}; }
  }
  class RendererClass {
    constructor(backend, parameters) {
      this.backend = backend; this.parameters = parameters; instances.push(this);
    }
    async init() {
      if (this.backend.api === "webgpu" ? failGPU : failGL) throw new Error(this.backend.api);
      this.ready = true;
    }
    dispose() { assert.ok(this.ready, "failed initialization must not restart via Renderer.dispose()"); }
  }
  return { loaded, instances, dependencies: { gpu, RendererClass,
    async loadWebGPU() {
      loaded.push("webgpu");
      if (failImport) throw new Error("backend download failed");
      return { default: GPU };
    },
    async loadWebGL() { loaded.push("webgl2"); return { default: GL }; },
  } };
}

test("WebGPU success never downloads the fallback and retains scene options", async () => {
  const h = harness();
  const options = { antialias: true, alpha: false, powerPreference: "low-power" };
  const renderer = await createGoRenderer(options, h.dependencies);
  assert.deepEqual(h.loaded, ["webgpu"]);
  assert.equal(renderer.ready, true);
  assert.deepEqual(renderer.parameters, options);
  assert.deepEqual(renderer.backend.parameters, options);
  assert.ok(renderer.library.getToneMappingFunction(4), "retain ACES tone mapping");
});

test("missing WebGPU or forced recovery downloads only WebGL 2", async () => {
  for (const [options, environment] of [[{}, { gpu: null }], [{ forceWebGL: true }, {}]]) {
    const h = harness(environment);
    const renderer = await createGoRenderer(options, h.dependencies);
    assert.deepEqual(h.loaded, ["webgl2"]);
    assert.equal(renderer.backend.api, "webgl2");
    assert.equal(renderer.ready, true);
  }
});

test("adapter or device initialization failure loads a fresh fallback exactly once", async () => {
  const h = harness({ failGPU: true });
  const renderer = await createGoRenderer({}, h.dependencies);
  assert.deepEqual(h.loaded, ["webgpu", "webgl2"]);
  assert.equal(h.instances[0].backend.disposed, true);
  assert.equal(renderer, h.instances[1]);
  assert.equal(renderer.ready, true);
});

test("a failed WebGPU chunk download can still use the fallback", async () => {
  const h = harness({ failImport: true });
  const renderer = await createGoRenderer({}, h.dependencies);
  assert.deepEqual(h.loaded, ["webgpu", "webgl2"]);
  assert.equal(h.instances.length, 1);
  assert.equal(renderer.backend.api, "webgl2");
});

test("failure of both backends rejects for the DOM fallback instead of retrying", async () => {
  const h = harness({ failGPU: true, failGL: true });
  await assert.rejects(createGoRenderer({}, h.dependencies), /webgl2/);
  assert.deepEqual(h.loaded, ["webgpu", "webgl2"]);
  assert.equal(h.instances.every(renderer => renderer.backend.disposed), true);
});
