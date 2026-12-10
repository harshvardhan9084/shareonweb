/**
 * relay-service
 *
 * Real-time relay for a platform of small web tools (text sharing, file
 * transfer, whiteboard, live rooms). Devices join "rooms" via a 6-character
 * session code; this service forwards events between all devices in a room
 * and keeps per-room state so late joiners receive history.
 *
 * Bun runtime. Plain node:http server + socket.io (path "/", forwarded by
 * the Caddy gateway). Port hardcoded to 3003.
 *
 * Also exposes an internal-only HTTP POST /close/:code endpoint (guarded by
 * the `x-relay-key` header) to manually end a session.
 *
 * Q3 additions (all in-memory, NEVER persisted to the store): a bounded
 * per-room replay ring of sanitized broadcasts for reconnect continuity, a
 * host-enforced waiting-room gate, per-participant idle presence, and
 * degraded-health reporting (relay:health event + /healthz).
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Server, type Socket } from "socket.io";
import {
  buildRoomSnapshot,
  createStoreBackend,
  hydrateRoom,
  type SnapshotRoomInput,
} from "./store";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
// PORT: platform-provided when hosted (Railway/Render/Fly/Docker pass PORT).
// RELAY_KEY: shared secret for the control endpoints (session registry +
// close). Override in production; the default only suits local development.
const PORT = Number(process.env.PORT) || 3003;
const RELAY_KEY = process.env.RELAY_KEY || "relay-internal-key-2024";
const SOCKET_IO_PATH = "/"; // DO NOT change — the Caddy gateway forwards this path in the sandbox

// Capacity limits
const MAX_TEXTS = 50;
const MAX_CHAT = 200;
const MAX_STROKES = 4000;
const MAX_STROKE_POINTS = 5000;
const CHUNK_SIZE = 256 * 1024; // mirrors the client chunker (room-client.ts CHUNK_SIZE)
const MAX_CHUNK_COUNT = 2048;
// base64 inflates a full chunk to ~1.33x; 1.4 leaves JSON-framing headroom while
// still refusing chunks that do not come from the client's own chunker.
const MAX_CHUNK_B64 = Math.floor(CHUNK_SIZE * 1.4);
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_ROOM_FILE_BYTES = 80 * 1024 * 1024;
const MAX_TEXT_CHARS = 100_000;
const MAX_CHAT_CHARS = 2_000;
const MAX_POLL_QUESTION_CHARS = 200;
const MAX_POLL_OPTIONS = 6;
const MAX_POLL_OPTION_CHARS = 100;
const MAX_POLLS = 50; // per room — oldest poll is evicted to bound room state
const MAX_NAME_CHARS = 24;
const MAX_DOC_CHARS = 100_000;
// -- webhook inspector ------------------------------------------------------
// POST /api/hook/:code receives external webhook calls for the room and
// relays them as persisted app events. Bodies are capped well below the
// app-event budget so the envelope always fits the room's history ring.
const HOOK_BODY_MAX = 32 * 1024; // raw request body cap
const HOOK_EVENT_BODY_MAX = 20 * 1024; // body bytes kept inside the event
const HOOK_RATE_PER_MIN = 60; // per-IP, per minute
const HOOK_RATE_WINDOW_MS = 60_000;
const HOOK_RATE_MAP_MAX = 10_000; // bound the per-IP rate table itself
const hookRate = new Map<string, { count: number; reset: number }>();

// -- webhook custom response -------------------------------------------------
// The room owner can answer senders with their own status + body instead of
// the default {ok:true}. The config arrives as a persisted 'webhook:config'
// app event (so late joiners and relay restarts via snapshots restore it);
// the validated copy lives on the room where /api/hook/:code can answer.
const HOOK_RESPONSE_BODY_MAX = 20 * 1024; // matches the per-event body budget
const HOOK_RESPONSE_STATUSES = new Set([
  200, 201, 202, 204, 400, 401, 403, 404, 405, 409, 410, 418, 422, 429,
  500, 501, 502, 503, 504,
]);

interface HookResponseConfig {
  enabled: boolean;
  status: number;
  body: string;
  contentType: "application/json" | "text/plain";
}

/** Validate a 'webhook:config' payload; null means "not a usable config". */
function sanitizeHookResponse(raw: unknown): HookResponseConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const status = Math.round(Number(r.status));
  if (!HOOK_RESPONSE_STATUSES.has(status)) return null;
  const body = typeof r.body === "string" ? r.body.slice(0, HOOK_RESPONSE_BODY_MAX) : "";
  const contentType = r.contentType === "text/plain" ? "text/plain" : "application/json";
  return { enabled: r.enabled === true, status, body, contentType };
}

const MAX_APP_EVENTS = 400; // persisted stream app events per room (late-joiner history)
const MAX_APP_EVENT_BYTES = 48 * 1024; // per-event payload cap (JSON length)
// Captions persist one event per spoken line — without their own quota a fast
// speaker alone would roll tool state out of the shared ring.
const MAX_CAP_LINES = 200;
// Latest-state event types: the newest event of each of these fully describes
// the tool's current state, so it is pinned against ring eviction and always
// rides the snapshot/replay (doc, lock, webhook config, spotlight, slide index…).
const LATEST_STATE_TYPES = new Set([
  "code:doc",
  "code:lock",
  "webhook:config",
  "clicker:title",
  "call:spotlight",
  "browse:url",
  "present:index",
  "support:steps",
]);

// Session registry
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h — mirrors the Next.js API
const MAX_SESSIONS = 5000;
const TITLE_MAX = 80;

// -- file transfer GC ---------------------------------------------------------
// A sender dying mid-upload must not hold the room's 80MB file quota forever:
// incomplete transfers whose last chunk is older than FILE_IDLE_GC_MS — or
// whose owner is no longer in the room — are dropped by the periodic sweep,
// broadcasting the same 'file:removed' event clients already handle.
const FILE_IDLE_GC_MS = 5 * 60 * 1000;
const FILE_GC_INTERVAL_MS = 60 * 1000;

// -- WebRTC signaling cap -----------------------------------------------------
// SDP offers/answers and ICE candidates need KBs, not the 5MB transport
// ceiling — anything larger is refused instead of forwarded.
const MAX_RTC_SIGNAL_BYTES = 64 * 1024;

// -- per-socket event rate limiting -------------------------------------------
// One malicious participant must not be able to flood room events at line
// rate. Lightweight token bucket per socket per event class: tokens refill
// continuously (capacity = burst), each accepted event consumes one.
// Counters live in a bounded Map (periodic prune + disconnect cleanup).
const RATE_CLASSES = {
  // catch-all for acked room events (text, polls, doc, file control…)
  generic: { capacity: 20, refillPerSec: 4 },
  // chat messages: 10-burst, sustained 1/s
  chat: { capacity: 10, refillPerSec: 1 },
  // app:emit — reactions/captions can be chatty but not line-rate
  app: { capacity: 30, refillPerSec: 6 },
  // draw:segment — high-frequency strokes still need headroom
  draw: { capacity: 60, refillPerSec: 12 },
  // file:chunk — size/quota-capped elsewhere; bound the raw event rate.
  // Burst (200) covers ANY single legit file (50MB = 200 chunks) even when
  // each await-ack round trip is faster than the refill, so real transfers
  // are never killed by the limiter.
  fileChunk: { capacity: 200, refillPerSec: 200 },
  // file:pull — lean-snapshot chunk fetches (2MB batches)
  filePull: { capacity: 20, refillPerSec: 20 },
  // rtc:signal — ICE trickle can burst, still bounded
  signal: { capacity: 40, refillPerSec: 8 },
} as const;
type RateClass = keyof typeof RATE_CLASSES;
/** event -> rate class + exceeded behavior. "ack" sends an honest error ack
 *  (the client awaits it); "silent" drops the event (fire-and-forget client). */
const EVENT_RATE_CLASS: Record<string, { cls: RateClass; mode: "ack" | "silent" }> = {
  "text:send": { cls: "generic", mode: "ack" },
  "text:clear": { cls: "generic", mode: "ack" },
  "room:state": { cls: "generic", mode: "ack" }, // snapshots are expensive to build
  "chat:send": { cls: "chat", mode: "ack" },
  "poll:create": { cls: "generic", mode: "ack" },
  "poll:vote": { cls: "generic", mode: "ack" },
  "doc:update": { cls: "generic", mode: "ack" },
  "app:emit": { cls: "app", mode: "ack" },
  "draw:segment": { cls: "draw", mode: "silent" },
  "draw:undo": { cls: "generic", mode: "ack" },
  "draw:clear": { cls: "generic", mode: "ack" },
  "rtc:signal": { cls: "signal", mode: "ack" },
  "file:start": { cls: "generic", mode: "ack" },
  "file:end": { cls: "generic", mode: "ack" },
  "file:remove": { cls: "generic", mode: "ack" },
  "file:chunk": { cls: "fileChunk", mode: "ack" },
  "file:pull": { cls: "filePull", mode: "ack" },
  // Q3 host controls + idle presence ride the existing generic bucket
  "room:gate": { cls: "generic", mode: "ack" },
  "wait:decide": { cls: "generic", mode: "ack" },
  "room:muteall": { cls: "generic", mode: "ack" },
  "presence:idle": { cls: "generic", mode: "ack" },
};
const RATE_KEY_IDLE_MS = 60_000; // buckets idle this long are pruned
const socketRates = new Map<string, { tokens: number; updated: number }>();

/** Consume one token for (socket, class). Returns false when rate-limited. */
function consumeRate(socketId: string, cls: RateClass): boolean {
  const cfg = RATE_CLASSES[cls];
  const key = `${socketId}|${cls}`;
  const now = Date.now();
  let bucket = socketRates.get(key);
  if (!bucket || now - bucket.updated > RATE_KEY_IDLE_MS) {
    bucket = { tokens: cfg.capacity, updated: now };
    socketRates.set(key, bucket);
  } else {
    bucket.tokens = Math.min(cfg.capacity, bucket.tokens + ((now - bucket.updated) / 1000) * cfg.refillPerSec);
  }
  bucket.updated = now;
  if (bucket.tokens < 1) {
    // Q3 health signal: remember the throttled event; the health tick prunes
    // the sliding window and flags 'rate-limit-storm' past RATE_STORM_LIMIT.
    if (rateStormSamples.length < RATE_STORM_SAMPLE_CAP) rateStormSamples.push(now);
    if (rateStormSamples.length === RATE_STORM_LIMIT + 1) refreshHealth(); // just crossed
    return false;
  }
  bucket.tokens -= 1;
  return true;
}

/** Drop idle buckets so the table cannot grow without bound. */
function pruneSocketRates(): void {
  const now = Date.now();
  for (const [key, bucket] of socketRates) {
    if (now - bucket.updated > RATE_KEY_IDLE_MS) socketRates.delete(key);
  }
}

function forgetSocketRates(socketId: string): void {
  const prefix = `${socketId}|`;
  for (const key of socketRates.keys()) {
    if (key.startsWith(prefix)) socketRates.delete(key);
  }
}
// Codes whose registry row was swept after expiry; joins must keep answering
// 'expired' for them (memory-only, pruned one further TTL later).
const expiredCodes = new Map<string, number>(); // code -> swept at (ms)

// Housekeeping
const SWEEP_INTERVAL_MS = 10 * 60 * 1000; // every 10 minutes
const EMPTY_ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours empty -> delete

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type Device = "phone" | "tablet" | "desktop";

interface Participant {
  id: string;
  /** Client-generated stable id (per browser tab) — survives reconnects. */
  clientId: string;
  name: string;
  device: Device;
  joinedAt: string; // ISO string
  /** Q3: this device's self-reported idle flag (presence:idle). */
  idle?: boolean;
}

interface TextItem {
  id: string;
  content: string;
  from: string;
  /** Sender's stable clientId — clients use it to attribute "mine". */
  fromId: string;
  device: string;
  at: string;
}

interface ChatMsg {
  id: string;
  content: string;
  from: string;
  /** Sender's stable clientId — clients use it to attribute "mine". */
  fromId: string;
  device: string;
  at: string;
}

