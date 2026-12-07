// Entry imports, AI preparation and scene recovery share one loading page.
// Each stage releases only its own request so the next stage stays covered.
export function createGoLoadingScreen({ root, content }) {
  const view = root.ownerDocument.defaultView;
  const caption = root.querySelector("p");
  const requests = new Map();
  const inertStates = new Map();
  let timer, previousFocus;
  const reducedMotion = () => view.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function finish() {
    if (requests.size) return;
    view.clearTimeout(timer);
    const focused = root.ownerDocument.activeElement;
    const restoreFocus = focused === root || focused === root.ownerDocument.body;
    root.hidden = true;
    for (const [element, inert] of inertStates) element.inert = inert;
    inertStates.clear();
    if (restoreFocus) {
      const target = previousFocus?.isConnected && !previousFocus.disabled &&
        !previousFocus.closest("[inert]") && previousFocus.getClientRects().length
        ? previousFocus : content.find(element => !element.hidden && !element.inert)?.querySelector('[tabindex="0"], button:not(:disabled)');
      target?.focus({ preventScroll: true });
    }
    caption.textContent = "";
  }
  root.addEventListener("transitionend", event => {
    if (event.target === root && event.propertyName === "opacity") finish();
  });

  return {
    get active() { return requests.size > 0; },
    set(source, pending, message = "正在准备对局…") {
      if (pending) requests.set(source, message);
      else if (!requests.delete(source)) return;
      if (requests.size) {
        view.clearTimeout(timer);
        caption.textContent = [...requests.values()].at(-1);
        if (root.hidden) {
          previousFocus = root.ownerDocument.activeElement;
          root.hidden = false;
          // Commit the initial opacity before starting the page transition.
          root.getBoundingClientRect();
          for (const element of content) {
            inertStates.set(element, element.inert);
            element.inert = true;
          }
          root.focus({ preventScroll: true });
        }
        root.classList.add("is-visible");
      } else if (!root.hidden) {
        root.classList.remove("is-visible");
        if (reducedMotion()) finish();
        else timer = view.setTimeout(finish, 220);
      }
      root.ownerDocument.body.classList.toggle("is-loading-game", requests.size > 0);
    },
    present() {
      // Let the transition paint before reconstructing a long record.
      if (root.ownerDocument.hidden) return Promise.resolve();
      return new Promise(resolve => view.requestAnimationFrame(() => view.setTimeout(resolve, 0)));
    },
  };
}
