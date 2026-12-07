import { Bot, ChevronLeft, ChevronRight, Globe, NotebookPen, Play, Settings2, Users, createIcons } from "lucide";
import { GO_AI_MODELS, DEFAULT_GO_AI_MODEL_ID } from "./ai-model.js";
import { createGoHistoryStore, latestGoResumeRecord, goResumeModeLabel } from "./history-store.js";
import { createPlayweftClient } from "../../src/playweft-client.js";
import { initializeGoStorage } from "./storage.js";
import { createStartScreen } from "./start-screen.js";
import { createGoLoadingScreen } from "./loading-screen.js";
import { createGoRuntimeLoader } from "./runtime-loader.js";
import "../../src/game-storage.css";
import "./home.css";

const root = document.querySelector("#start-screen");
const loadingScreen = createGoLoadingScreen({
  root: document.querySelector("#loading-screen"),
  content: [root, document.querySelector("#game-screen"), document.querySelector(".game-header")],
});
const isStandalone = window.parent === window;
const loader = createGoRuntimeLoader();
let platform, historyStorage, room, runtime, initializing, busy = false, closed = false;
let loadError = "";
const notifications = [];
const historyStore = createGoHistoryStore(() => historyStorage);
let resolveReady;
const ready = new Promise(resolve => { resolveReady = resolve; });

createIcons({ root, icons: { Bot, ChevronLeft, ChevronRight, Globe, NotebookPen, Play, Settings2, Users } });
const startScreen = createStartScreen({
  root, models: GO_AI_MODELS, difficulty: DEFAULT_GO_AI_MODEL_ID,
  onAi: () => run("startLocalGame", "ai"),
  onLocal: () => run("startLocalGame", "local"),
  onOnline: () => run("createOnlineRoom"),
  onResume: id => run("resumeHistoryRecord", id),
  onBack: () => run("showStartScreen"),
  onAdvanced: () => run("openAdvanced"),
  onStart: () => run("startConfiguredGame"),
  onDifficulty: id => run("setDifficulty", id),
});
document.querySelector("#history-button").addEventListener("click", () => run("openHistory"));

function renderHome() {
  if (runtime || closed) return;
  const record = platform ? latestGoResumeRecord(historyStore.load()) : undefined;
  root.setAttribute("aria-busy", String(busy));
  startScreen.render({ visible: true, ready: Boolean(platform), busy,
    room: Boolean(room), standalone: isStandalone,
    canCreateRoom: platform?.capabilities?.includes("rooms.create"),
    resumeId: record?.id, resumeLabel: record ? goResumeModeLabel(record) : "", message: loadError });
}

async function handleReady(message) {
  historyStorage = await initializeGoStorage(client);
  if (closed) return;
  platform = message;
  renderHome();
  resolveReady();
  if (room || notifications.length) void getRuntime().catch(showLoadError);
}

function getRuntime() {
  if (runtime) return Promise.resolve(runtime);
  return initializing ??= Promise.all([ready, loader.get()]).then(([, module]) => {
    if (closed) throw new Error("Go page closed");
    runtime = module.createGoRuntime({ client, isStandalone, platform, room,
      startScreen, historyStore, historyStorage, loadingScreen });
    root.removeAttribute("aria-busy");
    for (const [method, args] of notifications.splice(0)) runtime[method](...args);
    return runtime;
  }).catch(error => { initializing = undefined; throw error; });
}

function showLoadError(error) {
  if (closed) return;
  console.warn("Go runtime unavailable", error);
  loadError = "对局加载失败，请重试";
  if (runtime) startScreen.setStatus(loadError);
  else renderHome();
}

async function run(method, ...args) {
  if (closed || busy) return;
  loadError = "";
  busy = true;
  renderHome();
  const entering = ["resumeHistoryRecord", "startConfiguredGame", "createOnlineRoom"].includes(method);
  loadingScreen.set("entry", entering || !runtime,
    method === "resumeHistoryRecord" ? "正在恢复对局…" : "正在准备对局…");
  try { await (await getRuntime())[method](...args); }
  catch (error) { showLoadError(error); }
  finally { loadingScreen.set("entry", false); busy = false; renderHome(); }
}

function forward(method, ...args) {
  if (closed) return;
  if (runtime) runtime[method](...args);
  else {
    notifications.push([method, args]);
    if (platform) void getRuntime().catch(showLoadError);
  }
}

const client = isStandalone ? undefined : createPlayweftClient({
  onReady: handleReady,
  onContext: context => { room = context.room; },
  onState: message => forward("handleState", message),
  onRoomState: next => { room = next; forward("enterRoom", next); },
  onRoomClosed: () => { room = undefined; forward("showStartScreen"); },
  onActionResult: result => forward("handleActionResult", result),
  onError: (...args) => {
    if (runtime) runtime.handleError(...args);
    else startScreen.setStatus(args[0]);
  },
});
window.addEventListener("pagehide", () => {
  closed = true;
  loader.dispose();
  // Once initialized the runtime owns saving and bridge cleanup.
  if (!runtime) void Promise.resolve(historyStorage?.flush()).catch(() => {}).finally(() => client?.destroy());
});
if (isStandalone) void handleReady({ mode: "solo" });
else renderHome();
