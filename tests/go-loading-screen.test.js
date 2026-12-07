import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { createGoLoadingScreen } from "../games/go/loading-screen.js";

function harness(reduced = false) {
  const view = new Window();
  view.document.body.innerHTML = '<main><button>继续对局</button></main><header inert></header><section tabindex="-1" hidden><div role="status"><span aria-hidden="true"></span><p></p></div></section>';
  const root = view.document.querySelector("section");
  const content = [...view.document.querySelectorAll("main, header")];
  let timer, frame;
  view.matchMedia = () => ({ matches: reduced });
  view.setTimeout = callback => { timer = callback; return 1; };
  view.clearTimeout = () => { timer = undefined; };
  view.requestAnimationFrame = callback => { frame = callback; return 1; };
  const screen = createGoLoadingScreen({ root, content });
  return { view, root, content, screen, get message() { return root.querySelector('p').textContent; },
    finish() { timer?.(); }, frame() { frame?.(); },
    close() { return view.happyDOM.abort(); } };
}

test("resume switches immediately to an accessible loading page with progress below the spinner", async () => {
  const h = harness();
  try {
    h.content[0].querySelector('button').focus();
    h.screen.set('entry', true, '正在恢复对局…');
    assert.equal(h.root.hidden, false);
    assert.equal(h.root.classList.contains('is-visible'), true);
    assert.equal(h.view.document.body.classList.contains('is-loading-game'), true);
    assert.equal(h.view.document.activeElement, h.root);
    assert.equal(h.content[0].inert, true);
    assert.equal(h.message, '正在恢复对局…');
    assert.equal(h.root.querySelector('span').nextElementSibling.tagName, 'P');
    assert.equal(h.root.querySelector('[role="status"]').textContent, '正在恢复对局…');
  } finally { await h.close(); }
});

test("module, AI and first-frame handoff keeps one page until every stage completes", async () => {
  const h = harness();
  try {
    h.screen.set('entry', true);
    h.screen.set('match', true, '正在准备 AI…');
    h.screen.set('entry', false);
    assert.equal(h.message, '正在准备 AI…');
    h.screen.set('scene', true, '正在准备棋盘…');
    h.screen.set('match', false);
    assert.equal(h.root.hidden, false);
    assert.equal(h.message, '正在准备棋盘…');
    h.screen.set('scene', false);
    assert.equal(h.root.hidden, false, 'keep the page mounted for fade-out');
    assert.equal(h.root.classList.contains('is-visible'), false);
    h.finish();
    assert.equal(h.root.hidden, true);
    assert.equal(h.message, '');
    assert.equal(h.content[0].inert, false);
    assert.equal(h.content[1].inert, true, 'preserve pre-existing inert content');
  } finally { await h.close(); }
});

test("a new wait interrupts fade-out and stale completion cannot hide it", async () => {
  const h = harness();
  try {
    h.screen.set('match', true);
    h.screen.set('match', false);
    h.screen.set('scene', true, '正在准备棋盘…');
    const event = new h.view.Event('transitionend');
    Object.defineProperty(event, 'propertyName', { value: 'opacity' });
    h.root.dispatchEvent(event);
    h.finish();
    assert.equal(h.root.hidden, false);
    assert.equal(h.content[0].inert, true);
    h.screen.set('scene', false); h.finish();
    assert.equal(h.root.hidden, true);
  } finally { await h.close(); }
});

test("reduced motion releases the page immediately and expensive restoration waits for a paint", async () => {
  const h = harness(true);
  try {
    h.screen.set('match', true);
    let painted = false;
    const ready = h.screen.present().then(() => { painted = true; });
    await Promise.resolve(); assert.equal(painted, false);
    h.frame(); await Promise.resolve(); assert.equal(painted, false);
    h.finish(); await ready; assert.equal(painted, true);
    h.screen.set('match', false);
    assert.equal(h.root.hidden, true);
    assert.equal(h.content[0].inert, false);
  } finally { await h.close(); }
});
