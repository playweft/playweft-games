export const GO_HISTORY_KEY = "playweft:go-history:v1";
const ARCHIVE_FORMAT = "playweft-go-history";
export const ARCHIVE_VERSION = 1;
export const RECORD_FORMAT = "playweft-go-record";

export function createGoHistoryStore(getStorage = () => window.localStorage) {
  let memory = [];
  let persistent = true;

  return {
    load() {
      try {
        const storage = getStorage();
        const value = storage.getItem(GO_HISTORY_KEY);
        if (value) {
          const parsed = JSON.parse(value);
          const sourceRecords =
            parsed?.format === ARCHIVE_FORMAT &&
            Number(parsed.formatVersion) === ARCHIVE_VERSION &&
            Array.isArray(parsed.records)
              ? parsed.records
              : [];
          memory = nonEmptyHistoryRecords(sourceRecords);
          if (memory.length !== sourceRecords.length ||
              memory.some(record => !sourceRecords.includes(record))) {
            writeArchive(storage, memory);
          }
        }
      } catch {
        persistent = false;
      }
      return memory;
    },
    save(records) {
      memory = nonEmptyHistoryRecords(records);
      try {
        writeArchive(getStorage(), memory);
      } catch {
        persistent = false;
      }
    },
    get persistent() {
      return persistent;
    },
  };
}

function nonEmptyHistoryRecords(records) {
  return records.filter(
    (record) =>
      record?.format === RECORD_FORMAT &&
      Number(record.formatVersion) === ARCHIVE_VERSION &&
      Array.isArray(record.moves) &&
      record.moves.length > 0,
  ).map(record => {
    const moves = normalizeMoveTimes(record.moves);
    return moves === record.moves ? record : { ...record, moves };
  });
}

// Older archives stored each turn's duration and that colour's total clock.
// Reading an archive upgrades these fields once through the same storage backend.
export function normalizeMoveTimes(moves = []) {
  let elapsed = 0;
  let changed = false;
  const clocks = { B: 0, W: 0 };
  const normalized = moves.map(original => {
    const { elapsedMs, cumulativeMs, ...move } = original;
    const duration = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs)
      : Number.isFinite(cumulativeMs) ? Math.max(0, cumulativeMs - clocks[move.color]) : 0;
    const next = Number.isFinite(move.elapsedFromStartMs)
      ? Math.max(elapsed, move.elapsedFromStartMs) : elapsed + duration;
    clocks[move.color] = (clocks[move.color] ?? 0) + next - elapsed;
    elapsed = next;
    if (!("elapsedMs" in original) && !("cumulativeMs" in original) &&
        move.elapsedFromStartMs === elapsed) return original;
    changed = true;
    return { ...move, elapsedFromStartMs: elapsed };
  });
  return changed ? normalized : moves;
}

function writeArchive(storage, records) {
  storage.setItem(
    GO_HISTORY_KEY,
    JSON.stringify({
      format: ARCHIVE_FORMAT,
      formatVersion: ARCHIVE_VERSION,
      savedAt: Date.now(),
      records,
    }),
  );
}

export function canResumeGoRecord(record) {
  return Boolean(
    record?.format === RECORD_FORMAT &&
      Number(record.formatVersion) === ARCHIVE_VERSION &&
      record.mode === "solo" &&
      Number(record.resume?.formatVersion) === 1 &&
      record.resume?.state &&
      !record.resume.state.ended,
  );
}

export function latestGoResumeRecord(records) {
  return records.reduce((latest, record) => {
    if (!canResumeGoRecord(record) || record.result ||
        !["playing", "scoring"].includes(record.resume.state.phase)) return latest;
    return !latest || (Number(record.updatedAt) || 0) > (Number(latest.updatedAt) || 0) ? record : latest;
  }, undefined);
}

export function goResumeModeLabel(record) {
  const settings = record.resume.state.settings;
  return settings.opponent !== "ai" ? "本地双人"
    : settings.aiModel === "b18" ? "困难人机" : "普通人机";
}