interface FileItem {
  fileId: string;
  name: string;
  /** Optional relative path from the sender's chosen folder (Folder Share). */
  relPath?: string;
  /** Optional logical bucket ("presentation") so panels can filter by purpose. */
  slot?: string;
  /** clientId of the sender — clients use it to attribute "mine". */
  ownerId?: string;
  size: number;
  type: string;
  chunkCount: number;
  chunks: (string | null)[]; // base64 strings
  receivedCount: number;
  /** Actual received payload bytes (base64 lengths) — live-only bookkeeping. */
  receivedBytes: number;
  complete: boolean;
  from: string;
  device: string;
  at: string;
  /** Live-only (never meaningfully persisted): ms timestamp of the last
   *  accepted chunk / start / end call — drives the abandoned-transfer GC. */
  lastActivityAt?: number;
}

interface Stroke {
  strokeId: string;
  ownerId: string;
  color: string;
  size: number;
  mode: "draw" | "erase";
  points: number[][]; // [[x, y], ...] normalized 0..1
}

interface Poll {
  id: string;
  question: string;
  options: { text: string; votes: number }[];
  voters: Record<string, number>; // stable clientId -> optionIndex
  createdAt: string;
}

/** One shared plain-text note per room (the Notepad app). */
interface NoteDoc {
  content: string;
  rev: number; // bumped on every accepted update — optimistic concurrency
  updatedBy: string; // display name of the last editor
  updatedAt: string;
}

/** Generic app-level event (hand raise, reactions, slides, captions, pings…). */
interface AppEventRow {
  from: string;
  name: string;
  device: string;
  type: string;
  payload: unknown;
  at: string;
  /** Server-stamped per-room counter on persisted events — collision-proof
   *  replay key material for clients (absent on volatile events). */
  seq?: number;
}

/** Session registry row — metadata for a joinable code (see POST /api/session). */
interface SessionMeta {
  code: string;
  appId: string;
  title: string | null;
  createdAt: string; // ISO
  expiresAt: string; // ISO
  closed: boolean;
}

/** Q3: one parked waiting-room arrival (gate on), keyed by waitId. */
interface WaitingEntry {
  waitId: string;
  clientId: string;
  name: string;
  device: Device;
  joinedAt: number; // ms — PendingJoin.joinedAt rides as a number
  socketId: string;
  /** Original join flags — admission completes the join with the same
   *  snapshot shape (lean/fat) and replay the parked client asked for. */
  leanFiles: boolean;
  wantsReplay: boolean;
}

/** Q3 resilience: one SANITIZED room broadcast kept for reconnect
 *  continuity. Memory only — never persisted to the store. */
interface ReplayEvent {
  seq: number;
  type: string;
  payload: Record<string, unknown>;
}

interface Room {
  code: string;
  createdAt: string;
  participants: Map<string, Participant>;
  texts: TextItem[];
  chat: ChatMsg[];
  files: Map<string, FileItem>;
  strokes: Stroke[];
  polls: Map<string, Poll>;
  doc: NoteDoc | null;
  appEvents: AppEventRow[]; // persisted custom events for late joiners
  eventSeq: number; // last seq stamped onto a persisted app event
  hookResponse: HookResponseConfig | null; // what /api/hook/:code answers with
  gate: { enabled: boolean }; // Q3 waiting-room gate (live-only, never persisted)
  waiting: Map<string, WaitingEntry>; // Q3 parked gate arrivals by waitId (live-only)
  knownClients: Set<string>; // Q3 clientIds ever admitted — reconnects bypass the gate (live-only)
  replay: ReplayEvent[]; // Q3 sanitized-broadcast ring for reconnect continuity (live-only)
  replaySeq: number; // Q3 last seq stamped onto a replay entry
  emptySince: number | null; // timestamp when participant count went to 0
}

type Ack = (res: unknown) => void;

// ---------------------------------------------------------------------------
// In-memory state
// ---------------------------------------------------------------------------
const rooms = new Map<string, Room>();
const closedCodes = new Set<string>(); // codes ended via /close — permanent
const socketRooms = new Map<string, string>(); // socket.id -> room code
const sessions = new Map<string, SessionMeta>(); // session registry (see /api/session)

// ---------------------------------------------------------------------------
// Durable persistence (see ./store.ts)
//
// The registry is written through on create/close/rename; room content is
// snapshotted on a short debounce after every content mutation. Backends:
//   redis  — Upstash REST (survives restarts on hosts WITHOUT a persistent
//            disk, e.g. Render free tier)
//   disk   — RELAY_DATA_DIR snapshot file (persistent disks / volumes)
//   memory — default, no env configured (previous behavior)
// ---------------------------------------------------------------------------
const store = createStoreBackend();
const dirtyRooms = new Set<string>();
const PERSIST_FLUSH_MS = positiveInt(process.env.RELAY_PERSIST_INTERVAL_MS, 4000);

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function touchRoom(code: string): void {
  dirtyRooms.add(code);
}

function roomTtlSec(code: string): number {
  const meta = sessions.get(code);
  if (meta) {
    return Math.max(60, Math.ceil((new Date(meta.expiresAt).getTime() - Date.now()) / 1000) + 60);
  }
  return SESSION_TTL_MS / 1000;
}

async function flushDirtyRooms(): Promise<void> {
  if (dirtyRooms.size === 0) return;
  const codes = Array.from(dirtyRooms);
  dirtyRooms.clear();
  for (const code of codes) {
    const room = rooms.get(code);
    if (!room) continue;
    try {
      // The cast drops live-only fields (participants, receive counters) that
      // intentionally never enter a snapshot. buildRoomSnapshot stringifies
      // the snapshot once for its size guard — the same string is handed to
      // the store so the persisted write never re-serializes multi-MB state.
      const { snapshot, json } = buildRoomSnapshot(room as unknown as SnapshotRoomInput);
      await store.putRoom(snapshot, roomTtlSec(code), json);
      noteStoreWrite(true); // Q3 health: a clean write resets the failure streak
    } catch (err) {
      console.error(`[relay-service] failed to persist room ${code}:`, err);
      dirtyRooms.add(code); // retried on the next flush tick
      noteStoreWrite(false); // Q3 health: count consecutive persistence failures
    }
  }
}

// ---------------------------------------------------------------------------
// Q3 degraded health (Watchdog escalation honesty) — memory only
//
// Three machine-readable signals flip short reason codes on:
//   store-write-failures — 3 consecutive persistence write errors
//   memory-pressure      — rss above 1.5 GB (re-checked in the sweep timer)
//   rate-limit-storm     — more than 300 rate-limited events in 60s
// Every change of the reasons list broadcasts io.emit('relay:health',
// {ok, reasons}) to ALL sockets; /healthz mirrors the same snapshot. A
// cleared reason must stay clear for RECOVERY_CONFIRM_MS before the ok
// broadcast goes out, so a flapping signal never spams every device.
// ---------------------------------------------------------------------------
const MEMORY_PRESSURE_BYTES = Math.round(1.5 * 1024 * 1024 * 1024);
const RATE_STORM_LIMIT = 300;
const RATE_STORM_WINDOW_MS = 60_000;
const RATE_STORM_SAMPLE_CAP = 2_000; // far past the limit; bounds the sample array
const RECOVERY_CONFIRM_MS = 60_000;
const HEALTH_REASON_ORDER = ["store-write-failures", "memory-pressure", "rate-limit-storm"] as const;
const relayHealth: { ok: boolean; reasons: string[] } = { ok: true, reasons: [] };
const healthActive = new Set<string>();
const healthClearedAt = new Map<string, number>();
let storeWriteFailures = 0;
let memoryPressure = false;
const rateStormSamples: number[] = [];

/** Recompute the health reason set; broadcast relay:health on any change. */
function refreshHealth(): void {
  const now = Date.now();
  while (rateStormSamples.length > 0 && now - rateStormSamples[0] > RATE_STORM_WINDOW_MS) {
    rateStormSamples.shift();
  }
  const desired = new Set<string>();
  if (storeWriteFailures >= 3) desired.add("store-write-failures");
  if (memoryPressure) desired.add("memory-pressure");
  if (rateStormSamples.length > RATE_STORM_LIMIT) desired.add("rate-limit-storm");

  let changed = false;
  for (const reason of desired) {
    if (!healthActive.has(reason)) {
      healthActive.add(reason);
      changed = true;
    }
    healthClearedAt.delete(reason);
  }
  for (const reason of Array.from(healthActive)) {
    if (desired.has(reason)) continue;
    // Pending recovery: confirmed only after the reason stays clear long
    // enough to prove the signal actually recovered.
    const clearedAt = healthClearedAt.get(reason) ?? now;
    if (now - clearedAt >= RECOVERY_CONFIRM_MS) {
      healthActive.delete(reason);
      healthClearedAt.delete(reason);
      changed = true;
    } else {
      healthClearedAt.set(reason, clearedAt);
    }
  }
  if (!changed) return;
  relayHealth.reasons = HEALTH_REASON_ORDER.filter((r) => healthActive.has(r));
  relayHealth.ok = relayHealth.reasons.length === 0;
  io.emit("relay:health", { ok: relayHealth.ok, reasons: relayHealth.reasons });
  console.log(
    `[relay-service] health ${relayHealth.ok ? "recovered" : "degraded"}: ${relayHealth.reasons.join(", ") || "none"}`,
  );
}

/** Track persistence writes: flag 'store-write-failures' after 3 consecutive
 *  errors; any successful write resets the streak (and can clear the flag). */
function noteStoreWrite(ok: boolean): void {
  if (ok) {
    if (storeWriteFailures !== 0) {
      storeWriteFailures = 0;
      refreshHealth();
    }
    return;
  }
  storeWriteFailures += 1;
  if (storeWriteFailures === 3) refreshHealth(); // crossing the flag threshold
}

// Health tick: evaluates pending recoveries and prunes the rate-storm window
// even when no new events arrive (a storm that simply stops must still clear).
const healthTimer = setInterval(refreshHealth, 10_000);
(healthTimer as unknown as { unref?: () => void }).unref?.();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function nowIso(): string {
  return new Date().toISOString();
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/**
 * Session codes use the same unambiguous alphabet as the web app (no I, L,
 * O, 0, 1) so people can read them out loud or type them without confusion.
 * Collides against live rooms, ended codes and existing registry rows.
 */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Draw a free session code; null when 10 attempts all collided (caller must
 *  refuse honestly instead of silently overwriting an existing session). */
function generateSessionCode(): string | null {
  for (let attempt = 0; attempt < 10; attempt++) {
    let built = "";
    for (let i = 0; i < 6; i++) {
      built += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!sessions.has(built) && !rooms.has(built) && !closedCodes.has(built) && !expiredCodes.has(built))
      return built;
  }
  return null;
}

function sessionResponse(meta: SessionMeta) {
  return {
    session: {
      id: meta.code,
      code: meta.code,
      appId: meta.appId,
      title: meta.title,
      createdAt: meta.createdAt,
      expiresAt: meta.expiresAt,
      closed: meta.closed,
    },
  };
}

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>): void {
  res.setHeader("Content-Type", "application/json");
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 16_000) req.destroy(); // abuse guard
    });
    req.on("end", () => {
      try {
        const parsed = raw ? JSON.parse(raw) : {};
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
    req.on("close", () => resolve({}));
  });
}

function isAuthorized(req: IncomingMessage): boolean {
  const key = req.headers["x-relay-key"];
  return typeof key === "string" && key === RELAY_KEY;
}

/**
 * Control-plane HTTP API, served on the same port as socket.io.
 *
 * The Next.js API routes (src/app/api/sessions/*) proxy here, so the session
 * registry lives with the relay — the one long-running process in a WebRTC
 * deployment. Serverless hosts (Vercel) keep no shared state between
 * instances, so codes must resolve against this service, not a per-instance
 * database.
 *
 *   GET  /healthz              — liveness probe for hosting platforms
 *   POST /api/session          — register a code  (x-relay-key)
 *   GET  /api/session/:code    — resolve a code (public; metadata only)
 *   PATCH /api/session/:code   — rename           (x-relay-key)
 *   POST /close/:code          — end session+room (x-relay-key)
 *   ANY  /api/hook/:code       — webhook inbox (public; relays into the room)
 */
