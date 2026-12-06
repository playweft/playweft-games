import { stoneDragPoint } from "./stone-drag.js";

export function createGoSceneView({ root, load = () => import("./board-scene.js"),
  onUnavailable, ...elements }) {
  const view = root.ownerDocument.defaultView;
  const indicator = root.ownerDocument.createElement("div");
  indicator.className = "go-scene-loader";
  indicator.setAttribute("role", "status");
  indicator.setAttribute("aria-label", "正在准备棋盘");
  indicator.innerHTML = '<span aria-hidden="true"></span>';
  indicator.hidden = true;
  root.append(indicator);
  let scene, loading, module, visible = false, ready = false, failed = false, timer;
  let generation = 0, forceWebGL = false, disposed = false;

  function pending(value) {
    root.classList.toggle("scene-loading", value);
    root.setAttribute("aria-busy", String(value));
    indicator.hidden = !value;
  }
  function clearTimer() { view.clearTimeout(timer); timer = undefined; }
  function waitForRecovery() {
    clearTimer();
    // Only show the DOM fallback after a real, prolonged context failure.
    timer = view.setTimeout(() => pending(false), 6000);
  }
  function onReady() {
    ready = true;
    clearTimer(); pending(false);
  }
  function startScene() {
    if (disposed || !visible || root.ownerDocument.hidden || failed || scene || loading) return;
    const current = ++generation;
    loading = (async () => {
      const { createGoBoardScene } = await (module ??= load());
      const created = await createGoBoardScene({ root, ...elements, forceWebGL,
        onReady: () => { if (generation === current) onReady(); },
        onUnavailable: info => {
          if (generation !== current) return;
          generation++;
          ready = false;
          if (info?.api === "WebGPU") forceWebGL = true;
          failed = info?.reason === "render-failed" && info?.api !== "WebGPU";
          onUnavailable?.(); pending(visible && !failed);
          const previous = scene; scene = undefined;
          previous?.setVisible(false);
          // Finish the current render before disposing its backend. A fresh
          // canvas works for both WebGPU device loss and WebGL context loss.
          view.queueMicrotask(() => {
            previous?.dispose?.();
            if (!disposed && !failed) { waitForRecovery(); startScene(); }
          });
        },
      });
      if (generation !== current) { created.dispose?.(); return; }
      scene = created;
      scene.setVisible(visible && !root.ownerDocument.hidden);
    })().catch(error => {
      if (generation !== current) return;
      failed = true;
      clearTimer(); pending(false);
      console.warn("Go scene unavailable; using the DOM board", error);
    }).finally(() => {
      loading = undefined;
      startScene();
    });
  }
  function onVisibility() {
    scene?.setVisible(visible && !root.ownerDocument.hidden);
    startScene();
  }
  root.ownerDocument.addEventListener("visibilitychange", onVisibility);

  return {
    setVisible(next) {
      if (disposed) return;
      visible = next;
      clearTimer();
      pending(visible && !ready && !failed);
      scene?.setVisible(visible && !root.ownerDocument.hidden);
      startScene();
    },
    getIntersection(position, rect, size) {
      return scene ? scene.getIntersection(position, rect, size) : stoneDragPoint(position, rect, size);
    },
    dispose() {
      disposed = true; generation++; visible = false;
      clearTimer(); scene?.dispose?.(); scene = undefined;
      root.ownerDocument.removeEventListener("visibilitychange", onVisibility);
      pending(false);
    },
  };
}
