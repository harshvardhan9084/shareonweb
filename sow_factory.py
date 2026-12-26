#!/usr/bin/env python3
"""
ShareOnWeb Tool Factory — generates real ShareOnWeb instant tools from a
curated local seed list, wires them into the repo the way CONTRIBUTING.md
requires, commits per tool, and pushes periodically to a dedicated branch.

Integration contract (verified against the real repo):
  1. component     src/components/instant/<id>-tool.tsx   ('use client', export function <Pascal>Tool)
  2. AppDef entry  src/lib/registry-fragments/mercury-m<N>.ts  (exports M<N>_APPS)
  3. component map src/components/instant/mercury-m<N>-map.ts  (exports M<N>_TOOL_MAP, spread into instant-tool-map)
  4. registry      src/lib/registry.ts   (import + ...M<N>_APPS spread into APPS)

Two accounts (or more), zero conflicts:
  INCEPTION_SHARD=1 -> branch mercury/m1, fragment M1_APPS, shard slot 1
  INCEPTION_SHARD=2 -> branch mercury/m2, fragment M2_APPS, shard slot 2
  SOW_SHARDS=total shard count (default 2; set 4 for four accounts)
Each shard touches ONLY its own files (one-time registry wiring excepted).
Merge order after the run: m1 PR first, then m2 PR (registry.ts conflict is two lines).

What v2 fixes (all four walls seen in the logs):
  A. "empty draft" burnouts — Mercury reasoning consumed the whole max_tokens
     budget and returned content=None with finish_reason=length. The draft call
     now climbs a max_tokens ladder (default 16000 -> 24000 -> 32000) on burnout
     instead of retrying blind, and every burned token is logged.
  B. 429 storms — a rolling 60-second output-token limiter (SOW_OUT_TPM, default
     100000 = documented Free tier) paces request starts, and 429s back off
     inside the call WITHOUT consuming the seed's 3-attempt budget.
  C. refine pass returning prose review — the final object now falls back to the
     parsed draft when the refine reply is not JSON, and REFINE_PROMPT demands
     JSON only.
  D. ledger undercount — failed attempts used to log 0 tokens (your "tokens
     burned: 0" while hundreds of thousands actually burned). Now every attempt
     carries its real in/out tokens into the ledger, budget tracking includes
     failures, and seeds with >= SOW_MAX_TRIES lifetime failures are skipped.

Env:
  INCEPTION_API_KEY / INCEPTION_BASE_URL / INCEPTION_MODEL   (the API)
  INCEPTION_SHARD   1 or 2                                   (default 1)
  GITHUB_PAT        token with Contents:Read/Write on the repo (push)
  SOW_REPO_DIR      local repo location (default ./sow-repo-m<shard>)
  SOW_PUSH_EVERY    commits between pushes (default 8)
  SOW_OUT_TPM       rolling per-minute output-token budget (default 100000,
                    Free tier; set 300000 for a PAYG key)
  SOW_LADDER        draft max_tokens ladder (default "16000,24000,32000")
  SOW_REASONING     reasoning_effort (default "instant"; empty string omits it)
  SOW_CALL_TIMEOUT  per-call timeout in seconds (default 300)
  SOW_MAX_TRIES     lifetime failed attempts before a seed is skipped (default 20)
  SOW_DEBUG         "=1" prints full API debug blocks per call

Usage:
  python sow_factory.py init                     # clone/wire/parse, no API cost
  python sow_factory.py run --budget 50000000 --concurrency 5
      # Free-tier key:  --concurrency 5   (docs cap: 100K output tok/min)
      # PAYG key:       --concurrency 12  (docs cap: 300K output tok/min)
  python sow_factory.py status
"""

import asyncio
import copy
import json
import os
import random
import re
import sqlite3
import subprocess
import sys
import time
from pathlib import Path

try:
    from openai import AsyncOpenAI
    from openai import APIStatusError, RateLimitError, APIConnectionError, APITimeoutError
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

    class RateLimitError(Exception):
        pass

    class APIConnectionError(Exception):
        pass

    class APITimeoutError(APIConnectionError):
        pass

    class APIStatusError(Exception):
        status_code = 0

API_KEY = os.environ.get("INCEPTION_API_KEY", "")
BASE_URL = os.environ.get("INCEPTION_BASE_URL", "https://api.inceptionlabs.ai/v1")
MODEL = os.environ.get("INCEPTION_MODEL", "mercury-3")
SHARD = int(os.environ.get("INCEPTION_SHARD", "1"))
SHARDS = int(os.environ.get("SOW_SHARDS", "2"))
PAT = os.environ.get("GITHUB_PAT", "")
REPO_URL = "github.com/harshvardhan9084/shareonweb.git"
REPO_DIR = Path(os.environ.get("SOW_REPO_DIR", Path.cwd() / f"sow-repo-m{SHARD}"))
PUSH_EVERY = int(os.environ.get("SOW_PUSH_EVERY", "8"))
TYPECHECK_EVERY = 10
BRANCH = f"mercury/m{SHARD}"
TAG = f"m{SHARD}"                      # m1 / m2
EXPORT = f"M{SHARD}"                   # M1_APPS / M1_TOOL_MAP
FRAGMENT = f"mercury-{TAG}.ts"
MAPFILE = f"mercury-{TAG}-map.ts"
REASONING = os.environ.get("SOW_REASONING", "instant")
LADDER = [int(x) for x in os.environ.get("SOW_LADDER", "16000,24000,32000").split(",") if x.strip()]
OUT_TPM = int(os.environ.get("SOW_OUT_TPM", "100000"))
CALL_TIMEOUT = int(os.environ.get("SOW_CALL_TIMEOUT", "300"))
MAX_LIFETIME_TRIES = int(os.environ.get("SOW_MAX_TRIES", "20"))
DEBUG = os.environ.get("SOW_DEBUG", "") == "1"
MAX_ATTEMPTS = 3                       # per run, per seed (429s do NOT count)
RETRY_DELAYS = [5, 15]
RL_BACKOFF = [10, 20, 40, 60, 90, 120]  # 429 backoff ladder (seconds)
TX_BACKOFF = [3, 8, 15, 30, 60]         # timeout / connection backoff ladder
HERE = Path(__file__).parent
LEDGER = HERE / f"ledger-sow-{TAG}.db"
STATE = HERE / f"state-sow-{TAG}.json"

VALID_CATEGORIES = {"pdf", "images", "video", "audio", "documents", "viewers", "data",
                    "developer", "design", "text", "converters", "calculators",
                    "security", "codes", "business", "everyday"}
# import whitelist given to the model
UI = ("button input label slider select textarea checkbox switch tabs card badge "
      "separator progress dialog tooltip radio-group table scroll-area accordion "
      "alert toggle").split()