async function handleControlRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = (req.url || "/").split("?")[0];
  const fullUrl = req.url || "/"; // path + query — webhook payloads keep the query
  const method = req.method || "";

  // -- liveness -------------------------------------------------------------
  if (method === "GET" && (url === "/healthz" || url === "/health")) {
    sendJson(res, 200, {
      ok: true,
      uptime: process.uptime(),
      rooms: rooms.size,
      sessions: sessions.size,
      store: store.kind,
      // Q3 degraded-health mirror (top-level ok stays a pure liveness probe)
      health: { ok: relayHealth.ok, reasons: relayHealth.reasons },
    });
    return true;
  }

  // -- webhook inbox ----------------------------------------------------------
  // Any method on /api/hook/:code — the public relay target for the Webhook
  // Inspector. The request is wrapped into a persisted app event
  // ('webhook:in') that lands in the room's history ring (late joiners
  // replay it) and broadcasts to every open page. Memory only: events live
  // in the room and are swept with it — nothing is written to disk.
  const hookMatch = /^\/api\/hook\/([^/]+)$/.exec(url);
  if (hookMatch) {
    // CORS: senders are external services and other people's browsers.
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Max-Age", "600");
    if (method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return true;
    }

    // per-IP rate limit: webhook loops die here, not in someone's room
    const ip =
      (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      "?";
    const rateNow = Date.now();
    const rateEntry = hookRate.get(ip);
    if (!rateEntry || rateEntry.reset < rateNow) {
      hookRate.set(ip, { count: 1, reset: rateNow + HOOK_RATE_WINDOW_MS });
    } else if (rateEntry.count >= HOOK_RATE_PER_MIN) {
      sendJson(res, 429, { error: "Webhook rate limit reached (60/min). Slow the sender down." });
      return true;
    } else {
      rateEntry.count += 1;
    }
    // Bound the rate table by evicting EXPIRED windows first — a blanket
    // clear() would wipe every live sender's limit at once, and under load
    // that lets abusers restart their whole 60-minute budget mid-flood.
    if (hookRate.size > HOOK_RATE_MAP_MAX) {
      for (const [ip, entry] of hookRate) {
        if (entry.reset < rateNow) hookRate.delete(ip);
      }
      // Still over cap (a flood of distinct live IPs)? Trim the oldest
      // windows only — Map iteration is insertion-ordered.
      while (hookRate.size > HOOK_RATE_MAP_MAX) {
        const oldest = hookRate.keys().next();
        if (oldest.done) break;
        hookRate.delete(oldest.value);
      }
    }

    let rawCode = hookMatch[1];
    try {
      rawCode = decodeURIComponent(rawCode);
    } catch {
      // normalizeCode strips what it does not understand anyway
    }
    const code = normalizeCode(rawCode);
    const meta = code ? sessions.get(code) : undefined;
    // Accept a code when EITHER its session row is live here (the hosted
    // shape: the registry lives on this relay) OR a room with participants
    // exists (self-hosted/dev: the session registry lives in the Next.js
    // store while the room — and its viewers — live here). Both mean
    // somebody is reachable; anything else is honestly 404.
    const existingRoom = rooms.get(code);
    const watched = existingRoom !== undefined && existingRoom.participants.size > 0;
    if (!meta && !watched) {
      sendJson(res, 404, {
        error: "Unknown webhook code — the session may have expired. Open the tool again for a fresh URL.",
      });
      return true;
    }
    if (meta && (meta.closed || new Date(meta.expiresAt).getTime() < rateNow)) {
      sendJson(res, 410, { error: "This webhook session has ended. The inbox no longer accepts requests." });
      return true;
    }

    // raw body of any content type, capped honestly. Oversize bodies are
    // drained (not destroyed) so the sender gets a clean 413 instead of a
    // socket reset — real webhook senders log the status they receive.
    const chunks: Buffer[] = [];
    let size = 0;
    let overflow = false;
    await new Promise<void>((resolve) => {
      req.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > HOOK_BODY_MAX) {
          overflow = true;
          chunks.length = 0; // keep draining; nothing past the cap is kept
        } else if (!overflow) {
          chunks.push(chunk);
        }
      });
      req.on("end", () => resolve());
      req.on("error", () => resolve());
      req.on("close", () => resolve());
    });
    if (overflow) {
      sendJson(res, 413, {
        error: `Body over ${HOOK_BODY_MAX / 1024} KB — the inspector keeps events small on purpose.`,
      });
      return true;
    }
    const rawBody = Buffer.concat(chunks);
    const printable = rawBody.subarray(0, 512).every(
      (b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127) || b >= 160,
    );
    let bodyField: string;
    let bodyKind: "text" | "base64" | "none";
    if (!rawBody.length) {
      bodyField = "";
      bodyKind = "none";
    } else if (printable) {
      bodyKind = "text";
      bodyField = rawBody.toString("utf8");
    } else {
      bodyKind = "base64";
      bodyField = rawBody.toString("base64");
    }
    let truncated = false;
    if (bodyField.length > HOOK_EVENT_BODY_MAX) {
      bodyField = bodyField.slice(0, HOOK_EVENT_BODY_MAX);
      truncated = true;
    }

    const safeHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (
        k.startsWith("x-forwarded") ||
        k === "host" ||
        k === "connection" ||
        k === "content-length" ||
        k === "transfer-encoding"
      )
        continue;
      safeHeaders[k] = String(v).slice(0, 200);
    }

    const payload = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      method,
      path: fullUrl,
      headers: safeHeaders,
      bodyKind,
      body: bodyField,
      truncated,
      size: rawBody.length,
    };
    const envelope: AppEventRow = {
      from: "webhook",
      name: "Webhook",
      device: "server",
      type: "webhook:in",
      payload,
      at: nowIso(),
    };

    const room = getOrCreateRoom(code);
    if (room.participants.size === 0 && room.emptySince === null) room.emptySince = rateNow; // unviewed rooms still sweep
    persistAppEvent(room, envelope);
    io.to(code).emit("app:event", envelope);
    recordReplay(room, "app:event", envelope); // Q3 replay ring (every app:event broadcast)
    touchRoom(code);
    console.log(`[relay-service] webhook ${method} ${url} -> ${code} (${rawBody.length}B)`);

    // Answer the sender: the owner's custom response when enabled, otherwise
    // the plain ack the inspector has always given. A custom body is sent
    // verbatim (it was validated when the config was saved); 204 carries no
    // body by definition.
    const cfg = room.hookResponse;
    if (cfg && cfg.enabled) {
      if (cfg.status === 204) {
        res.writeHead(204);
        res.end();
      } else {
        res.setHeader("Content-Type", `${cfg.contentType}; charset=utf-8`);
        res.writeHead(cfg.status);
        res.end(cfg.contentType === "application/json" && !cfg.body.trim() ? "{}" : cfg.body);
      }
      console.log(`[relay-service] webhook custom response ${cfg.status} (${cfg.contentType}) -> ${code}`);
    } else {
      sendJson(res, 200, { ok: true, id: payload.id });
    }
    return true;
  }

  // -- create -----------------------------------------------------------------
  if (method === "POST" && url === "/api/session") {
    if (!isAuthorized(req)) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const body = await readJson(req);
    const appId = typeof body.appId === "string" ? body.appId.trim().slice(0, 64) : "";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, TITLE_MAX) : "";
    if (!appId) {
      sendJson(res, 400, { error: "appId is required" });
      return true;
    }
    if (sessions.size >= MAX_SESSIONS) {
      const now = Date.now();
      for (const [code, meta] of sessions) {
        if (new Date(meta.expiresAt).getTime() < now) sessions.delete(code);
      }
      if (sessions.size >= MAX_SESSIONS) {
        sendJson(res, 429, { error: "Session capacity reached, try again later" });
        return true;
      }
    }
    const now = new Date();
    const code = generateSessionCode();
    if (!code) {
      sendJson(res, 503, { error: "Could not allocate a free session code — try again in a moment" });
      return true;
    }
    const meta: SessionMeta = {
      code,
      appId,
      title: title || null,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
      closed: false,
    };
    sessions.set(meta.code, meta);
    try {
      await store.putSession(meta); // durable before the code is handed out
      noteStoreWrite(true);
    } catch (err) {
      console.error(`[relay-service] failed to persist session ${meta.code}:`, err);
      noteStoreWrite(false);
    }
    console.log(`[relay-service] session ${meta.code} registered (appId=${meta.appId})`);
    sendJson(res, 201, sessionResponse(meta));
    return true;
  }

  // -- lookup / rename --------------------------------------------------------
  const sessionMatch = /^\/api\/session\/([^/]+)$/.exec(url);
  if (sessionMatch) {
    let rawCode = sessionMatch[1];
    try {
      rawCode = decodeURIComponent(rawCode);
    } catch {
      // keep raw value; normalizeCode strips invalid characters anyway
    }
    const code = normalizeCode(rawCode);
    const meta = code ? sessions.get(code) : undefined;

    if (method === "GET") {
      if (!meta) {
        sendJson(res, 404, {
          error: "We could not find that session. Codes look like K7T-29Q; double-check it, or ask for a new code.",
          reason: "not_found",
        });
      } else if (meta.closed) {
        sendJson(res, 410, {
          error: "This session was ended by a participant. You can start a new one in seconds.",
          reason: "closed",
        });
      } else if (new Date(meta.expiresAt).getTime() < Date.now()) {
        sendJson(res, 410, {
          error: "This session has expired. Sessions live for 24 hours, so start a new one.",
          reason: "expired",
        });
      } else {
        sendJson(res, 200, sessionResponse(meta));
      }
      return true;
    }

    if (method === "PATCH") {
      if (!isAuthorized(req)) return sendJson(res, 401, { error: "Unauthorized" }), true;
      if (!meta) {
        sendJson(res, 404, { error: "Session not found.", reason: "not_found" });
        return true;
      }
      if (meta.closed) {
        sendJson(res, 410, { error: "This session was ended.", reason: "closed" });
        return true;
      }
      if (new Date(meta.expiresAt).getTime() < Date.now()) {
        // Same 410 branch the sibling GET returns — an expired session must not
        // accept renames (nor broadcast session:title into a dead room).
        sendJson(res, 410, { error: "This session has expired.", reason: "expired" });
        return true;
      }
      const body = await readJson(req);
      if (typeof body.title !== "string") {
        sendJson(res, 400, { error: "A title string is required." });
        return true;
      }
      meta.title = body.title.trim().slice(0, TITLE_MAX) || null;
      store
        .putSession(meta)
        .then(() => noteStoreWrite(true))
        .catch((err) => {
          console.error(`[relay-service] failed to persist rename for ${code}:`, err);
          noteStoreWrite(false);
        });
      // Live-sync the rename to every device inside the session room so the
      // header title updates everywhere without a reload.
      io.to(code).emit("session:title", { code, title: meta.title });
      sendJson(res, 200, sessionResponse(meta));
      return true;
    }
  }

  // -- close ------------------------------------------------------------------
  if (method === "POST" && /^\/close\/[^/]+$/.test(url)) {
    await handleCloseRequest(req, res);
    return true;
  }

  return false; // not a control route — let engine.io handle it
}

/** Uppercase, strip anything that is not A-Z or 2-9, max 8 chars. */
function normalizeCode(code: unknown): string {
  if (typeof code !== "string") return "";
  return code.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 8);
}

function getOrCreateRoom(code: string): Room {
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      createdAt: nowIso(),
      participants: new Map(),
      texts: [],
      chat: [],
      files: new Map(),
      strokes: [],
      polls: new Map(),
      doc: null,
      appEvents: [],
      eventSeq: 0,
      hookResponse: null,
      gate: { enabled: false }, // Q3: waiting-room gate, live-only
      waiting: new Map(), // Q3: parked gate arrivals, live-only
      knownClients: new Set(), // Q3: reconnect-bypass memory, live-only
      replay: [], // Q3: reconnect-continuity ring, live-only
      replaySeq: 0,
      emptySince: null,
    };
    rooms.set(code, room);
  }
  return room;
}

