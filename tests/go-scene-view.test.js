import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { createGoSceneView } from "../games/go/scene-view.js";

function harness() {
  const browser = new Window();
  browser.document.body.innerHTML = '<main><div class="table-layout">Old board</div></main>';
  const root = browser.document.querySelector("main");
  let resolve, reject, calls = 0, options, timer;
  let created = 0, disposed = 0;
  const initializers=[];
  browser.setTimeout = callback => { timer=callback; return 1; };
  browser.clearTimeout = () => { timer=undefined; };
  browser.queueMicrotask = callback => Promise.resolve().then(callback);
  const visible = [], pending = [];
  const scene = { setVisible: value => visible.push(value), getIntersection: () => ({ row:2,column:3 }),
    dispose: () => { disposed++; } };
  const view = createGoSceneView({ root, onPending: value => pending.push(value),
    load: () => { calls++; return new Promise((yes,no) => { resolve=yes;reject=no; }); },
  });
  return { root,view,visible,pending,get options(){return options;},get calls(){return calls;},
    resolve({ asynchronous = false } = {}) { resolve({createGoBoardScene: config => {
      created++; options=config;
      return asynchronous ? new Promise(yes => initializers.push(() => yes(scene))) : scene;
    }}); },
    initialize() { initializers.shift()?.(); },
    get created(){return created;},get disposed(){return disposed;},
    reject, fail() { reject(new Error("no WebGL")); },
    recoverFallback() { timer?.(); },get hasTimer(){return !!timer;},
    background(hidden) {
      Object.defineProperty(browser.document,"hidden",{configurable:true,value:hidden});
      browser.document.dispatchEvent(new browser.Event("visibilitychange"));
    },
    close: () => { view.dispose();return browser.happyDOM.abort(); },
  };
}
async function flush() { for(let i=0;i<12;i++) await Promise.resolve(); }

test("the old board stays covered until the first rendered frame, not merely the module load", async () => {
  const h=harness();
  try {
    h.view.setVisible(false);
    assert.equal(h.calls,0);
    h.view.setVisible(true);
    assert.ok(h.root.classList.contains("scene-loading"));
    assert.equal(h.root.getAttribute("aria-busy"),"true");
    assert.equal(h.pending.at(-1),true,"the shared loading page follows scene preparation");
    h.resolve(); await flush();
    assert.ok(h.root.classList.contains("scene-loading"));
    h.options.onReady();
    assert.equal(h.pending.at(-1),false,"only the first rendered frame releases scene loading");
    assert.equal(h.root.classList.contains("scene-loading"),false);
    h.view.setVisible(false); h.view.setVisible(true);
    assert.equal(h.calls,1);
    assert.equal(h.root.classList.contains("scene-loading"),false);
  } finally { await h.close(); }
});

test("returning home during loading does not uncover or restart the unfinished scene", async () => {
  const h=harness();
  try {
    h.view.setVisible(true); h.view.setVisible(false);
    h.resolve(); await flush();
    assert.deepEqual(h.visible,[false]);
    assert.equal(h.root.classList.contains("scene-loading"),false);
    h.view.setVisible(true);
    assert.ok(h.root.classList.contains("scene-loading"));
    h.options.onReady();
    assert.equal(h.root.classList.contains("scene-loading"),false);
  } finally { await h.close(); }
});

test("temporary context loss stays covered; recovery or a genuine failure releases the cover", async t => {
  const h=harness();
  try {
    h.view.setVisible(true);h.resolve();await flush();h.options.onReady();
    h.options.onUnavailable();
    assert.ok(h.root.classList.contains("scene-loading"));
    await flush();
    assert.ok(h.hasTimer);
    h.options.onReady();
    assert.equal(h.hasTimer,false);
    assert.equal(h.root.classList.contains("scene-loading"),false);
    h.options.onUnavailable();await flush();h.recoverFallback();
    assert.equal(h.root.classList.contains("scene-loading"),false);
    h.options.onReady();
  } finally { await h.close(); }
  const failed=harness();
  t.mock.method(console,"warn",()=>{});
  try {
    failed.view.setVisible(true);failed.fail();await flush();
    assert.equal(failed.root.classList.contains("scene-loading"),false);
    failed.view.setVisible(false);failed.view.setVisible(true);
    assert.equal(failed.calls,1);
  } finally { await failed.close(); }
});

test("async renderer initialization stays covered and retains the latest visibility", async () => {
  const h=harness();
  try {
    h.view.setVisible(true);h.resolve({asynchronous:true});await flush();
    assert.equal(h.created,1);assert.deepEqual(h.visible,[]);
    h.view.setVisible(false);h.initialize();await flush();
    assert.deepEqual(h.visible,[false]);
    h.view.setVisible(true);
    assert.equal(h.created,1,"visibility changes do not start duplicate GPU devices");
    assert.equal(h.root.getAttribute("aria-busy"),"true");
    h.options.onReady();
    assert.equal(h.root.getAttribute("aria-busy"),"false");
  } finally { await h.close(); }
});

test("device loss disposes the old scene, defers while hidden, and recovers with the WebGL backend", async () => {
  const h=harness();
  try {
    h.view.setVisible(true);h.resolve();await flush();h.options.onReady();
    const old=h.options;
    h.background(true);
    old.onUnavailable({api:"WebGPU"});await flush();
    assert.equal(h.disposed,1);assert.equal(h.created,1);
    assert.equal(h.root.getAttribute("aria-busy"),"true");
    old.onReady();
    assert.equal(h.root.getAttribute("aria-busy"),"true","a stale frame cannot uncover the replacement scene");
    h.background(false);await flush();
    assert.equal(h.created,2);assert.equal(h.calls,1,"reuse the imported module");
    assert.equal(h.options.forceWebGL,true);
    h.options.onReady();
    assert.equal(h.root.getAttribute("aria-busy"),"false");
    old.onUnavailable({api:"WebGPU"});await flush();
    assert.equal(h.created,2,"late callbacks cannot destroy the replacement");
    h.options.onUnavailable({api:"WebGL"});await flush();
    assert.equal(h.disposed,2);assert.equal(h.created,3);
    h.options.onReady();
    assert.equal(h.root.getAttribute("aria-busy"),"false");
  } finally { await h.close(); }
});

test("lost or disposed initializers cannot install a stale canvas; a failed fallback does not retry forever", async t => {
  const h=harness();
  t.mock.method(console,"warn",()=>{});
  try {
    h.view.setVisible(true);h.resolve({asynchronous:true});await flush();
    const old=h.options;
    old.onUnavailable({api:"WebGPU"});await flush();
    h.initialize();await flush();
    assert.equal(h.disposed,1);assert.equal(h.created,2);
    h.initialize();await flush();h.options.onReady();
    h.options.onUnavailable({api:"WebGL",reason:"render-failed"});await flush();
    assert.equal(h.root.getAttribute("aria-busy"),"false");
    assert.equal(h.created,2);h.view.setVisible(false);h.view.setVisible(true);await flush();
    assert.equal(h.created,2,"the DOM fallback survives a persistent render error");
  } finally { await h.close(); }
  const closed=harness();
  try {
    closed.view.setVisible(true);closed.resolve({asynchronous:true});await flush();
    closed.view.dispose();closed.initialize();await flush();
    assert.equal(closed.disposed,1);assert.deepEqual(closed.visible,[]);
  } finally { await closed.close(); }
});
