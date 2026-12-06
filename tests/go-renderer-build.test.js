import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { build } from "vite";
import config from "../vite.config.js";

test("production loads neither backend in the lobby and keeps backend downloads independent", async () => {
  const result = await build({ ...config, configFile: false, logLevel: "silent",
    plugins: [], build: { ...config.build, write: false } });
  const chunks = result.output.filter(output => output.type === "chunk");
  const byFile = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
  function dependencies(file, seen = new Set()) {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const child of byFile.get(file)?.imports ?? []) dependencies(child, seen);
    return seen;
  }
  const find = name => {
    const chunk = chunks.find(chunk => chunk.name === name);
    assert.ok(chunk, `${name} remains a separate production chunk`);
    return chunk;
  };
  const home = find("go"), runtime = find("runtime"), scene = find("board-scene");
  const gpu = find("WebGPUBackend"), gl = find("WebGLBackend");
  const homeFiles = dependencies(home.fileName);
  assert.equal(homeFiles.has(runtime.fileName), false, "match controls warm only after load");
  const homeModules = [...homeFiles].flatMap(file => Object.keys(byFile.get(file)?.modules ?? {}));
  for (const module of ["runtime.js", "solo.js", "history.js", "record-review.js", "result-dialog.js", "scene-view.js"]) {
    assert.equal(homeModules.some(id => id.endsWith(`/games/go/${module}`)), false, `${module} stays out of the entry`);
  }
  for (const file of homeFiles) {
    for (const css of byFile.get(file)?.viteMetadata?.importedCss ?? []) {
      assert.equal(runtime.viteMetadata?.importedCss?.has(css), false, "match CSS is not an entry stylesheet");
    }
  }
  for (const entry of [home, scene]) {
    const files = dependencies(entry.fileName);
    assert.equal(files.has(gpu.fileName), false);
    assert.equal(files.has(gl.fileName), false);
  }
  assert.equal(dependencies(home.fileName).has(scene.fileName), false);
  assert.equal(dependencies(gpu.fileName).has(gl.fileName), false);
  assert.equal(dependencies(gl.fileName).has(gpu.fileName), false);
  const modules = chunks.flatMap(chunk => Object.keys(chunk.modules));
  assert.equal(modules.some(id => id.includes("/node_modules/three/build/")), false,
    "scene, addons, TSL and backends share one source-module core");

  const alreadyLoaded = dependencies(home.fileName);
  function downloadSize(...entries) {
    const files = new Set(entries.flatMap(entry => [...dependencies(entry.fileName)]));
    let bytes = 0;
    for (const file of files) if (!alreadyLoaded.has(file)) bytes += gzipSync(byFile.get(file).code).length;
    return bytes;
  }
  console.info("Go renderer incremental gzip bytes:", {
    webgpu: downloadSize(scene, gpu), webgl2: downloadSize(scene, gl),
    both: downloadSize(scene, gpu, gl),
  });
});