/** Stamp the next per-room monotonically-increasing seq onto a persisted event. */
function nextEventSeq(room: Room): number {
  room.eventSeq += 1;
  return room.eventSeq;
}

/**
 * Append a persisted app event with type-aware retention.
 *
 * The ring stays ONE chronological array (replay order == broadcast order,
 * which the clients' snapshot-boundary logic relies on), but eviction is no
 * longer blind FIFO:
 *   - 'cap:line' captions get their own MAX_CAP_LINES quota, so one fast
 *     speaker cannot roll tool state out of the ring;
 *   - the newest event of each LATEST_STATE_TYPES entry is pinned — late
 *     joiners always replay the live doc / lock / webhook config / spotlight
 *     / slide index regardless of how loud the stream types have been.
 * Total memory stays bounded at MAX_APP_EVENTS rows.
 */
function persistAppEvent(room: Room, envelope: AppEventRow): void {
  envelope.seq = nextEventSeq(room);
  const events = room.appEvents;
  events.push(envelope);

  if (envelope.type === "cap:line") {
    let excess = 0;
    for (const e of events) if (e.type === "cap:line") excess++;
    excess -= MAX_CAP_LINES;
    for (let i = 0; excess > 0 && i < events.length; i++) {
      if (events[i].type === "cap:line") {
        events.splice(i, 1);
        excess--;
        i--;
      }
    }
  }

  while (events.length > MAX_APP_EVENTS) {
    const pinned = new Set<number>(); // indices of the newest event per latest-state type
    const newest = new Map<string, number>();
    for (let i = 0; i < events.length; i++) {
      if (LATEST_STATE_TYPES.has(events[i].type)) newest.set(events[i].type, i);
    }
    for (const idx of newest.values()) pinned.add(idx);
    let victim = -1;
    for (let i = 0; i < events.length; i++) {
      if (!pinned.has(i)) {
        victim = i;
        break;
      }
    }
    events.splice(victim < 0 ? 0 : victim, 1); // degenerate all-pinned ring still stays bounded
  }
}

// ---------------------------------------------------------------------------
// Q3 reconnect-continuity replay ring (memory only — never persisted)
//
// Every room-wide broadcast of the continuity event set is appended here in
// its SANITIZED broadcast shape (never the raw client payload). Rejoining
// clients ask for it with `replay: true` in the join and receive only the
// VOLATILE CONTINUITY types — strokes, texts, notes, polls and other
// snapshot-borne state are deliberately NOT duplicated.
// ---------------------------------------------------------------------------
const REPLAY_RING_MAX = 120;
const REPLAY_CAP_LINES = 20;
// App-event types whose newest broadcast fully describes live-only state.
const REPLAY_CONTINUITY_LAST = new Set([
  "present:pointer",
  "browse:pointer",
  "browse:url",
  "present:index",
  "call:spotlight",
  "call:ptt",
  "clicker:state",
]);

/** Append one sanitized broadcast to the room's replay ring (bounded). */
function recordReplay(room: Room, type: string, payload: unknown): void {
  room.replay.push({
    seq: ++room.replaySeq,
    type,
    payload: (payload ?? {}) as Record<string, unknown>,
  });
  if (room.replay.length > REPLAY_RING_MAX) {
    room.replay.splice(0, room.replay.length - REPLAY_RING_MAX);
  }
}

/**
 * Extract the reconnect-continuity slice of the replay ring: the newest
 * broadcast per volatile latest-state app type, the latest still-raised hand
 * per sender (call:hand {raised, pid}), and the last 20 caption lines.
 * Entries keep the app:event envelope shape clients already apply, wrapped
 * as ReplayEvent {seq, type: 'app:event', payload: envelope}.
 */
function replayContinuity(room: Room): ReplayEvent[] {
  const latest = new Map<string, ReplayEvent>();
  const latestRaise = new Map<string, ReplayEvent>();
  const capLines: ReplayEvent[] = [];
  for (const ev of room.replay) {
    if (ev.type !== "app:event") continue;
    const envelope = ev.payload as unknown as {
      type?: unknown;
      from?: unknown;
      payload?: unknown;
    };
    const appType = typeof envelope?.type === "string" ? envelope.type : "";
    if (REPLAY_CONTINUITY_LAST.has(appType)) {
      latest.set(appType, ev);
    } else if (appType === "call:hand") {
      const inner = (envelope.payload ?? {}) as { pid?: unknown; raised?: unknown };
      let who = "?";
      if (typeof inner.pid === "string" && inner.pid) who = inner.pid;
      else if (typeof envelope.from === "string") who = envelope.from;
      // "Latest raise per sender": a hand lowered before the drop must NOT
      // come back raised after a reconnect.
      if (inner.raised === true) latestRaise.set(who, ev);
      else latestRaise.delete(who);
    } else if (appType === "cap:line") {
      capLines.push(ev);
      if (capLines.length > REPLAY_CAP_LINES) capLines.shift();
    }
  }
  const out = [...latest.values(), ...latestRaise.values(), ...capLines];
  out.sort((a, b) => a.seq - b.seq); // original broadcast order — apply-path safe
  return out;
}

function sortedParticipants(room: Room): Participant[] {
  return Array.from(room.participants.values()).sort((a, b) =>
    a.joinedAt < b.joinedAt ? -1 : a.joinedAt > b.joinedAt ? 1 : 0,
  );
}

/** Poll without the internal `voters` map. */
function sanitizedPoll(poll: Poll) {
  return {
    id: poll.id,
    question: poll.question,
    options: poll.options.map((o) => ({ text: o.text, votes: o.votes })),
    createdAt: poll.createdAt,
  };
}

/**
 * Full room snapshot for late joiners / refreshes.
 *
 * Default (legacy) shape keeps every file's WHOLE chunk array in the frame —
 * required by clients that joined without `leanFiles: true`.
 *
 * Lean mode (`leanFiles: true` in the join/room:state payload) ships file
 * METADATA only — no `chunks`. A room holding ~50-80MB of shared files would
 * otherwise ride one multi-tens-of-MB socket frame into every phone that
 * joins late and stall it for minutes. Lean clients fetch chunks on demand
 * through the `file:pull` channel below.
 */
function roomStatePayload(room: Room, selfId: string, opts?: { leanFiles?: boolean }) {
  const leanFiles = opts?.leanFiles === true;
  // Q3: the waiting-room gate rides every snapshot; the parked queue rides
  // only in snapshots requested by the host (earliest joinedAt participant).
  const roster = sortedParticipants(room);
  const host = roster[0];
  const waiting =
    host && host.id === selfId
      ? Array.from(room.waiting.values()).map((e) => ({
          waitId: e.waitId,
          clientId: e.clientId,
          name: e.name,
          device: e.device,
          joinedAt: e.joinedAt,
        }))
      : undefined;
  return {
    code: room.code,
    createdAt: room.createdAt,
    // Cosmetic session title (set via the registry PATCH). Late joiners read it
    // from this snapshot; live renames arrive as a `session:title` broadcast.
    title: sessions.get(room.code)?.title ?? null,
    selfId,
    participants: roster,
    gate: { enabled: room.gate.enabled },
    ...(waiting ? { waiting } : {}),
    texts: room.texts.slice(),
    chat: room.chat.slice(),
    polls: Array.from(room.polls.values()).map(sanitizedPoll),
    strokes: room.strokes.slice(),
    doc: room.doc ? { ...room.doc } : null,
    appEvents: room.appEvents.slice(),
    files: Array.from(room.files.values()).map((f) =>
      leanFiles
        ? {
            fileId: f.fileId,
            name: f.name,
            relPath: f.relPath,
            slot: f.slot,
            ownerId: f.ownerId,
            size: f.size,
            type: f.type,
            chunkCount: f.chunkCount,
            receivedBytes: f.receivedBytes,
            complete: f.complete,
            from: f.from,
            device: f.device,
            at: f.at,
          }
        : {
            fileId: f.fileId,
            name: f.name,
            relPath: f.relPath,
            slot: f.slot,
            ownerId: f.ownerId,
            size: f.size,
            type: f.type,
            chunkCount: f.chunkCount,
            chunks: f.chunks.slice(),
            complete: f.complete,
            from: f.from,
            device: f.device,
            at: f.at,
          },
    ),
  };
}

function broadcastPresence(room: Room): void {
  io.to(room.code).emit("presence", { participants: sortedParticipants(room) });
}

/**
 * Remove a socket from the room it is tracked in. Broadcasts presence to the
 * remaining sockets and marks `emptySince` when the room becomes empty.
 */
function removeFromRoom(socketId: string): void {
  const code = socketRooms.get(socketId);
  if (!code) return;
  socketRooms.delete(socketId);
  const room = rooms.get(code);
  if (!room) return;
  if (room.participants.delete(socketId)) {
    if (room.participants.size === 0) {
      room.emptySince = Date.now();
    } else {
      broadcastPresence(room);
    }
  }
}

/** Q3: drop a socket's parked waiting entries and tell the host it left. */
function parkedCleanup(room: Room, socketId: string): void {
  for (const [waitId, entry] of Array.from(room.waiting)) {
    if (entry.socketId !== socketId) continue;
    room.waiting.delete(waitId);
    const host = sortedParticipants(room)[0];
    if (host) io.to(host.id).emit("wait:left", { waitId });
  }
}

// Q3: the live-only reconnect memory stays bounded — one room cannot collect
// more distinct clientIds than joiners, but a public code hammered for hours
// still must not grow the set without limit.
const MAX_KNOWN_CLIENTS = 1000;

/** Remember a clientId as having been admitted, so its reconnects skip the gate. */
function rememberClient(room: Room, clientId: string): void {
  room.knownClients.add(clientId);
  if (room.knownClients.size > MAX_KNOWN_CLIENTS) {
    const oldest = room.knownClients.values().next().value;
    if (oldest !== undefined) room.knownClients.delete(oldest);
  }
}

interface Ctx {
  room: Room;
  code: string;
  participant: Participant;
}

/** Resolve the (room, participant) context for a socket, if any. */
function roomCtx(socketId: string): Ctx | null {
  const code = socketRooms.get(socketId);
  if (!code) return null;
  const room = rooms.get(code);
  if (!room) {
    socketRooms.delete(socketId);
    return null;
  }
  const participant = room.participants.get(socketId);
  if (!participant) return null;
  return { room, code, participant };
}

function roomFileBytes(room: Room): number {
  let total = 0;
  for (const f of room.files.values()) total += f.receivedBytes || 0;
  return total;
}

/** Declared reservations of started transfers — gates new file:start calls. */
function roomFileReserved(room: Room): number {
  let total = 0;
  for (const f of room.files.values()) total += f.size;
  return total;
}

// ---------------------------------------------------------------------------
// HTTP server + internal control endpoint (POST /close/:code)
// ---------------------------------------------------------------------------
const httpServer = createServer((req: IncomingMessage, res: ServerResponse) => {
  // Fallback only. With socket.io attached at path "/", engine.io intercepts
  // every http request (see the handleRequest patch below), so this listener
  // effectively never runs. Kept for robustness if the path ever changes.
  res.setHeader("Content-Type", "application/json");
  res.statusCode = 404;
  res.end(JSON.stringify({ ok: false }));
});

/**
 * POST /close/:code with header `x-relay-key`.
 * Broadcasts `room:closed`, disconnects the room's sockets, deletes room
 * state and permanently marks the code as closed (registry row too, in
 * memory and in the durable store).
 */