LUCIDE_SAFE = ("Download Upload Check Copy Trash2 RefreshCw Settings Image FileText Type Link2 Lock "
               "Clock Star Zap Eye EyeOff Info AlertTriangle X Plus Minus ChevronDown ChevronRight "
               "ArrowLeft ArrowRight Play Pause Save Share2 Shuffle Repeat Layers Palette Scissors "
               "Crop Wand2 Hash Key Mail Calendar Search Filter Grid3x3 List File Folder HardDrive "
               "Cpu Globe Wifi Camera Mic Volume2 Music Film Pen Edit3 Eraser RotateCcw RotateCw "
               "ZoomIn ZoomOut Maximize Move Sliders Horizontal Slider Bar Chart3 Table Percent "
               "Calculator Ruler Scale Timer Hourglass Sun Moon Cloud CloudRain Wind Thermometer "
               "Droplets Leaf Flower2 TreePine Bug Shield ShieldCheck ShieldAlert Fingerprint "
               "QrCode Barcode Scan ScanLine FileSearch FileCheck FileX Files FilePlus "
               "FileDigit Binary Braces Brackets Code Code2 Terminal Square CodeXml Database "
               "HardDriveDownload FileArchive Book Open OpenBook Bookmark BookMarked Library "
               "Notebook NotebookPen StickyNote PenLine Signature Highlighter AlignLeft AlignCenter "
               "AlignRight ListOrdered ListChecks ListTodo IndentIncrease SpellCheck Languages "
               "CaseSensitive WholeWord RemoveFormatting Quotes Quote MessageSquare MessagesSquare "
               "Smile Frown Meh Angry PartyPopper Cake Gift Icon Heart ThumbsUp ThumbsDown Flag "
               "BookmarkCheck Target Compass Map MapPin Navigation Globe2 Earth Building2 Home "
               "Warehouse Store Factory Truck Bus Train Plane Ship Bike Car Taxi Footprints")


class GenError(RuntimeError):
    """Generation failed; carries the tokens actually burned by the attempt."""

    def __init__(self, msg, ti=0, to=0):
        super().__init__(msg)
        self.ti = ti
        self.to = to


# ---------------------------------------------------------------- ledger
def db():
    conn = sqlite3.connect(LEDGER)
    conn.execute("""CREATE TABLE IF NOT EXISTS requests(
               id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, job TEXT,
               seed_idx INTEGER, pass_name TEXT, in_tok INT, out_tok INT,
               status TEXT, path TEXT)""")
    conn.commit()
    return conn


def log(conn, seed_id, pass_name, ti, to, status):
    conn.execute("INSERT INTO requests(ts,job,seed_idx,pass_name,in_tok,out_tok,status,path)"
                 " VALUES(?,?,?,?,?,?,?,?)", (time.time(), f"sow-{TAG}", 0, pass_name,
                                              ti, to, status, seed_id))
    conn.commit()


def done_ids(conn):
    return {r[0] for r in conn.execute(
        "SELECT path FROM requests WHERE job=? AND status='ok'", (f"sow-{TAG}",))}


def burned(conn):
    # every token that left the account counts — successes AND failures
    r = conn.execute("SELECT SUM(in_tok+out_tok) FROM requests WHERE job=?",
                     (f"sow-{TAG}",)).fetchone()
    return r[0] or 0


def burned_ok(conn):
    r = conn.execute("SELECT SUM(in_tok+out_tok) FROM requests WHERE job=? AND status='ok'",
                     (f"sow-{TAG}",)).fetchone()
    return r[0] or 0


# ---------------------------------------------------------------- state
def load_state():
    if STATE.exists():
        return json.loads(STATE.read_text(encoding="utf-8"))
    return {"defs": [], "components": {}}   # defs: AppDef dicts; components: id -> tsx


def save_state(st):
    STATE.write_text(json.dumps(st, ensure_ascii=False), encoding="utf-8")


# ---------------------------------------------------------------- git helpers
def git(args, check=True):
    r = subprocess.run(["git"] + args, cwd=REPO_DIR, capture_output=True, text=True)
    if check and r.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr[:400]}")
    return r.stdout


async def git_async(args):
    return await asyncio.to_thread(
        lambda: subprocess.run(
            ["git"] + args,
            cwd=REPO_DIR,
            capture_output=True,
            text=True
        )
    )


def remote_url():
    return f"https://x-access-token:{PAT}@{REPO_URL}" if PAT else f"https://{REPO_URL}"


