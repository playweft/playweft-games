// Start imports in a new task after window.load, including late entry scripts.
// Warming and user actions share one request; a failed warm-up can be retried.
export function createGoRuntimeLoader({ view = window, load = () => import("./runtime.js") } = {}) {
  let request, disposed = false, timer;
  let resolveLoaded;
  const loaded = new Promise(resolve => { resolveLoaded = resolve; });
  const afterLoad = () => { timer = view.setTimeout(resolveLoaded, 0); };
  if (view.document.readyState === "complete") afterLoad();
  else view.addEventListener("load", afterLoad, { once: true });

  function get() {
    return loaded.then(() => {
      if (disposed) throw new Error("Go page closed");
      return request ??= Promise.resolve().then(load).catch(error => {
        request = undefined;
        throw error;
      });
    });
  }
  void get().catch(() => {});
  return { get, dispose() {
    disposed = true;
    view.removeEventListener("load", afterLoad);
    view.clearTimeout(timer);
  } };
}