async function handleCloseRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = (req.url || "/").split("?")[0];
  const match = /^\/close\/([^/]+)$/.exec(url);
  if (!match) {
    return sendJson(res, 404, { ok: false });
  }

  if (!isAuthorized(req)) {
    return sendJson(res, 401, { ok: false });
  }

  let rawCode = match[1];
  try {
    rawCode = decodeURIComponent(rawCode);
  } catch {
    // keep raw value; normalizeCode strips invalid characters anyway
  }
  const code = normalizeCode(rawCode);
  if (!code) {
    return sendJson(res, 400, { ok: false });
  }

  // Registry: mark the session ended even when no room was ever opened.
  const meta = sessions.get(code);
  if (meta && !meta.closed) meta.closed = true;

  const room = rooms.get(code);
  if (!room && !meta) {
    return sendJson(res, 404, { ok: false });
  }

  if (room) {
    // Broadcast, kick everyone, wipe state, remember the code as closed.
    io.to(code).emit("room:closed", { code, reason: "ended" });
    for (const [sid, roomCode] of Array.from(socketRooms.entries())) {
      if (roomCode === code) socketRooms.delete(sid);
    }
    rooms.delete(code);
    dirtyRooms.delete(code);
    // Give the room:closed emit a moment to flush before kicking the sockets —
    // disconnecting synchronously races the async transport write.
    setTimeout(() => io.in(code).disconnectSockets(true), 150);
  }
  closedCodes.add(code);

  // Durable close: the registry row flips to closed=true and a closed marker
  // keeps socket joins refusing this code until the original expiry. The
  // room snapshot is dropped — its content is gone for good.
  try {
    if (meta) {
      await store.putSession(meta);
      await store.putClosed({ code, until: meta.expiresAt });
    } else {
      await store.putClosed({ code, until: new Date(Date.now() + SESSION_TTL_MS).toISOString() });
    }
    await store.forgetRoom(code);
    noteStoreWrite(true);
  } catch (err) {
    console.error(`[relay-service] failed to persist close for ${code}:`, err);
    noteStoreWrite(false);
  }

  console.log(`[relay-service] room ${code} closed via /close endpoint`);
  return sendJson(res, 200, { ok: true });
}

// ---------------------------------------------------------------------------
// socket.io server
// ---------------------------------------------------------------------------
const io = new Server(httpServer, {
  path: SOCKET_IO_PATH,
  cors: { origin: "*", methods: ["GET", "POST"] },
  maxHttpBufferSize: 5e6,
  pingTimeout: 60000,
  pingInterval: 25000,
});

/**
 * Because socket.io is attached with path "/", engine.io treats EVERY http
 * request on this server as its own (its check is a prefix match of "/" vs
 * the request URL) and plain `request` listeners never fire. To keep the
 * mandated socket.io path untouched while still exposing POST /close/:code
 * on the same port, we intercept exactly that route inside engine.io's
 * request handler and delegate all other requests to the original engine.io
 * logic (handshakes, polling, etc.).
 */
const engineWithHandleRequest = io.engine as unknown as {
  handleRequest: (req: IncomingMessage, res: ServerResponse) => void;
};
const originalEngineHandleRequest = engineWithHandleRequest.handleRequest.bind(io.engine);
engineWithHandleRequest.handleRequest = (req, res) => {
  Promise.resolve(handleControlRequest(req, res))
    .then((handled) => {
      if (!handled) originalEngineHandleRequest(req, res);
    })
    .catch((err) => {
      console.error("[relay-service] control request failed:", err);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: "Internal server error" });
    });
};

/**
 * Register an event whose client may pass an acknowledgement callback.
 * Guarantees the ack is invoked exactly once per invocation, and that a
 * thrown error in a handler does not crash the process.
 *
 * Events listed in EVENT_RATE_CLASS are also token-bucket limited per socket:
 * "ack" mode answers with an honest error ack (the client awaits it),
 * "silent" mode drops the event without answering (fire-and-forget clients).
 */
function registerAcked(socket: Socket, event: string, handler: (payload: any, ack: Ack) => void): void {
  const rate = EVENT_RATE_CLASS[event];
  socket.on(event, (...args: any[]) => {
    const last = args.length > 0 ? args[args.length - 1] : undefined;
    const ack: Ack = typeof last === "function" ? (last as Ack) : () => {};
    const payload = args.length > 0 ? args[0] : undefined;
    if (rate && !consumeRate(socket.id, rate.cls)) {
      if (rate.mode !== "silent") {
        ack({ ok: false, error: "Rate limit reached — slow down a moment and try again." });
      }
      return;
    }
    try {
      handler(payload, ack);
    } catch (err) {
      console.error(`[relay-service] handler error for "${event}":`, err);
      ack({ ok: false, error: "Internal server error" });
    }
  });
}

const STROKE_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

/**
 * Stroke colors are whitelisted to hex before storage: they are echoed to
 * peers and end up inside SVG attributes in the client's export, so any
 * other string falls back to the default ink instead of being trusted.
 */
function coerceStrokeColor(raw: unknown): string {
  return typeof raw === "string" && STROKE_COLOR_RE.test(raw) ? raw : "#000000";
}