def bootstrap():
    """Clone or adopt the repo, create/checkout the shard branch, wire fragments."""
    if not (REPO_DIR / ".git").exists():
        print(f"cloning into {REPO_DIR} (be patient)...")
        r = subprocess.run(["git", "clone", "--depth", "1", remote_url(), str(REPO_DIR)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit(f"clone failed: {r.stderr[:300]}")
    if PAT:
        git(["remote", "set-url", "origin", remote_url()], check=False)
    git(["config", "user.name", f"Mercury Factory ({TAG})"], check=False)
    git(["config", "user.email", f"mercury-{TAG}@users.noreply.github.com"], check=False)
    branches = git(["branch", "--list", BRANCH], check=False)
    fr = subprocess.run(["git", "fetch", "origin", f"+{BRANCH}:refs/remotes/origin/{BRANCH}"],
                        cwd=REPO_DIR, capture_output=True, text=True)
    remote_has = fr.returncode == 0 and fr.stderr.find("->") != -1
    if BRANCH in branches.split():
        git(["checkout", BRANCH])
        if remote_has:
            rb = subprocess.run(["git", "rebase", f"origin/{BRANCH}"], cwd=REPO_DIR,
                                capture_output=True, text=True)
            if rb.returncode != 0:
                subprocess.run(["git", "rebase", "--abort"], cwd=REPO_DIR, capture_output=True)
                print("[bootstrap] rebase against origin branch conflicted — resolve manually")
            else:
                print("[bootstrap] rebased local branch onto origin (kept prior work)")
    elif remote_has:
        git(["checkout", "-B", BRANCH, f"origin/{BRANCH}"])
        print(f"[bootstrap] adopted existing origin/{BRANCH} — prior tools kept")
    else:
        git(["checkout", "-B", BRANCH, "origin/main"])
    wire_registry()


def wire_registry():
    """Idempotent one-time wiring: fragment file, map file, registry.ts, tool map."""
    frag = REPO_DIR / "src/lib/registry-fragments" / FRAGMENT
    if not frag.exists():
        frag.write_text(
            f"import type {{ AppDef }} from '@/lib/registry'\n\n"
            f"// Mercury batch {TAG} — generated on-device instant tools. Each entry\n"
            f"// follows the Q2+ fragment shape; the component map lives in\n"
            f"// src/components/instant/{MAPFILE}.\n\n"
            f"export const {EXPORT}_APPS: AppDef[] = []\n", encoding="utf-8")
    cmap = REPO_DIR / "src/components/instant" / MAPFILE
    if not cmap.exists():
        cmap.write_text(
            f"import type React from 'react'\n\n"
            f"// Mercury batch {TAG} component map — spread into instant-tool-map.ts.\n\n"
            f"export const {EXPORT}_TOOL_MAP: Record<string, React.ComponentType> = {{}}\n",
            encoding="utf-8")
    reg = REPO_DIR / "src/lib/registry.ts"
    reg_text = reg.read_text(encoding="utf-8")
    changed = False
    imp = f"import {{ {EXPORT}_APPS }} from '@/lib/registry-fragments/{FRAGMENT.replace('.ts', '')}'"
    if imp not in reg_text:
        lines = reg_text.split("\n")
        last = max(i for i, l in enumerate(lines) if "registry-fragments/" in l and l.startswith("import"))
        lines.insert(last + 1, imp)
        reg_text = "\n".join(lines)
        changed = True
    spread = f"  ...{EXPORT}_APPS,"
    if spread not in reg_text:
        anchor = "  ...VIDEO_APPS,"
        if anchor not in reg_text:
            sys.exit("registry.ts anchor ...VIDEO_APPS not found — repo layout changed?")
        reg_text = reg_text.replace(anchor, spread + "\n" + anchor, 1)
        changed = True
    reg.write_text(reg_text, encoding="utf-8")
    tmap = REPO_DIR / "src/components/instant/instant-tool-map.ts"
    ttext = tmap.read_text(encoding="utf-8")
    imp2 = f"import {{ {EXPORT}_TOOL_MAP }} from '@/components/instant/{MAPFILE.replace('.ts', '')}'"
    if imp2 not in ttext:
        lines = ttext.split("\n")
        last = max(i for i, l in enumerate(lines) if l.startswith("import {") and "@/components/instant/" in l)
        lines.insert(last + 1, imp2)
        ttext = "\n".join(lines)
        changed = True
    spread2 = f"  ...{EXPORT}_TOOL_MAP,"
    if spread2 not in ttext:
        idx = ttext.rstrip().rfind("\n}")
        ttext = ttext[:idx] + f"\n  ...{EXPORT}_TOOL_MAP,\n}}\n"
        changed = True
    tmap.write_text(ttext, encoding="utf-8")
    if changed:
        git(["add", str(reg.relative_to(REPO_DIR)), f"src/components/instant/instant-tool-map.ts",
             f"src/lib/registry-fragments/{FRAGMENT}", f"src/components/instant/{MAPFILE}"])
        git(["commit", "-m", f"chore(mercury-{TAG}): wire {EXPORT} fragment + component map"])
        print("wired registry.ts + instant-tool-map.ts (one-time commit)")


def parse_existing():
    """Existing tool ids + per-category names, and ICON_MAP keys, from the repo."""
    ids, names_by_cat = set(), {}
    frag_dir = REPO_DIR / "src/lib/registry-fragments"
    files = list(frag_dir.glob("*.ts")) + [REPO_DIR / "src/lib/registry.ts"]
    for f in files:
        text = f.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r"id: '([\w-]+)',\s*\n\s*name: '([^']+)',\s*\n\s*category: '(\w+)'", text):
            ids.add(m.group(1))
            names_by_cat.setdefault(m.group(3), []).append(m.group(2))
    for m in re.finditer(r"'([\w-]+)':\s*\w+Tool,", (tmap_path := REPO_DIR / "src/components/instant/instant-tool-map.ts").read_text(encoding="utf-8")):
        ids.add(m.group(1))
    icons = re.findall(r"^\s+'?([\w-]+)'?:\s*\w+,", (REPO_DIR / "src/components/platform/app-icon.tsx").read_text(encoding="utf-8"), re.M)
    return ids, names_by_cat, set(icons)


# ---------------------------------------------------------------- seeds
def load_seeds(existing_ids, done, conn):
    lines = (HERE / "sow_seeds.txt").read_text(encoding="utf-8").strip().split("\n")
    seeds, seen = [], set()
    for line in lines:
        if not line.strip() or line.startswith("#"):
            continue
        tid, name, cat, spec = (line.split("|", 3) + ["", "", "", ""])[:4]
        tid = tid.strip()
        if tid in seen or tid in existing_ids or tid in done or cat.strip() not in VALID_CATEGORIES:
            continue
        seen.add(tid)
        seeds.append({"id": tid, "name": name.strip(), "category": cat.strip(), "spec": spec.strip()})
    seeds.sort(key=lambda s: s["id"])
    # shard FIRST on the deterministic pool, THEN drop this shard's done ids —
    # filtering done first would shift parity indexes and cause cross-shard duplicates
    shard_seeds = [s for i, s in enumerate(seeds) if i % SHARDS == (SHARD - 1) % SHARDS]
    shard_seeds = [s for s in shard_seeds if s["id"] not in done]
    # seeds that have failed too many times across ALL runs are skipped for good
    tired = {p for (p,) in conn.execute(
        "SELECT path FROM requests WHERE job=? AND status!='ok' GROUP BY path "
        "HAVING COUNT(*) >= ?", (f"sow-{TAG}", MAX_LIFETIME_TRIES))}
    fresh = [s for s in shard_seeds if s["id"] not in tired]
    if len(fresh) != len(shard_seeds):
        gone = sorted({s["id"] for s in shard_seeds} - {s["id"] for s in fresh})
        print(f"permanently skipped ({MAX_LIFETIME_TRIES}+ lifetime failures): {gone}")
    return fresh, len(seeds)


# ---------------------------------------------------------------- prompts
def pascal(tid):
    return "".join(w.capitalize() for w in tid.split("-")) + "Tool"


RULES = (
    "You write production code for ShareOnWeb, a Next.js 16 App Router project: "
    "TypeScript strict (no any), Tailwind CSS 4 tokens only (bg-background, text-muted-foreground, "
    "border-border, ...), shadcn/ui components, Lucide icons. Copy voice: every visitor-facing "
    "string is written as 'I' (the site owner) talking to one reader; claims must mirror actual "
    "behavior; these tools are 100 percent on-device, so say so honestly and never mention servers. "
    "Responsive at 390px and 1280px; touch targets >= 44px (min-h-11); semantic HTML; label every "
    "input; keyboard reachable. Client components start with 'use client'. Import ONLY from this "
    "whitelist: react; lucide-react (safe icon names will be given); sonner (toast); "
    "@/components/ui/{UI_LIST}; @/components/instant/instant-kit (DropZone, PrivacyStrip, PasteButton, "
    "copyWithFeedback, formatBytes, localYMD, todayYMD, useFilePick, downloadBlob, safeFilename, "
    "DownloadAllButton, useRunShortcut); @/components/instant/proof-pair (ProofPair); "
    "@/components/instant/two-step-clear (TwoStepClear); @/hooks/use-tool-settings (useToolSettings); "
    "@/lib/utils (cn); jszip; pdf-lib. That whitelist is the COMPLETE dependency list of the project: "
    "there is no zod, no lodash, no date-fns, no marked, no papaparse, no yaml library, and no other "
    "npm package. If the tool's job is to GENERATE code for some library (a Zod schema, a regex, a "
    "cron expression, SQL), output that code as display text for the user to copy — never import the "
    "library itself. Everything else must be built with plain browser APIs "
    "(Canvas, Blob, FileReader, TextEncoder, crypto, Intl). Output STRICT JSON only — "
    "no markdown fences, no commentary: {\"def\": {AppDef}, \"component\": \"<full .tsx file>\"}."
).replace("{UI_LIST}", ",".join(UI))

EXEMPLAR_DEF = """{
  "id": "duotone", "name": "Duotone", "category": "images", "status": "live", "kind": "instant",
  "tagline": "Map a photo onto two colors, a shadow tone and a highlight tone, with a strength dial.",
  "description": "Duotone rewrites every pixel from its luminance... (3-6 sentences, first person, says it runs in this tab)",
  "icon": "palette", "intents": ["duotone effect", "two color photo effect", "..."],
  "features": ["Two color pickers...", "Strength slider...", "..."],
  "howItWorks": ["Drop one image...", "Pick two colors...", "Download..."],
  "deviceNote": "Runs entirely on this device with the Canvas API..."
}"""

EXEMPLAR_COMPONENT = """'use client'

// <Tool Name> — one-paragraph honest explanation of what the tool does and
// why it stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { upper: false }

export function ExampleTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  // useToolSettings returns a TUPLE: [settings, set, controls]
  const [settings, set] = useToolSettings('example', DEFAULTS)

  const run = useCallback(() => {
    const out = settings.upper ? value.toUpperCase() : value
    setResult(out)
    if (!out) toast.error('Type something first.')
  }, [value, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="src">Input</Label>
        <Input id="src" value={value} onChange={(e) => setValue(e.target.value)} className="min-h-11" />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Convert</Button>
      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
        </div>
      )}
    </div>
  )
}"""


def build_prompt(seed, cat_names, icon_keys):
    exists = "; ".join(cat_names[:55])
    return (
        f"Build ONE new ShareOnWeb instant tool.\n\n"
        f"TOOL SPEC — id: \"{seed['id']}\", name: \"{seed['name']}\", category: \"{seed['category']}\".\n"
        f"WHAT IT MUST DO: {seed['spec']}\n"
        f"Implement it fully client-side with plain browser APIs (plus whitelist libs if the job "
        f"truly needs them). Pick a sensible concrete behavior set: sensible defaults, live result, "
        f"copy or download output, error toasts for empty/invalid input.\n\n"
        f"REQUIRED OUTPUT SHAPE:\n"
        f"\"def\" — AppDef with id EXACTLY \"{seed['id']}\", name \"{seed['name']}\", category "
        f"\"{seed['category']}\", status \"live\", kind \"instant\", tagline (one intention, <=110 chars), "
        f"description (3-6 sentences, first person, honest, states it runs on this device), icon (ONE of "
        f"the icon keys below), intents (7-12 real search phrases), features (5-8 short strings), "
        f"howItWorks (exactly 3 steps), deviceNote (1-2 honest sentences).\n"
        f"\"component\" — the FULL .tsx file. First line 'use client'. Header comment naming the tool. "
        f"Named export: {pascal(seed['id'])}. 100-220 lines maximum. Keep implementation concise and efficient. Real working logic, no TODOs, no placeholders, "
        f"no imports outside the whitelist, no 'any'. SETTINGS CONTRACT: define a module-scope constant "
        f"DEFAULTS and destructure the tuple — const [settings, set] = useToolSettings('{seed['id']}', DEFAULTS); "
        f"the hook builds its own storage key, so pass ONLY the bare tool id. set() always takes an object "
        f"patch like set({{ field: v }}), never a bare primitive value, and never use generic type args on "
        f"useToolSettings. shadcn Select takes value and onValueChange on <Select> itself (never onChange, "
        f"never an id prop — put id on SelectTrigger). TwoStepClear imports from "
        f"'@/components/instant/two-step-clear', NOT from instant-kit.\n\n"
        f"ICON KEYS (pick one): {', '.join(sorted(icon_keys))}\n\n"
        f"TOOLS ALREADY IN THIS CATEGORY — yours must not duplicate their concept: {exists}\n\n"
        f"AppDef shape example (fields and tone — content is a DIFFERENT tool):\n{EXEMPLAR_DEF}\n\n"
        f"Component style example (imports and structure — write YOUR tool, not this one):\n{EXEMPLAR_COMPONENT}"
    )


REFINE_PROMPT = (
    "Review the draft above as a strict senior engineer against this checklist:\n"
    "1. def.id unchanged; icon key is from the icon list; intents are real search phrases; copy is "
    "first-person and makes ONLY claims the component actually implements.\n"
    "2. component: imports strictly from the whitelist (no zod, no other npm package); no 'any'; no "
    "TODO/placeholder; every input labelled; buttons min-h-11; classes use Tailwind tokens; handles "
    "empty/invalid input with toast.error; output copyable or downloadable as appropriate; works at 390px.\n"
    "3. Logic actually correct and complete for the tool spec — check edge cases (empty input, "
    "huge input, weird characters) and fix them.\n"
    "4. TypeScript strict compile-correctness: balanced quotes, backticks and braces; no raw ${...} in "
    "JSX text (write {'${...}'}); no invented methods on state objects; every import from the whitelist; "
    "the useToolSettings tuple is destructured exactly like the exemplar.\n"
    "Return ONLY the corrected complete JSON object {\"def\":..., \"component\":...} — no prose, no "
    "review notes, no markdown fences. If you find issues, fix them inside the JSON itself instead "
    "of describing them."
)


# ---------------------------------------------------------------- validation
IMPORT_RE = re.compile(r"from\s+['\"]([^'\"]+)['\"]")
ALLOWED_PREFIXES = ("react", "lucide-react", "sonner", "@/components/ui/", "@/components/instant/",
                    "@/hooks/", "@/lib/utils", "jszip", "pdf-lib")


def parse_json(txt):
    b = txt[txt.find("{"):txt.rfind("}") + 1]
    if len(b) < 2:
        raise ValueError("no JSON object found in response")
    # strict=False tolerates raw newlines/tabs inside strings (a real Mercury quirk)
    return json.loads(b, strict=False)


def validate(seed, obj, icon_keys):
    errs = []
    d, comp = obj.get("def"), obj.get("component")
    if not isinstance(d, dict) or not isinstance(comp, str):
        return ["missing def or component"], None, None
    if d.get("id") != seed["id"]:
        errs.append(f"def.id is {d.get('id')!r}, must be {seed['id']!r}")
    if d.get("category") != seed["category"]:
        errs.append(f"def.category is {d.get('category')!r}, must be {seed['category']!r}")
    if d.get("status") != "live" or d.get("kind") != "instant":
        errs.append("def.status must be 'live' and kind 'instant'")
    for f in ("tagline", "description", "icon"):
        if not d.get(f):
            errs.append(f"def.{f} missing")
    iv = d.get("intents")
    if not isinstance(iv, list) or len(iv) < 3:
        errs.append("def.intents must be a list of >= 3 search phrases")
    fv = d.get("features")
    if not isinstance(fv, list) or len(fv) < 3:
        errs.append("def.features must be a list of >= 3 strings")
    hw = d.get("howItWorks")
    if not isinstance(hw, list) or len(hw) != 3:
        errs.append("def.howItWorks must be exactly 3 steps")
    if d.get("icon") not in icon_keys:
        d["icon"] = "zap"
    if not comp.lstrip().startswith("'use client'"):
        errs.append("component missing 'use client' first line")
    if f"export function {pascal(seed['id'])}" not in comp:
        errs.append(f"component must export function {pascal(seed['id'])}")
    for m in IMPORT_RE.finditer(comp):
        p = m.group(1)
        if not any(p == a or p.startswith(a) for a in ALLOWED_PREFIXES):
            errs.append(f"import outside whitelist: {p}")
    if re.search(r"\bTODO\b", comp):
        errs.append("TODO found in component")
    if re.search(r"\b(?:implement\s+later|coming\s+soon|not\s+implemented)\b", comp, re.I):
        errs.append("Incomplete implementation found")
    if errs:
        return errs, d, comp
    return [], d, comp


# ---------------------------------------------------------------- ts emission
def ts_str(s):
    return "'" + str(s).replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ") + "'"


def def_to_ts(d):
    lines = ["  {"]
    order = [("id", None), ("name", None), ("category", None), ("status", None), ("kind", None),
             ("tagline", None), ("description", None), ("icon", None), ("intents", "arr"),
             ("features", "arr"), ("howItWorks", "arr"), ("deviceNote", None)]
    for key, kind in order:
        if key not in d or d[key] in (None, ""):
            continue
        if kind == "arr":
            lines.append(f"    {key}: [")
            for item in d[key]:
                lines.append(f"      {ts_str(item)},")
            lines.append("    ],")
        else:
            lines.append(f"    {key}: {ts_str(d[key])},")
    lines.append("  },")
    return "\n".join(lines)


def write_tool_files(st, seed, d, comp):
    comp_file = REPO_DIR / "src/components/instant" / f"{seed['id']}-tool.tsx"
    comp_file.write_text(comp, encoding="utf-8")
    st["defs"] = [x for x in st["defs"] if x.get("id") != seed["id"]] + [d]
    st["defs"].sort(key=lambda x: x["id"])
    st["components"][seed["id"]] = pascal(seed["id"])
    st["components"] = dict(sorted(st["components"].items()))
    # self-heal: only emit entries whose component file actually exists
    comp_dir = REPO_DIR / "src/components/instant"
    live = {tid: name for tid, name in st["components"].items()
            if (comp_dir / f"{tid}-tool.tsx").exists()}
    dead = sorted(set(st["components"]) - set(live))
    if dead:
        print(f"[heal] dropping {len(dead)} orphan entries (no component file): {dead[:8]}", flush=True)
        st["defs"] = [x for x in st["defs"] if x.get("id") in live]
        st["components"] = live
    frag = REPO_DIR / "src/lib/registry-fragments" / FRAGMENT
    frag.write_text(
        f"import type {{ AppDef }} from '@/lib/registry'\n\n"
        f"// Mercury batch {TAG} — generated on-device instant tools.\n\n"
        f"export const {EXPORT}_APPS: AppDef[] = [\n"
        + "\n".join(def_to_ts(x) for x in st["defs"]) + "\n]\n", encoding="utf-8")
    # CRITICAL (v3): the map MUST import every component it names. The v2 map
    # shipped bare identifiers with no import lines — every page rendered null.
    imp_lines = [f"import {{ {name} }} from '@/components/instant/{tid}-tool'"
                 for tid, name in live.items()]
    cmap = REPO_DIR / "src/components/instant" / MAPFILE
    cmap.write_text(
        "import type React from 'react'\n\n"
        f"// Mercury batch {TAG} component map — spread into instant-tool-map.ts.\n\n"
        + "\n".join(imp_lines)
        + f"\n\nexport const {EXPORT}_TOOL_MAP: Record<string, React.ComponentType> = {{\n"
        + "\n".join(f"  '{tid}': {name}," for tid, name in live.items())
        + "\n}\n", encoding="utf-8")
    return comp_file


def git_add_commit(seed_id, name, comp_file_rel):
    git(["add", f"src/lib/registry-fragments/{FRAGMENT}",
         f"src/components/instant/{MAPFILE}", comp_file_rel])
    git(["commit", "-m", f"mercury({TAG}): {seed_id} — {name}"])


def push_now_sync():
    """Best-effort push from a non-async context (Ctrl+C handler)."""
    if not PAT or not (REPO_DIR / ".git").exists():
        return
        subprocess.run(["git", "remote", "set-url", "origin", f"https://{PAT}@github.com/harshvardhan9084/shareonweb.git"], cwd=REPO_DIR)
    r = subprocess.run(["git", "push", "-u", "origin", BRANCH], cwd=REPO_DIR,
                       capture_output=True, text=True)
    print(f"[final push] {'ok' if r.returncode == 0 else (r.stderr or r.stdout)[:200]}", flush=True)


async def maybe_push_async(conn, force=False):
    if not PAT:
        return

    r = await git_async(["rev-list", "--count", f"origin/{BRANCH}..HEAD"])
    if r.returncode != 0:
        # upstream branch doesn't exist yet — every local commit is unpushed
        n = PUSH_EVERY
    else:
        try:
            n = int(r.stdout.strip() or "0")
        except ValueError:
            n = 0

    if not force and n < PUSH_EVERY:
        return

    r = await git_async(["push", "-u", "origin", BRANCH])
    if r.returncode != 0:
        err = ((r.stderr or "") + (r.stdout or "")).lower()
        if "fetch first" in err or "rejected" in err or "behind" in err:
            # v3: fetch WITH refspec — a bare `fetch origin BRANCH` only writes
            # FETCH_HEAD and never creates origin/BRANCH, so the rebase target
            # did not exist and every retry failed.
            print("[push rejected — fetch (refspec) + rebase, retrying]", flush=True)
            await git_async(["fetch", "origin", f"+{BRANCH}:refs/remotes/origin/{BRANCH}"])
            rb = await git_async(["rebase", f"origin/{BRANCH}"])
            if rb.returncode != 0:
                print("[rebase conflict — aborting rebase; resolve manually]", flush=True)
                await git_async(["rebase", "--abort"])
            else:
                r = await git_async(["push", "-u", "origin", BRANCH])
        print(f"[push {'ok' if r.returncode == 0 else 'failed, will retry next cycle'}] "
              f"{((r.stderr or '') + (r.stdout or ''))[:200]}", flush=True)
        if r.returncode == 0:
            print(f"[pushed {n} commits to {BRANCH}]", flush=True)
    else:
        print(f"[pushed {n} commits to {BRANCH}]", flush=True)


SYNTAX_PROBE = (
    "const ts=require(process.argv[2]||'typescript');const fs=require('fs');"
    "const src=fs.readFileSync(process.argv[1],'utf8');"
    "const sf=ts.createSourceFile('x.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);"
    "const diags=sf.parseDiagnostics||[];"
    "if(diags.length){const d=diags[0];const p=sf.getLineAndCharacterOfPosition(d.start);"
    "console.log(JSON.stringify({line:p.line+1,msg:ts.flattenDiagnosticMessageText(d.messageText,' ')}));"
    "process.exit(1)}process.exit(0)"
)


def syntax_check(comp_path):
    """Parse-only gate: catches the unterminated-string / invalid-char /
    garbled-JSX class BEFORE it reaches git. Uses the repo's own typescript."""
    tsmod = REPO_DIR / "node_modules" / "typescript"
    if not tsmod.exists() or not REPO_DIR.exists():
        return True, "typescript unavailable — gate skipped"
    r = subprocess.run(["node", "-e", SYNTAX_PROBE, str(comp_path), "typescript"],
                       cwd=REPO_DIR, capture_output=True, text=True, timeout=60)
    if r.returncode == 0:
        return True, ""
    return False, (r.stdout or r.stderr).strip()[:200]


def typecheck():
    r = subprocess.run("npx tsc --noEmit", cwd=REPO_DIR, shell=True, capture_output=True, text=True,
                       timeout=900)
    return r.returncode == 0, (r.stdout or "") + (r.stderr or "")


# ---------------------------------------------------------------- pacing
class OutBucket:
    """Rolling-60-second output-token reservation bucket (per API key).

    reserve(max_tokens) parks an estimated reservation so bursts of in-flight
    calls cannot blow past the documented per-minute output cap; settle()
    replaces the reservation with the call's real completion_tokens, so steady
   -state throughput adapts to what calls actually cost.
    """

    def __init__(self, tpm):
        self.tpm = max(1000, int(tpm))
        self.events = []                     # [t, reserved]
        self.lock = asyncio.Lock()

    async def reserve(self, est):
        while True:
            async with self.lock:
                now = time.time()
                self.events = [e for e in self.events if now - e[0] < 60]
                if sum(n for _, n in self.events) + est <= self.tpm:
                    ev = [now, est]
                    self.events.append(ev)
                    return ev
                oldest = self.events[0][0] if self.events else now
            await asyncio.sleep(min(5.0, max(0.5, 60.0 - (now - oldest))))

    def settle(self, ev, actual):
        if ev is not None:
            ev[1] = max(0, int(actual))


# ---------------------------------------------------------------- API
def client():
    if not HAS_OPENAI:
        sys.exit("pip install openai first")
    if not API_KEY:
        sys.exit("export INCEPTION_API_KEY=... first")
    return AsyncOpenAI(api_key=API_KEY, base_url=BASE_URL)


async def gen_call(cl, sem, bucket, messages, max_tokens, tag, temperature=0.8):
    """One chat.completions call with 429/timeout backoff that never counts
    against the seed's attempt budget, paced by the output-token bucket."""
    rl_tries = tx_tries = 0
    while True:
        async with sem:
            ev = await bucket.reserve(max_tokens)
            try:
                kwargs = dict(model=MODEL, messages=messages, max_tokens=max_tokens,
                              temperature=temperature)
                if REASONING:
                    kwargs["reasoning_effort"] = REASONING
                resp = await asyncio.wait_for(cl.chat.completions.create(**kwargs),
                                              timeout=CALL_TIMEOUT)
            except RateLimitError as e:
                bucket.settle(ev, 0)
                rl_tries += 1
                if rl_tries > len(RL_BACKOFF):
                    raise GenError(f"429s persisted after {len(RL_BACKOFF)} backoffs: {str(e)[:120]}")
                d = RL_BACKOFF[rl_tries - 1] * (0.85 + 0.3 * random.random())
                print(f"[{tag}] 429 {str(e)[:80]} -> backoff {d:.0f}s ({rl_tries}/{len(RL_BACKOFF)})",
                      flush=True)
                await asyncio.sleep(d)
                continue
            except (asyncio.TimeoutError, APITimeoutError, APIConnectionError) as e:
                bucket.settle(ev, 0)
                tx_tries += 1
                if tx_tries > len(TX_BACKOFF):
                    raise GenError(f"connection issues persisted: {type(e).__name__}: {str(e)[:120]}")
                d = TX_BACKOFF[tx_tries - 1]
                print(f"[{tag}] {type(e).__name__} -> retry in {d}s ({tx_tries}/{len(TX_BACKOFF)})",
                      flush=True)
                await asyncio.sleep(d)
                continue
            except APIStatusError as e:
                bucket.settle(ev, 0)
                code = getattr(e, "status_code", 0) or 0
                if code >= 500 and tx_tries < 2:
                    tx_tries += 1
                    await asyncio.sleep(TX_BACKOFF[0])
                    continue
                raise GenError(f"API {code}: {str(e)[:150]}")
            except Exception as e:
                bucket.settle(ev, 0)
                raise GenError(f"{type(e).__name__}: {str(e)[:150]}")
        # success path (semaphore released)
        choice = resp.choices[0] if getattr(resp, "choices", None) else None
        msg = getattr(choice, "message", None)
        txt = (getattr(msg, "content", None) or "") if msg else ""
        fin = getattr(choice, "finish_reason", "empty") if choice else "empty"
        u = getattr(resp, "usage", None)
        ti = (getattr(u, "prompt_tokens", 0) or 0) if u else 0
        to = (getattr(u, "completion_tokens", 0) or 0) if u else 0
        det = getattr(u, "completion_tokens_details", None) if u else None
        bucket.settle(ev, to)
        print(f"[{tag}] in={ti} out={to} fin={fin} chars={len(txt)} max={max_tokens}", flush=True)
        if DEBUG:
            print(f"[API DEBUG {tag}]\n"
                  f"  id: {getattr(resp, 'id', '?')}\n"
                  f"  content: {repr(txt[:200])}\n"
                  f"  refusal: {getattr(msg, 'refusal', None)}\n"
                  f"  usage_details: {det}", flush=True)
        return txt, ti, to, fin


async def _two_pass(cl, sem, bucket, prompt, sid):
    """draft (with burnout ladder) -> refine; returns a PARSED object plus the
    real token totals for the whole attempt."""
    tin = tout = 0
    base = [{"role": "system", "content": RULES},
            {"role": "user", "content": prompt}]
    draft, used, fin = "", 0, "?"
    for i, mt in enumerate(LADDER):
        t, ti, to, fin = await gen_call(cl, sem, bucket, base, mt, f"{sid}:draft{i + 1}")
        tin += ti
        tout += to
        if t.strip():
            draft, used = t, mt
            break
        nxt = f" -> climbing to max_tokens={LADDER[i + 1]}" if i + 1 < len(LADDER) else " -> attempt failed"
        print(f"[{sid}] burnout: {to} output tokens consumed, zero content "
              f"(finish={fin}, max_tokens={mt}){nxt}", flush=True)
    if not draft.strip():
        raise GenError(f"reasoning burnout: all {len(LADDER)} draft sizes empty (last finish={fin})",
                       tin, tout)
    obj = None
    try:
        obj = parse_json(draft)
    except Exception as e:
        print(f"[{sid}] draft JSON unparseable ({e}) — refine may fix it", flush=True)
    msgs = base + [{"role": "assistant", "content": draft},
                   {"role": "user", "content": REFINE_PROMPT}]
    rtxt, ti, to, rfin = await gen_call(cl, sem, bucket, msgs, used + 4000, f"{sid}:refine")
    tin += ti
    tout += to
    if rtxt.strip():
        try:
            obj = parse_json(rtxt)
        except Exception:
            print(f"[{sid}] refine returned non-JSON (finish={rfin}) — keeping draft", flush=True)
    if obj is None:
        raise GenError("no parseable JSON in draft or refine", tin, tout)
    return obj, tin, tout


# ---------------------------------------------------------------- phases
def err_slug(msg):
    s = re.sub(r"[^A-Za-z0-9 _-]", "", msg)[:48].strip().replace(" ", "-")
    return s or "error"


async def run(budget, concurrency):
    bootstrap()
    existing_ids, names_by_cat, icon_keys = parse_existing()
    conn = db()
    seeds, total = load_seeds(existing_ids, done_ids(conn), conn)
    st = load_state()
    st_ckpt = copy.deepcopy(st)
    print(f"shard={TAG} branch={BRANCH} seeds available={len(seeds)} (total pool {total}) "
          f"spent={burned(conn):,} budget={budget:,}")
    print(f"pacing: {OUT_TPM:,} output tok/min window | draft ladder {LADDER} | "
          f"reasoning_effort={REASONING or 'omitted'} | concurrency={concurrency}")
    if not (REPO_DIR / "node_modules").exists():
        sys.exit("node_modules missing — the typecheck gate is MANDATORY in v3 "
                 "(the silent-disable shipped hundreds of broken tools). "
                 f"Run `npm install` inside {REPO_DIR} first.")
    cl = client()
    sem = asyncio.Semaphore(concurrency)
    bucket = OutBucket(OUT_TPM)
    pending = {s["id"]: dict(s, attempt=0) for s in seeds}
    inflight = {}
    spent = burned(conn)
    commits_since_push = 0
    commits_since_check = 0
    next_push_time = time.time() + 900

    async def finish_one(sid):
        nonlocal spent, commits_since_push, commits_since_check
        item = inflight.pop(sid)
        seed = item["seed"]
        try:
            obj, ti, to = item["task"].result()
            errs, d, comp = validate(seed, obj, icon_keys)
            if errs:
                raise GenError("; ".join(errs[:3]), ti, to)
            comp_file = write_tool_files(st, seed, d, comp)
            ok, why = syntax_check(comp_file)
            if not ok:
                raise GenError(f"syntax gate: {why}", ti, to)
            comp_rel = str(comp_file.relative_to(REPO_DIR))
            save_state(st)
            git_add_commit(seed["id"], seed["name"], comp_rel)
            log(conn, seed["id"], "run", ti, to, "ok")
            spent += ti + to
            commits_since_push += 1
            commits_since_check += 1
            print(f"[{seed['id']}] ok  spent={spent:,}/{budget:,}", flush=True)
        except GenError as e:
            spent += e.ti + e.to
            seed["attempt"] = seed.get("attempt", 0) + 1
            seed["error"] = str(e)[:300]
            log(conn, seed["id"], "run", e.ti, e.to, f"err:{err_slug(str(e))}")
            if seed["attempt"] < MAX_ATTEMPTS:
                delay = RETRY_DELAYS[min(seed["attempt"] - 1, len(RETRY_DELAYS) - 1)]
                print(f"[{sid}] retry {seed['attempt']}/{MAX_ATTEMPTS} in {delay}s "
                      f"(lost {e.ti + e.to:,} tok): {seed['error'][:140]}", flush=True)
                await asyncio.sleep(delay)
                pending[sid] = seed
            else:
                print(f"[{sid}] gave up (lost {e.ti + e.to:,} tok): {seed['error'][:140]}", flush=True)
        except Exception as e:
            seed["attempt"] = seed.get("attempt", 0) + 1
            seed["error"] = f"{type(e).__name__}: {str(e)[:280]}"
            log(conn, seed["id"], "run", 0, 0, f"err:{type(e).__name__}")
            if seed["attempt"] < MAX_ATTEMPTS:
                delay = RETRY_DELAYS[min(seed["attempt"] - 1, len(RETRY_DELAYS) - 1)]
                print(f"[{sid}] retry {seed['attempt']}/{MAX_ATTEMPTS} in {delay}s: {seed['error'][:140]}",
                      flush=True)
                await asyncio.sleep(delay)
                pending[sid] = seed
            else:
                print(f"[{sid}] gave up: {seed['error'][:140]}", flush=True)

    while (pending or inflight) and spent < budget:
        while pending and spent < budget and len(inflight) < concurrency:
            sid, item = pending.popitem()
            prompt = build_prompt(item, names_by_cat.get(item["category"], []),
                                  icon_keys)
            if item.get("error"):
                prompt += f"\n\nPREVIOUS ATTEMPT FAILED: {item['error']} — avoid that mistake."
            inflight[sid] = {"seed": item, "task": asyncio.create_task(_two_pass(cl, sem, bucket, prompt, sid))}
        if not inflight:
            break
        done_set, _ = await asyncio.wait({v["task"] for v in inflight.values()},
                                         return_when=asyncio.FIRST_COMPLETED)
        finished_ids = [sid for sid, v in inflight.items() if v["task"] in done_set]
        for sid in finished_ids:
            await finish_one(sid)
        if commits_since_push >= PUSH_EVERY or time.time() > next_push_time:
            await maybe_push_async(conn, force=True)
            commits_since_push = 0
            next_push_time = time.time() + 900
        if commits_since_check >= TYPECHECK_EVERY and (REPO_DIR / "node_modules").exists():
            ok, out = await asyncio.to_thread(typecheck)
            if ok:
                commits_since_check = 0
                st_ckpt = copy.deepcopy(st)
                print("[typecheck clean]", flush=True)
            else:
                bad = {sid for sid in st["components"] if f"{sid}-tool.tsx" in out}
                k = min(commits_since_check, 40)
                await git_async(["reset", "--hard", f"HEAD~{k}"])
                for sid in bad:
                    conn.execute("UPDATE requests SET status='err:typecheck' WHERE job=? "
                                 "AND path=? AND status='ok'", (f"sow-{TAG}", sid))
                conn.commit()
                print(f"[typecheck FAILED — reverted last {k} commits; will retry: {sorted(bad)[:6]}]",
                      flush=True)
                st = copy.deepcopy(st_ckpt)
                save_state(st)
                for sid in bad:
                    for s in seeds:
                        if s["id"] == sid and sid not in pending and sid not in inflight:
                            pending[sid] = dict(s, attempt=1, error="typecheck: fix reported errors")
                commits_since_check = 0
    for v in inflight.values():
        v["task"].cancel()
    if inflight:
        await asyncio.gather(*[v["task"] for v in inflight.values()], return_exceptions=True)
    if pending and spent >= budget:
        print("[budget reached] stopping early — rerun the same command to resume.", flush=True)
    await maybe_push_async(conn, force=True)
    print(f"FINISHED shard={TAG} spent={burned(conn):,} "
          f"(produced {burned_ok(conn):,} / lost to failures {burned(conn) - burned_ok(conn):,})")



# ---------------------------------------------------------------- repair (v3)
REPAIR_SYSTEM = (
    "You repair production React components for ShareOnWeb (Next.js 16, TypeScript strict, "
    "Tailwind 4 tokens, shadcn/ui). You are given one tool component and the exact TypeScript "
    "errors it produces. Fix ONLY what the errors name plus directly-related lines; keep the "
    "tool's behavior, copy voice and structure. Imports must stay inside the whitelist. "
    "Return STRICT JSON only: {\"def\": <the unchanged AppDef>, \"component\": \"<the corrected full .tsx file>\"}."
)


async def repair():
    """v3: re-generate every tool that fails typecheck, feeding the real
    compiler errors back so the model fixes its own mistakes."""
    bootstrap()
    existing_ids, names_by_cat, icon_keys = parse_existing()
    conn = db()
    st = load_state()
    ok, out = await asyncio.to_thread(typecheck)
    if ok:
        print("typecheck already clean — nothing to repair")
        return
    errs = {}
    for line in out.split("\n"):
        m = re.match(
            r"src/components/instant/([\w-]+)-tool\.tsx\((\d+),(\d+)\): error (TS\d+): (.*)",
            line.strip())
        if m:
            errs.setdefault(m.group(1), []).append(
                f"(line {m.group(2)}, col {m.group(3)}) {m.group(4)}: {m.group(5)}")
    todo = {tid: msgs for tid, msgs in errs.items() if tid in st["components"]}
    other = sorted(set(errs) - set(st["components"]))
    if other:
        print(f"skipping non-factory files: {other[:6]}", flush=True)
    total = sum(len(v) for v in todo.values())
    print(f"repair queue: {len(todo)} tools / {total} errors", flush=True)
    if not todo:
        return
    cl = client()
    sem = asyncio.Semaphore(3)
    bucket = OutBucket(OUT_TPM)
    fixed = burned_r = 0
    for tid, msgs in todo.items():
        comp_file = REPO_DIR / "src/components/instant" / f"{tid}-tool.tsx"
        comp = comp_file.read_text(encoding="utf-8")
        d = next((x for x in st["defs"] if x.get("id") == tid), None)
        if d is None:
            print(f"[{tid}] no AppDef in state — skipping", flush=True)
            continue
        prompt = (
            f"Fix this ShareOnWeb tool so it compiles under TypeScript strict.\n\n"
            f"TOOL id: {tid}\n\nCURRENT FILE:\n```tsx\n{comp}\n```\n\n"
            f"TypeScript errors to fix:\n" + "\n".join(msgs[:20]) + "\n\n"
            "Return the corrected complete file in the JSON envelope described by the system prompt."
        )
        base = [{"role": "system", "content": REPAIR_SYSTEM},
                {"role": "user", "content": prompt}]
        try:
            txt, ti, to, fin = await gen_call(cl, sem, bucket, base, LADDER[-1], f"repair:{tid}")
            burned_r += ti + to
            obj = parse_json(txt)
        except GenError as e:
            burned_r += e.ti + e.to
            log(conn, tid, "repair", e.ti, e.to, f"err:{err_slug(str(e))}")
            print(f"[{tid}] repair call failed: {e}", flush=True)
            continue
        except Exception as e:
            log(conn, tid, "repair", 0, 0, f"err:{type(e).__name__}")
            print(f"[{tid}] repair output unusable: {type(e).__name__}", flush=True)
            continue
        cerrs, d2, comp2 = validate({"id": tid, "name": d.get("name", tid),
                                     "category": d.get("category", "text"), "spec": ""},
                                    obj, icon_keys)
        if cerrs:
            log(conn, tid, "repair", ti, to, "err:validate")
            print(f"[{tid}] repair failed validation: {cerrs[:2]}", flush=True)
            continue
        new_file = write_tool_files(st, {"id": tid}, d2, comp2)
        sok, why = syntax_check(new_file)
        if not sok:
            log(conn, tid, "repair", ti, to, "err:syntax")
            print(f"[{tid}] repaired file still unparseable: {why}", flush=True)
            continue
        git_add_commit(tid, d2.get("name", tid), str(new_file.relative_to(REPO_DIR)))
        log(conn, tid, "repair", ti, to, "ok")
        fixed += 1
        print(f"[{tid}] repaired ({ti + to:,} tok)", flush=True)
    await maybe_push_async(conn, force=True)
    ok, out = await asyncio.to_thread(typecheck)
    print(f"repair finished: {fixed} fixed, {burned_r:,} tokens burned; "
          f"typecheck now {'CLEAN' if ok else 'still failing — rerun repair'}", flush=True)


def status():
    conn = db()
    print(f"shard={TAG} branch={BRANCH} repo={REPO_DIR} exists={REPO_DIR.exists()}")
    tot = burned(conn)
    okb = burned_ok(conn)
    print(f"tokens burned: {tot:,}  (produced {okb:,} / lost to failures {tot - okb:,})")
    n = conn.execute("SELECT COUNT(*) FROM requests WHERE job=? AND status='ok'",
                     (f"sow-{TAG}",)).fetchone()[0]
    e = conn.execute("SELECT COUNT(*) FROM requests WHERE job=? AND status!='ok'",
                     (f"sow-{TAG}",)).fetchone()[0]
    print(f"tools generated: {n}   failed attempts: {e}")
    if REPO_DIR.exists():
        try:
            ahead = git(["rev-list", "--count", f"origin/{BRANCH}..HEAD"], check=False).strip()
            if ahead == "" or not ahead.isdigit():
                ahead = "?"
            print("commits ahead of origin:", ahead)
            print(git(["log", "--oneline", "-5"], check=False))
        except Exception:
            pass


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "init":
        bootstrap()
        existing_ids, names_by_cat, icons = parse_existing()
        conn = db()
        seeds, total = load_seeds(existing_ids, done_ids(conn), conn)
        print(f"wired OK. existing tool ids in repo: {len(existing_ids)} | icon keys: {len(icons)}")
        print(f"seed pool: {total} curated -> this shard takes {len(seeds)}")
        if not (REPO_DIR / "node_modules").exists():
            print("NOTE: run `npm install` once inside the repo dir so per-25-tools typecheck arms.")
        print(f"pacing: {OUT_TPM:,} output tok/min | draft ladder {LADDER} | "
              f"reasoning_effort={REASONING or 'omitted'}")
        print("next: set INCEPTION_API_KEY (+GITHUB_PAT) and run: "
              "python sow_factory.py run --budget 50000000 --concurrency 5")
    elif cmd == "run":
        budget = int(sys.argv[sys.argv.index("--budget") + 1]) if "--budget" in sys.argv else 50_000_000
        conc = int(sys.argv[sys.argv.index("--concurrency") + 1]) if "--concurrency" in sys.argv else 5
        asyncio.run(run(budget, conc))
    elif cmd == "repair":
        asyncio.run(repair())
    elif cmd == "status":
        status()
    else:
        print(__doc__)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[STOPPED] Factory interrupted — pushing finished work...", flush=True)
        push_now_sync()
        sys.exit(0)