io.on("connection", (socket) => {
  // -- join -----------------------------------------------------------------
  registerAcked(socket, "join", (payload, ack) => {
    const code = normalizeCode(payload?.code);
    if (!code) {
      return ack({ ok: false, error: "Invalid session code" });
    }
    if (closedCodes.has(code)) {
      return ack({ ok: false, reason: "closed", error: "This session was ended" });
    }

    // Registry gate (same accessor GET /api/session/:code uses): a code the
    // registry has marked closed or expired never opens a room here again —
    // this kills ghost rooms of expired sessions and raw-socket room
    // fabrication for known-dead codes. Rows are ABSENT on self-hosted/dev
    // deployments (the registry then lives in the Next.js store), so an
    // unknown code without a death marker can still open a room; once the
    // relay actually hosts registry rows (sessions.size > 0), unknown codes
    // are honestly refused like the public lookup endpoint does.
    const meta = sessions.get(code);
    if (meta?.closed) {
      return ack({ ok: false, reason: "closed", error: "This session was ended" });
    }
    const expired = meta
      ? new Date(meta.expiresAt).getTime() < Date.now()
      : expiredCodes.has(code);
    if (expired) {
      return ack({ ok: false, reason: "expired", error: "This session has expired" });
    }
    if (!meta && sessions.size > 0) {
      // The relay hosts registry rows, so a code with no row was never a
      // session — same answer as the public lookup endpoint.
      return ack({ ok: false, reason: "not_found", error: "No room with that code" });
    }

    const room = getOrCreateRoom(code);

    // A socket lives in exactly ONE room — detach it from any previous one.
    const prevCode = socketRooms.get(socket.id);
    if (prevCode && prevCode !== code) {
      socket.leave(prevCode);
      removeFromRoom(socket.id);
    }

    socket.join(code);
    socketRooms.set(socket.id, code);

    let name = typeof payload?.name === "string" ? payload.name.trim() : "";
    if (!name) name = "Guest";
    if (name.length > MAX_NAME_CHARS) name = name.slice(0, MAX_NAME_CHARS);
    const device: Device =
      payload?.device === "tablet" || payload?.device === "desktop" ? payload.device : "phone";
    const clientId =
      typeof payload?.clientId === "string" && payload.clientId
        ? payload.clientId.slice(0, 64)
        : socket.id;
    const wantsReplay = payload?.replay === true;

    // -- Q3 waiting-room gate -------------------------------------------------
    // While the host screens arrivals, NEW clientIds park here instead of
    // joining. Honest bypasses keep the gate from ever locking a room's own
    // people out of their session:
    //   - a clientId already in the roster, or seen here before (the
    //     live-only knownClients memory), is a RECONNECTING participant, not
    //     a new arrival — parking them would strand every network blip (and
    //     the replay-continuity path) behind an empty chair;
    //   - an empty room has nobody able to admit anyone, so the first joiner
    //     through an enabled gate IS the host and walks straight in.
    const knownClient =
      room.knownClients.has(clientId) ||
      Array.from(room.participants.values()).some((p) => p.clientId === clientId);
    if (room.gate.enabled && room.participants.size > 0 && !knownClient) {
      // The same client parking twice (socket re-join, fresh socket after a
      // drop whose disconnect has not landed yet) must not stack duplicate
      // prompts for the host — drop the stale entries first.
      const purged: string[] = [];
      for (const [oldWaitId, entry] of Array.from(room.waiting)) {
        if (entry.clientId === clientId || entry.socketId === socket.id) {
          room.waiting.delete(oldWaitId);
          purged.push(oldWaitId);
        }
      }
      const waitId = makeId();
      const parkedAt = Date.now();
      room.waiting.set(waitId, {
        waitId,
        clientId,
        name,
        device,
        joinedAt: parkedAt,
        socketId: socket.id,
        leanFiles: payload?.leanFiles === true,
        wantsReplay,
      });
      ack({ ok: true, pending: true, waitId });
      const host = sortedParticipants(room)[0];
      if (host) {
        for (const oldWaitId of purged) io.to(host.id).emit("wait:left", { waitId: oldWaitId });
        // Host socket ONLY — parked arrivals are nobody else's business.
        io.to(host.id).emit("wait:new", {
          participant: { waitId, clientId, name, device, joinedAt: parkedAt },
        });
      }
      console.log(`[relay-service] ${socket.id} parked at the gate of ${code} as ${name} (${device})`);
      return;
    }

    room.participants.set(socket.id, { id: socket.id, clientId, name, device, joinedAt: nowIso() });
    room.emptySince = null;
    rememberClient(room, clientId); // Q3: this clientId may now reconnect past the gate

    ack({
      ok: true,
      selfId: socket.id,
      state: roomStatePayload(room, socket.id, { leanFiles: payload?.leanFiles === true }),
      // Q3: reconnect continuity — volatile live-state only, never a copy of
      // what the snapshot already carries.
      ...(wantsReplay ? { replay: replayContinuity(room) } : {}),
    });
    broadcastPresence(room); // to the whole room, including the new socket
    console.log(`[relay-service] ${socket.id} joined ${code} as ${name} (${device})`);
  });

  // -- leave ----------------------------------------------------------------
  registerAcked(socket, "leave", (_payload, ack) => {
    const code = socketRooms.get(socket.id);
    if (code) {
      const leavingRoom = rooms.get(code);
      if (leavingRoom) parkedCleanup(leavingRoom, socket.id); // Q3: a parked socket leaving
      socket.leave(code);
      removeFromRoom(socket.id);
      console.log(`[relay-service] ${socket.id} left ${code}`);
    }
    ack({ ok: true });
  });

  // -- room state (refresh snapshot for the requesting socket) ---------------
  registerAcked(socket, "room:state", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    ack({
      ok: true,
      selfId: socket.id,
      state: roomStatePayload(ctx.room, socket.id, { leanFiles: payload?.leanFiles === true }),
    });
  });

  // -- Q3 waiting-room gate + host-only room controls -------------------------
  // The "host" is the room's earliest joinedAt participant — the same
  // de-facto convention the file-removal check uses. Every control below is
  // enforced relay-side; the client UI is never trusted to decide who hosts.
  // All ride the generic rate bucket.

  registerAcked(socket, "room:gate", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    if (sortedParticipants(ctx.room)[0]?.id !== socket.id) {
      return ack({ ok: false, reason: "host only", error: "Only the session host can change the waiting room" });
    }
    const enabled = payload?.enabled === true;
    ctx.room.gate.enabled = enabled;
    // Live-only state (never persisted) — no touchRoom here.
    io.to(ctx.code).emit("gate:changed", { enabled }); // ALL room sockets, parked ones included
    if (!enabled && ctx.room.waiting.size > 0) {
      // Closing the gate removes its only future (admission): sockets still
      // parked would otherwise wait forever on a room that can no longer let
      // them in. Each gets an honest denial and is dropped — their client
      // then rejoins through the now-open door if the page stays open.
      const parked = Array.from(ctx.room.waiting.values());
      ctx.room.waiting.clear();
      for (const entry of parked) {
        io.to(entry.socketId).emit("wait:denied", { reason: "the host closed the waiting room" });
      }
      setTimeout(() => {
        for (const entry of parked) io.sockets.sockets.get(entry.socketId)?.disconnect(true);
      }, 150);
    }
    ack({ ok: true, enabled });
    console.log(`[relay-service] gate ${enabled ? "enabled" : "disabled"} in ${ctx.code} by ${socket.id}`);
  });

  registerAcked(socket, "wait:decide", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    if (sortedParticipants(ctx.room)[0]?.id !== socket.id) {
      return ack({ ok: false, reason: "host only", error: "Only the session host can decide the waiting room" });
    }
    const waitId = typeof payload?.waitId === "string" ? payload.waitId : "";
    const entry = waitId ? ctx.room.waiting.get(waitId) : undefined;
    if (!entry) return ack({ ok: false, error: "Unknown waiting entry" });
    const admit = payload?.admit === true;
    ctx.room.waiting.delete(waitId);
    io.to(socket.id).emit("wait:left", { waitId }); // the host's prompt is settled
    if (admit) {
      // Complete the join exactly like a normal join completion.
      rememberClient(ctx.room, entry.clientId); // Q3: admitted clients reconnect past the gate
      ctx.room.participants.set(entry.socketId, {
        id: entry.socketId,
        clientId: entry.clientId,
        name: entry.name,
        device: entry.device,
        joinedAt: nowIso(),
      });
      ctx.room.emptySince = null;
      broadcastPresence(ctx.room);
      io.to(entry.socketId).emit("wait:admitted", {
        selfId: entry.socketId,
        state: roomStatePayload(ctx.room, entry.socketId, { leanFiles: entry.leanFiles }),
        ...(entry.wantsReplay ? { replay: replayContinuity(ctx.room) } : {}),
      });
      console.log(`[relay-service] ${entry.socketId} admitted to ${ctx.code} as ${entry.name} (${entry.device})`);
    } else {
      io.to(entry.socketId).emit("wait:denied", { reason: "the host didn't admit you" });
      const sid = entry.socketId;
      // Same beat as the room:closed kick — let the denial flush first.
      setTimeout(() => io.sockets.sockets.get(sid)?.disconnect(true), 150);
      console.log(`[relay-service] ${entry.socketId} denied at the gate of ${ctx.code}`);
    }
    ack({ ok: true, waitId, admitted: admit });
  });

  registerAcked(socket, "room:muteall", (_payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    if (sortedParticipants(ctx.room)[0]?.id !== socket.id) {
      return ack({ ok: false, reason: "host only", error: "Only the session host can mute everyone" });
    }
    // app:event-shaped, volatile, sender-excluded. Not persisted and NOT
    // given a replay ring slot: a muteall replayed into a reconnect would
    // mute devices the host never muted.
    socket.to(ctx.code).emit("app:event", {
      from: socket.id,
      name: ctx.participant.name,
      device: ctx.participant.device,
      type: "call:muteall",
      payload: {},
      at: nowIso(),
    });
    ack({ ok: true });
    console.log(`[relay-service] muteall broadcast in ${ctx.code} by ${socket.id}`);
  });

  registerAcked(socket, "presence:idle", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    // Any participant may flag their own idle state; the full-roster presence
    // broadcast lets every client render (and clear) it with no extra events.
    ctx.participant.idle = Boolean(payload?.idle);
    broadcastPresence(ctx.room);
    ack({ ok: true });
  });

  // -- text sharing ----------------------------------------------------------
  registerAcked(socket, "text:send", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const content = typeof payload?.content === "string" ? payload.content : "";
    if (typeof payload?.content !== "string") {
      return ack({ ok: false, error: "Text content required" });
    }
    if (content.length > MAX_TEXT_CHARS) {
      return ack({ ok: false, error: `Text too long (max ${MAX_TEXT_CHARS} chars)` });
    }
    const item: TextItem = {
      id: typeof payload?.id === "string" && payload.id ? payload.id : makeId(),
      content,
      from: ctx.participant.name,
      fromId: ctx.participant.clientId,
      device: ctx.participant.device,
      at: nowIso(),
    };
    ctx.room.texts.push(item);
    if (ctx.room.texts.length > MAX_TEXTS) {
      ctx.room.texts.splice(0, ctx.room.texts.length - MAX_TEXTS);
    }
    io.to(ctx.code).emit("text:new", item); // ALL sockets, including sender
    recordReplay(ctx.room, "text:new", item); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true, item });
  });

  registerAcked(socket, "text:clear", (_payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    ctx.room.texts = [];
    io.to(ctx.code).emit("text:cleared", {}); // ALL sockets, including sender
    recordReplay(ctx.room, "text:cleared", {}); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  // -- file transfer ---------------------------------------------------------
  registerAcked(socket, "file:start", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const fileId = typeof payload?.fileId === "string" ? payload.fileId : "";
    const size = Number(payload?.size);
    const chunkCount = Number(payload?.chunkCount);
    if (!fileId || !Number.isFinite(size) || size < 0 || !Number.isInteger(chunkCount) || chunkCount < 1) {
      return ack({ ok: false, error: "Invalid file metadata" });
    }
    if (chunkCount > MAX_CHUNK_COUNT) {
      return ack({ ok: false, error: `Too many chunks (max ${MAX_CHUNK_COUNT})` });
    }
    if (size > MAX_FILE_BYTES) {
      return ack({ ok: false, error: "File too large (max 50MB)" });
    }

    // Ownership: an existing fileId may only be overwritten by its own sender
    // (the client's retry flow re-sends the same id after file:remove). A
    // different device reusing the id would silently hijack or clobber
    // someone else's in-flight/completed transfer — refuse honestly.
    // Legacy snapshot rows without an ownerId stay overwritable (they cannot
    // be attributed to anyone).
    const existing = ctx.room.files.get(fileId);
    if (
      existing &&
      typeof existing.ownerId === "string" &&
      existing.ownerId !== ctx.participant.clientId
    ) {
      return ack({ ok: false, error: "This file id is already in use by another device" });
    }
    // Every surviving existing entry (same owner, or legacy unattributed) is
    // replaced — its old reservation must not be double-counted here.
    const replacedSize = existing ? existing.size : 0;
    if (roomFileReserved(ctx.room) - replacedSize + size > MAX_ROOM_FILE_BYTES) {
      return ack({ ok: false, error: "Room file storage limit (80MB) reached" });
    }

    const item: FileItem = {
      fileId,
      name: typeof payload?.name === "string" ? payload.name : "file",
      relPath:
        typeof payload?.relPath === "string" && payload.relPath
          ? payload.relPath.slice(0, 1024)
          : undefined,
      slot:
        typeof payload?.slot === "string" && /^[a-z][a-z0-9-]{0,23}$/.test(payload.slot)
          ? payload.slot
          : undefined,
      ownerId: ctx.participant.clientId,
      size,
      type: typeof payload?.type === "string" ? payload.type : "application/octet-stream",
      chunkCount,
      chunks: new Array<string | null>(chunkCount).fill(null),
      receivedCount: 0,
      receivedBytes: 0,
      complete: false,
      from: ctx.participant.name,
      device: ctx.participant.device,
      at: nowIso(),
      // Live-only: drives the abandoned-transfer GC (see the fileGcTimer sweep).
      lastActivityAt: Date.now(),
    };
    ctx.room.files.set(fileId, item);

    socket.to(ctx.code).emit("file:new", {
      // everyone EXCEPT the sender
      fileId: item.fileId,
      name: item.name,
      relPath: item.relPath,
      slot: item.slot,
      ownerId: item.ownerId,
      size: item.size,
      type: item.type,
      chunkCount: item.chunkCount,
      from: item.from,
      device: item.device,
      at: item.at,
    });
    ack({ ok: true });
  });

  registerAcked(socket, "file:chunk", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const fileId = typeof payload?.fileId === "string" ? payload.fileId : "";
    const file = fileId ? ctx.room.files.get(fileId) : undefined;
    if (!file) return ack({ ok: false, error: "Unknown file" });
    if (file.complete) return ack({ ok: false, error: "File transfer already finished" });
    const index = Number(payload?.index);
    const data = typeof payload?.data === "string" ? payload.data : "";
    if (!Number.isInteger(index) || index < 0 || index >= file.chunkCount) {
      return ack({ ok: false, error: "Invalid chunk index" });
    }
    if (!data) return ack({ ok: false, error: "Invalid chunk data" });
    if (data.length > MAX_CHUNK_B64) {
      // Declared size gated the quota at file:start; each real chunk must
      // actually fit the client chunker's envelope too.
      return ack({ ok: false, error: "Chunk too large" });
    }

    // Actual received bytes (base64 lengths) are what the relay holds — the
    // declared size must never be the only quota input.
    const prev = file.chunks[index];
    const delta = data.length - (prev ? prev.length : 0);
    if (file.receivedBytes + delta > MAX_FILE_BYTES * 1.4) {
      return ack({ ok: false, error: "File exceeds the transfer byte limit" });
    }
    if (roomFileBytes(ctx.room) + delta > MAX_ROOM_FILE_BYTES * 1.4) {
      return ack({ ok: false, error: "Room file storage limit (80MB) reached" });
    }

    if (prev) {
      file.receivedBytes -= prev.length; // replacing an already-received chunk
    } else {
      file.receivedCount++;
    }
    file.receivedBytes = (file.receivedBytes || 0) + data.length;
    file.chunks[index] = data;
    file.lastActivityAt = Date.now(); // GC freshness — the sender is alive

    socket.to(ctx.code).emit("file:chunk", { fileId, index, data }); // EXCEPT sender
    ack({ ok: true, received: file.receivedCount });
  });

  registerAcked(socket, "file:end", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const fileId = typeof payload?.fileId === "string" ? payload.fileId : "";
    const file = fileId ? ctx.room.files.get(fileId) : undefined;
    if (!file) return ack({ ok: false, error: "Unknown file" });
    file.lastActivityAt = Date.now(); // the sender actively tried to finish
    if (file.receivedCount !== file.chunkCount) {
      // A permanently un-completable file must not be announced as delivered —
      // mid-join receivers would wait forever. Refuse and keep the partial
      // state so the sender can resume (re-send the missing chunks) or fail.
      return ack({
        ok: false,
        reason: "incomplete",
        error: `Transfer incomplete — ${file.receivedCount}/${file.chunkCount} chunks received`,
      });
    }
    file.complete = true;
    socket.to(ctx.code).emit("file:complete", { fileId }); // EXCEPT sender
    touchRoom(ctx.code); // completed files (within the size cap) now persist
    ack({ ok: true });
  });

  registerAcked(socket, "file:remove", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const fileId = typeof payload?.fileId === "string" ? payload.fileId : "";
    const file = fileId ? ctx.room.files.get(fileId) : undefined;
    if (!file) return ack({ ok: false, error: "Unknown file" });
    // Ownership: only the sender (or the room's first-joined participant —
    // the same "host" convention the client panels use) may remove a file.
    // Everyone else gets an honest refusal instead of silently deleting
    // another device's transfer for every viewer.
    const isOwner = typeof file.ownerId === "string" && file.ownerId === ctx.participant.clientId;
    const host = sortedParticipants(ctx.room)[0];
    const isHost = host?.id === socket.id;
    if (!isOwner && !isHost) {
      return ack({ ok: false, error: "Not your file — only the sender or the session host can remove it" });
    }
    ctx.room.files.delete(fileId);
    io.to(ctx.code).emit("file:removed", { fileId }); // ALL sockets, including sender
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  // -- file chunk pull (lean late joiners) -------------------------------------
  // Clients that joined with `leanFiles: true` received file METADATA without
  // chunk payloads. They fetch stored chunks here: emit { fileId, fromByte }
  // and the relay unicasts the next batch of stored chunks as regular
  // 'file:chunk' events (the same apply path as live transfers), then acks
  // { sent, receivedCount, complete, nextByte }. Loop while sent > 0 and
  // chunks are missing; fromByte is a byte offset into the file (chunks are
  // fixed CHUNK_SIZE, so it maps straight to a chunk index).
  registerAcked(socket, "file:pull", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const fileId = typeof payload?.fileId === "string" ? payload.fileId : "";
    const file = fileId ? ctx.room.files.get(fileId) : undefined;
    if (!file) return ack({ ok: false, error: "Unknown file" });
    const fromByte = Number(payload?.fromByte ?? 0);
    if (!Number.isFinite(fromByte) || fromByte < 0) {
      return ack({ ok: false, error: "Invalid fromByte" });
    }
    const start = Math.floor(fromByte / CHUNK_SIZE);
    if (!Number.isInteger(start) || start < 0) {
      return ack({ ok: false, error: "Invalid fromByte" });
    }

    // Serve available chunks up to a per-pull byte budget — one pull never
    // becomes a multi-MB frame; the client loops. Missing chunks (in-flight
    // file) are skipped; `sent` tells the caller whether anything new landed.
    const PULL_BATCH_B64 = 2 * 1024 * 1024;
    let sent = 0;
    let lastDelivered = -1;
    let batchBytes = 0;
    for (let i = start; i < file.chunkCount && batchBytes < PULL_BATCH_B64; i++) {
      const data = file.chunks[i];
      if (!data) continue;
      io.to(socket.id).emit("file:chunk", { fileId, index: i, data }); // ONLY requester
      batchBytes += data.length;
      lastDelivered = i;
      sent += 1;
    }
    const nextByte =
      lastDelivered >= 0
        ? Math.min((lastDelivered + 1) * CHUNK_SIZE, file.size)
        : Math.min(start * CHUNK_SIZE, file.size);
    ack({
      ok: true,
      sent,
      receivedCount: file.receivedCount,
      complete: file.complete,
      nextByte,
    });
  });

  // -- whiteboard --------------------------------------------------------------
  registerAcked(socket, "draw:segment", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const strokeId = typeof payload?.strokeId === "string" ? payload.strokeId : "";
    if (!strokeId) return ack({ ok: false, error: "Invalid strokeId" });

    let stroke = ctx.room.strokes.find((s) => s.strokeId === strokeId);
    if (!stroke) {
      stroke = {
        strokeId,
        // Key ownership by the STABLE per-tab clientId, not the volatile
        // socket.id — a reconnect (new socket.id) or reload must not forfeit
        // undo rights over strokes that are still on the board.
        ownerId: ctx.participant.clientId,
        color: coerceStrokeColor(payload?.color),
        size: Number.isFinite(Number(payload?.size)) ? Number(payload?.size) : 4,
        mode: payload?.mode === "erase" ? "erase" : "draw",
        points: [],
      };
      ctx.room.strokes.push(stroke);
      if (ctx.room.strokes.length > MAX_STROKES) {
        ctx.room.strokes.splice(0, ctx.room.strokes.length - MAX_STROKES);
      }
    }

    // Ingest is the sanitizer: only finite [x, y] pairs are stored, truncated
    // at MAX_STROKE_POINTS. The sanitized batch below is what peers receive —
    // re-broadcasting the raw payload (up to 5MB, unvalidated) would ship
    // megabyte frames and make peer boards diverge from this trimmed stroke.
    // It is the per-segment DELTA, not the whole stored array: receivers
    // append each echo to the stroke, so the full array would duplicate
    // every earlier point on every flush.
    const batch: number[][] = [];
    if (Array.isArray(payload?.points)) {
      for (const p of payload.points as unknown[]) {
        if (stroke.points.length >= MAX_STROKE_POINTS) break;
        if (Array.isArray(p) && p.length >= 2) {
          const x = Number(p[0]);
          const y = Number(p[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            stroke.points.push([x, y]);
            batch.push([x, y]);
          }
        }
      }
    }

    // EXCEPT sender — the coerced shape storage keeps (relay-tagged ownerId,
    // whitelisted color, validated batch), never the raw payload.
    const drawn = {
      strokeId: stroke.strokeId,
      ownerId: stroke.ownerId,
      color: stroke.color,
      size: stroke.size,
      mode: stroke.mode,
      points: batch,
    };
    socket.to(ctx.code).emit("draw:segment", drawn);
    recordReplay(ctx.room, "draw:segment", drawn); // Q3 replay ring (sanitized batch)
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  registerAcked(socket, "draw:undo", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const strokeId = typeof payload?.strokeId === "string" ? payload.strokeId : "";
    const idx = strokeId ? ctx.room.strokes.findIndex((s) => s.strokeId === strokeId) : -1;
    let removed = false;
    if (idx >= 0 && ctx.room.strokes[idx].ownerId === ctx.participant.clientId) {
      ctx.room.strokes.splice(idx, 1);
      removed = true;
      socket.to(ctx.code).emit("draw:undo", { strokeId }); // EXCEPT sender
      recordReplay(ctx.room, "draw:undo", { strokeId }); // Q3 replay ring
      touchRoom(ctx.code);
    }
    ack({ ok: true, removed });
  });

  registerAcked(socket, "draw:clear", (_payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    ctx.room.strokes = [];
    socket.to(ctx.code).emit("draw:cleared", {}); // EXCEPT sender
    recordReplay(ctx.room, "draw:cleared", {}); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  // -- chat ------------------------------------------------------------------
  registerAcked(socket, "chat:send", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const content = typeof payload?.content === "string" ? payload.content : "";
    if (typeof payload?.content !== "string") {
      return ack({ ok: false, error: "Message content required" });
    }
    if (content.length > MAX_CHAT_CHARS) {
      return ack({ ok: false, error: `Message too long (max ${MAX_CHAT_CHARS} chars)` });
    }
    const msg: ChatMsg = {
      id: typeof payload?.id === "string" && payload.id ? payload.id : makeId(),
      content,
      from: ctx.participant.name,
      fromId: ctx.participant.clientId,
      device: ctx.participant.device,
      at: nowIso(),
    };
    ctx.room.chat.push(msg);
    if (ctx.room.chat.length > MAX_CHAT) {
      ctx.room.chat.splice(0, ctx.room.chat.length - MAX_CHAT);
    }
    io.to(ctx.code).emit("chat:new", msg); // ALL sockets, including sender
    recordReplay(ctx.room, "chat:new", msg); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true, item: msg });
  });

  // -- polls -----------------------------------------------------------------
  registerAcked(socket, "poll:create", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });

    const question = typeof payload?.question === "string" ? payload.question.trim() : "";
    if (!question) return ack({ ok: false, error: "Poll question required" });
    if (question.length > MAX_POLL_QUESTION_CHARS) {
      return ack({ ok: false, error: `Poll question too long (max ${MAX_POLL_QUESTION_CHARS} chars)` });
    }

    const rawOptions = Array.isArray(payload?.options) ? payload.options : [];
    const options: string[] = [];
    for (const o of rawOptions) {
      if (typeof o === "string" && o.trim()) options.push(o.trim());
    }
    if (options.length < 1 || options.length > MAX_POLL_OPTIONS) {
      return ack({ ok: false, error: `Poll needs 1-${MAX_POLL_OPTIONS} options` });
    }
    if (options.some((o) => o.length > MAX_POLL_OPTION_CHARS)) {
      return ack({ ok: false, error: `Poll option text too long (max ${MAX_POLL_OPTION_CHARS} chars)` });
    }

    const poll: Poll = {
      id: typeof payload?.pollId === "string" && payload.pollId ? payload.pollId : makeId(),
      question,
      options: options.map((text) => ({ text, votes: 0 })),
      voters: {},
      createdAt: nowIso(),
    };
    ctx.room.polls.set(poll.id, poll);
    // Bound room state: keep the newest MAX_POLLS (Map preserves insertion
    // order, so the first key is the oldest poll).
    if (ctx.room.polls.size > MAX_POLLS) {
      const oldest = ctx.room.polls.keys().next().value;
      if (oldest !== undefined) ctx.room.polls.delete(oldest);
    }

    const update = { poll: sanitizedPoll(poll) };
    io.to(ctx.code).emit("poll:update", update); // ALL, incl. sender
    recordReplay(ctx.room, "poll:update", update); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  registerAcked(socket, "poll:vote", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const pollId = typeof payload?.pollId === "string" ? payload.pollId : "";
    const poll = pollId ? ctx.room.polls.get(pollId) : undefined;
    if (!poll) return ack({ ok: false, error: "Unknown poll" });
    const optionIndex = Number(payload?.optionIndex);
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) {
      return ack({ ok: false, error: "Invalid option index" });
    }

    // Voters are keyed by the STABLE per-tab clientId, not the volatile
    // socket.id — a reconnect (new socket.id) must not double-count a vote
    // that person already cast.
    const voterKey = ctx.participant.clientId;
    const prev = poll.voters[voterKey];
    if (prev === undefined) {
      poll.options[optionIndex].votes++;
      poll.voters[voterKey] = optionIndex;
    } else if (prev !== optionIndex) {
      poll.options[prev].votes = Math.max(0, poll.options[prev].votes - 1);
      poll.options[optionIndex].votes++;
      poll.voters[voterKey] = optionIndex;
    }

    const update = { poll: sanitizedPoll(poll) };
    io.to(ctx.code).emit("poll:update", update); // ALL, incl. sender
    recordReplay(ctx.room, "poll:update", update); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true });
  });

  // -- shared doc (Notepad) ---------------------------------------------------
  registerAcked(socket, "doc:update", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const content = payload?.content;
    if (typeof content !== "string") {
      return ack({ ok: false, error: "Document content required" });
    }
    if (content.length > MAX_DOC_CHARS) {
      return ack({ ok: false, error: `Note too long (max ${MAX_DOC_CHARS} chars)` });
    }

    const baseRev = Number(payload?.baseRev);
    if (!Number.isFinite(baseRev)) {
      return ack({ ok: false, error: "Invalid revision" });
    }

    // Lazy-init: first write adopts rev 0 as its base.
    const doc = ctx.room.doc ?? { content: "", rev: 0, updatedBy: "", updatedAt: nowIso() };
    if (doc.rev !== baseRev) {
      // Someone else saved first — hand the writer the current truth.
      return ack({ ok: false, conflict: true, doc: { ...doc } });
    }

    doc.content = content;
    doc.rev += 1;
    doc.updatedBy = ctx.participant.name;
    doc.updatedAt = nowIso();
    ctx.room.doc = doc;

    const changed = { doc: { ...doc } };
    io.to(ctx.code).emit("doc:changed", changed); // ALL, incl. sender (rev confirm)
    recordReplay(ctx.room, "doc:changed", changed); // Q3 replay ring
    touchRoom(ctx.code);
    ack({ ok: true, doc: { ...doc } });
  });

  // -- WebRTC signaling relay (screen sharing, video calls) -------------------
  // Forwards small signaling envelopes (offer/answer/ICE + simple flags)
  // between room members. The relay never inspects the media plan — it only
  // routes JSON. `to` targets one participant id (participant ids ARE socket
  // ids); omitting `to` broadcasts to everyone else in the room.
  registerAcked(socket, "rtc:signal", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    if (!payload || typeof payload !== "object" || !payload.data || typeof payload.data !== "object") {
      return ack({ ok: false, error: "Invalid signal payload" });
    }
    // SDP/ICE need KBs; the transport ceiling is 5MB. Cap the forwarded
    // signal honestly instead of letting one peer push huge frames around.
    let dataSize = 0;
    try {
      dataSize = JSON.stringify(payload.data).length;
    } catch {
      return ack({ ok: false, error: "Signal payload is not serializable" });
    }
    if (dataSize > MAX_RTC_SIGNAL_BYTES) {
      return ack({ ok: false, error: `Signal too large (max ${MAX_RTC_SIGNAL_BYTES / 1024} KB)` });
    }

    const envelope = { from: socket.id, data: payload.data };
    const to = typeof payload.to === "string" ? payload.to : "";

    if (to) {
      if (to === socket.id || !ctx.room.participants.has(to)) {
        return ack({ ok: false, error: "Unknown recipient" });
      }
      io.to(to).emit("rtc:signal", envelope);
    } else {
      socket.to(ctx.code).emit("rtc:signal", envelope); // everyone EXCEPT sender
    }
    ack({ ok: true });
  });

  // -- generic app events (hand raise, reactions, slides, captions, pings…) ---
  // Room-scoped custom channel for the newer tools. `persist: true` stores the
  // event in the room so late joiners receive it in their snapshot; persisted
  // events are echoed to EVERYONE (sender included) so all clients share one
  // apply-path — senders that applied optimistically dedupe via `from`.
  // Volatile events are forwarded only (direct to `to`, or to everyone else).
  registerAcked(socket, "app:emit", (payload, ack) => {
    const ctx = roomCtx(socket.id);
    if (!ctx) return ack({ ok: false, error: "Not in a room" });
    const type = typeof payload?.type === "string" ? payload.type.trim().slice(0, 64) : "";
    if (!type) return ack({ ok: false, error: "Event type required" });

    const data = payload?.payload ?? null;
    let jsonSize = 0;
    try {
      jsonSize = JSON.stringify(data ?? null).length;
    } catch {
      return ack({ ok: false, error: "Event payload is not serializable" });
    }
    if (jsonSize > MAX_APP_EVENT_BYTES) {
      return ack({ ok: false, error: "Event payload too large" });
    }

    const envelope: AppEventRow = {
      from: socket.id,
      name: ctx.participant.name,
      device: ctx.participant.device,
      type,
      payload: data,
      at: nowIso(),
    };

    // The Webhook Inspector's custom response rides the same persisted-event
    // channel: the latest valid 'webhook:config' IS the room's answer config.
    // Invalid configs are refused (ack error) rather than silently clearing
    // whatever is live — turning it off is a real enabled:false event.
    if (type === "webhook:config") {
      const cfg = sanitizeHookResponse(data);
      if (!cfg) {
        return ack({ ok: false, error: "Invalid custom response config (status must be one of the supported codes)" });
      }
      ctx.room.hookResponse = cfg;
    }

    if (payload?.persist === true) {
      persistAppEvent(ctx.room, envelope);
      io.to(ctx.code).emit("app:event", envelope); // ALL sockets, incl. sender
      recordReplay(ctx.room, "app:event", envelope); // Q3 replay ring (persisted types too)
      touchRoom(ctx.code);
    } else {
      const to = typeof payload?.to === "string" ? payload.to : "";
      if (to) {
        if (to === socket.id || !ctx.room.participants.has(to)) {
          return ack({ ok: false, error: "Unknown recipient" });
        }
        io.to(to).emit("app:event", envelope);
      } else {
        socket.to(ctx.code).emit("app:event", envelope); // everyone EXCEPT sender
        recordReplay(ctx.room, "app:event", envelope); // Q3 replay ring (volatile room-wide)
      }
    }
    ack({ ok: true });
  });

  // -- disconnect --------------------------------------------------------------
  socket.on("disconnect", () => {
    const goneCode = socketRooms.get(socket.id);
    if (goneCode) {
      const goneRoom = rooms.get(goneCode);
      if (goneRoom) parkedCleanup(goneRoom, socket.id); // Q3: a parked socket dropped
    }
    removeFromRoom(socket.id);
    forgetSocketRates(socket.id); // free this socket's rate buckets
    console.log(`[relay-service] ${socket.id} disconnected`);
  });
});

// ---------------------------------------------------------------------------
// Housekeeping sweep: delete empty rooms after 2 hours
// ---------------------------------------------------------------------------
const sweepTimer = setInterval(() => {
  const now = Date.now();
  // Q3 health: re-check the memory-pressure signal on every sweep.
  {
    const wasPressure = memoryPressure;
    memoryPressure = process.memoryUsage().rss > MEMORY_PRESSURE_BYTES;
    if (memoryPressure !== wasPressure) refreshHealth();
  }
  for (const [code, room] of rooms) {
    if (room.participants.size === 0 && room.emptySince !== null && now - room.emptySince > EMPTY_ROOM_TTL_MS) {
      rooms.delete(code);
      dirtyRooms.delete(code);
      // Q3: parked gate sockets are connections, not data — the room is gone
      // under them, so give them the same close choreography /close uses
      // (announce, let it flush, then drop) instead of leaving them parked
      // against a room that no longer exists.
      const hadSockets = Array.from(socketRooms.values()).some((c) => c === code);
      if (hadSockets) {
        for (const [sid, roomCode] of Array.from(socketRooms.entries())) {
          if (roomCode === code) socketRooms.delete(sid);
        }
        io.to(code).emit("room:closed", { code, reason: "expired" });
        setTimeout(() => io.in(code).disconnectSockets(true), 150);
      }
      store.forgetRoom(code).catch((err) =>
        console.error(`[relay-service] failed to forget room ${code}:`, err),
      );
      console.log(`[relay-service] swept empty room ${code}`);
    }
  }
  // Registry rows live 24h max — drop expired ones (memory + store). The
  // code moves to `expiredCodes` so joins keep answering 'expired' after the
  // row is gone, and its live room (if any) is ended honestly instead of
  // lingering as a ghost that still accepts traffic.
  for (const [code, meta] of sessions) {
    if (new Date(meta.expiresAt).getTime() < now) {
      sessions.delete(code);
      closedCodes.delete(code);
      expiredCodes.set(code, now);
      dirtyRooms.delete(code);
      store.forgetSession(code).catch((err) =>
        console.error(`[relay-service] failed to forget session ${code}:`, err),
      );
      const room = rooms.get(code);
      if (room) {
        io.to(code).emit("room:closed", { code, reason: "expired" });
        for (const [sid, roomCode] of Array.from(socketRooms.entries())) {
          if (roomCode === code) socketRooms.delete(sid);
        }
        rooms.delete(code);
        store.forgetRoom(code).catch((err) =>
          console.error(`[relay-service] failed to forget room ${code}:`, err),
        );
        // Same kick choreography as /close: let the room:closed emit flush,
        // then drop the sockets so the clients rejoin and hear the honest
        // 'expired' refusal from the join gate.
        setTimeout(() => io.in(code).disconnectSockets(true), 150);
        console.log(`[relay-service] ended room ${code}: session expired`);
      }
    }
  }
  for (const [code, sweptAt] of expiredCodes) {
    if (now - sweptAt > SESSION_TTL_MS) expiredCodes.delete(code);
  }
}, SWEEP_INTERVAL_MS);
(sweepTimer as unknown as { unref?: () => void }).unref?.();

/**
 * Abandoned-transfer GC (runs every 60s, ahead of the 2h empty-room sweep).
 *
 * A sender dying mid-upload otherwise leaves its FileItem parked in the room
 * forever, and a few aborted 50MB uploads lock the room's 80MB file quota for
 * the whole session. Incomplete files are dropped when either:
 *   - the last accepted chunk is older than FILE_IDLE_GC_MS (5 min), or
 *   - the owner is no longer a participant of the room (checked by the
 *     stable clientId, so a quick reconnect with a fresh socket id keeps
 *     the transfer alive).
 * Clients learn about the drop via the same 'file:removed' broadcast the
 * manual removal uses; freed entries release roomFileReserved/roomFileBytes
 * immediately (both are computed from room.files on demand). The same tick
 * also prunes idle per-socket rate buckets.
 */
const fileGcTimer = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    let dropped = 0;
    for (const [fileId, file] of Array.from(room.files)) {
      if (file.complete) continue;
      const lastActive = file.lastActivityAt ?? Date.parse(file.at);
      const idleMs = now - (Number.isFinite(lastActive) ? lastActive : now);
      const ownerPresent =
        typeof file.ownerId === "string" &&
        Array.from(room.participants.values()).some((p) => p.clientId === file.ownerId);
      if (idleMs > FILE_IDLE_GC_MS || !ownerPresent) {
        room.files.delete(fileId);
        io.to(code).emit("file:removed", { fileId }); // ALL sockets clean up the row
        dropped++;
      }
    }
    if (dropped > 0) {
      touchRoom(code); // reservations shrank — persist the freed state
      console.log(`[relay-service] gc: dropped ${dropped} abandoned transfer(s) in room ${code}`);
    }
    // Q3: prune waiting entries whose socket vanished without a disconnect
    // event — a missed socket close must not park a ghost prompt forever.
    for (const [waitId, entry] of Array.from(room.waiting)) {
      if (io.sockets.sockets.has(entry.socketId)) continue;
      room.waiting.delete(waitId);
      const host = sortedParticipants(room)[0];
      if (host) io.to(host.id).emit("wait:left", { waitId });
      console.log(`[relay-service] gc: pruned stale gate entry in room ${code}`);
    }
  }
  pruneSocketRates(); // keep the per-socket rate table bounded
}, FILE_GC_INTERVAL_MS);
(fileGcTimer as unknown as { unref?: () => void }).unref?.();

// ---------------------------------------------------------------------------
// Persistence flush loop + boot restore + graceful shutdown
// ---------------------------------------------------------------------------
const flushTimer = setInterval(() => void flushDirtyRooms(), PERSIST_FLUSH_MS);
(flushTimer as unknown as { unref?: () => void }).unref?.();

(async () => {
  try {
    const state = await store.load();
    for (const row of state.sessions) {
      if (!sessions.has(row.code)) sessions.set(row.code, row);
    }
    for (const row of state.closed) closedCodes.add(row.code);
    for (const snap of state.rooms) {
      if (!rooms.has(snap.code)) {
        // Participants are connections, not data — a restored room starts
        // empty (emptySince set) and devices simply rejoin by code.
        const restored = hydrateRoom(snap) as unknown as Room;
        // Q3 live-only fields are never persisted — a restored room starts
        // gate-closed with no parked sockets and an empty replay ring.
        restored.gate = { enabled: false };
        restored.waiting = new Map();
        restored.knownClients = new Set();
        restored.replay = [];
        restored.replaySeq = 0;
        // Seed the seq counter past every persisted event so replay keys stay
        // collision-free across a restart.
        let maxSeq = 0;
        for (const e of restored.appEvents) {
          if (typeof e.seq === "number" && e.seq > maxSeq) maxSeq = e.seq;
        }
        restored.eventSeq = maxSeq;
        rooms.set(snap.code, restored);
      }
    }
    if (state.sessions.length > 0 || state.rooms.length > 0 || state.closed.length > 0) {
      console.log(
        `[relay-service] restored from ${store.kind}: ${state.sessions.length} sessions, ` +
          `${state.rooms.length} rooms, ${state.closed.length} closed codes`,
      );
    }

    // GC on wake: the 10-minute sweep only runs while this process is alive.
    // Rows that expired while the process was asleep (deploy, crash, or a
    // hosted free-tier spin-down) must be swept NOW — a boot is also a wake,
    // and answering an expired code even briefly makes clients reconnect
    // forever instead of failing fast to the "Dial again" path.
    {
      const now = Date.now();
      const isExpired = (meta: { expiresAt: string }) =>
        new Date(meta.expiresAt).getTime() < now;
      let expiredSessions = 0;
      let staleRooms = 0;
      const forgets: Array<Promise<unknown>> = [];
      for (const [code, meta] of [...sessions.entries()]) {
        if (isExpired(meta)) {
          sessions.delete(code);
          closedCodes.delete(code);
          expiredCodes.set(code, now);
          dirtyRooms.delete(code);
          forgets.push(
            store
              .forgetSession(code)
              .catch((err: unknown) =>
                console.error(`[relay-service] failed to forget session ${code}:`, err),
              ),
          );
          expiredSessions++;
        }
      }
      for (const [code] of rooms) {
        // A room is only reachable while its session lives and is open.
        const meta = sessions.get(code);
        if (meta && !isExpired(meta) && !closedCodes.has(code)) continue;
        rooms.delete(code);
        dirtyRooms.delete(code);
        forgets.push(
          store
            .forgetRoom(code)
            .catch((err: unknown) =>
              console.error(`[relay-service] failed to forget room ${code}:`, err),
            ),
        );
        staleRooms++;
      }
      await Promise.allSettled(forgets);
      if (expiredSessions > 0 || staleRooms > 0) {
        console.log(
          `[relay-service] wake GC: dropped ${expiredSessions} expired session(s) and ${staleRooms} stale room(s)`,
        );
      }
    }
  } catch (err) {
    console.error("[relay-service] failed to restore persisted state:", err);
  }
})();

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[relay-service] ${signal} received — flushing durable state before exit`);
  try {
    await flushDirtyRooms();
    await store.flush?.();
  } catch (err) {
    console.error("[relay-service] shutdown flush failed:", err);
  }
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
httpServer.listen(PORT, () => {
  console.log(
    `[relay-service] listening on http://0.0.0.0:${PORT} (socket.io path "${SOCKET_IO_PATH}", ` +
      `control API: /healthz, /api/session, /close/:code, persistence: ${store.kind})`,
  );
});

httpServer.on("error", (err) => {
  console.error("[relay-service] server error:", err);
});

process.on("uncaughtException", (err) => {
  console.error("[relay-service] uncaught exception:", err);
});

process.on("unhandledRejection", (err) => {
  console.error("[relay-service] unhandled rejection:", err);
});
