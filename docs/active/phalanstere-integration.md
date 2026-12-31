# Pixel Office × Phalanstère Integration

**Goal:** Keep the 2D Pixel Office look (React + Vite canvas, `drawOffice.ts`) but bring Phalanstère's two superpowers:
1. **Customization** — house config: building (floors, bays, agentsPerStudio), rooms (counts), overrides.
2. **Multiagents** — roster of residents with provider/model/role/temperature/near/home, normalized via `normalize()` and expanded via `expandAgents()` + `plan()`.

Live Phalanstère reference: https://photon1c.github.io/agent-phalanstere/ (13 residents, Meta `muse-spark-1.1` for Muse/Zordon, routine, blackboard, turn-taking, whisper).

---

## What Phalanstère does that Pixel Office doesn't yet

| Feature | Phalanstère (`agent-phalanstere`) | Pixel Office (`pixel_office`) |
|---------|-----------------------------------|-------------------------------|
| **Config** | JSON file `public/example-config.json` with `building`, `rooms`, `agents`, validated by `normalize()` that strips keys, clamps counts (max 60), notes odd bays, etc. | Hardcoded `OFFICE_LAYOUT` objects in `src/utils/officeLayout.ts` — no user-editable building |
| **Plan** | `plan()` allocates slots (studio + shared) across floors/bays/blocks, places agents respecting `home` (fixed slot id like `L1-1`) and `near` (affinity to library/meeting etc.) | Static room placement, no planning / affinity |
| **Agents** | Groups with `provider` (anthropic, openai, meta, xai, google, nvidia, ollama, openrouter, opencode), `model`, `role`, `temperature`, `count` (expanded). Provider → color, bot name. | Fixed personalities in `agentPersonalities.ts`, role → model mapping in `server/roleModels.ts` (only ollama/llama_cpp/remote/nvidia) |
| **Routine** | `routine.js`: tick 45s, phases (morning, work, meeting, evening...), affinities, thought bubbles, budget caps | Simple schedule in `utils/schedule.ts` + `agentLogic.ts` |
| **Memory** | `memory.js`: `phalanstere.memory.<seed>` blackboard (100 cap) + shared doc, included in LLM context | Supabase `scrum_runs`/`tasks` + `pixel_memory` migrations — no single blackboard visible in 2D |
| **Turn-taking / side channels** | Token queue (`currentSpeaker` + `speakQueue`), green `.speaking` tag, whisper button (private) | Cooler talk is public broadcast, no token queue |

---

## Design for integration (keep 2D look)

### 1. Shared config schema (single source of truth)

Reuse Phalanstère's `normalize()` + `plan()` logic as a library. Copy (or npm-link via file path) into Pixel Office:

```
pixel_office/src/utils/phalanstere/
  - config.ts  (PROVIDERS, PRESETS, normalize, expandAgents, plan)
  - routine.ts (optional, for 2D affinity movement)
  - memory.ts  (blackboard)
```

Provider list extended to include Meta (`muse-spark-1.1`) as in Phalanstère's latest fix (CSP allows `api.meta.ai`).

Example config file stays JSON, lives in `pixel_office/public/example-phalanstere.json` (symlink or copy of Phalanstère's).

### 2. Adapter: Phalanstère slots → Pixel Office 2D rooms

New file `src/utils/phalanstereAdapter.ts`:

- Input: Phalanstère `plan()` output `{ slots, agents, dims }`
- Output: `OFFICE_LAYOUT` + dynamic room grid for `drawOffice.ts`
- Mapping:
  - Phalanstère block `C` = central, `L`/`R` = left/right wings → Pixel Office columns
  - Floor → row (0 = ground, 1 = middle, 2 = top)
  - Slot type `studio` → desk + bed + shelf; `library` → bookshelves + reading table; `kitchen` → fridge + stove; `meeting` → whiteboard + oval table; `workshop` → workbenches, etc.
  - Fixed `home` like `L1-1` → force that studio to keep that agent's desk
  - `near` affinity → scoring for best-fit studio (already in Phalanstère's `plan()`)

- Rendering stays 2D pixel: reuse existing sprites (`desk_wood`, `bookshelf_tall`, etc.) but placed programmatically.

```ts
export function phalanstereToPixelOffice(plan: PhalansterePlan): { rooms: PixelRoom[], objects: OfficeObject[], agents: PhalanstereAgent[] }
```

### 3. Multiagent roster expansion

- Frontend: `src/utils/agentPersonalities.ts` → merge with Phalanstère agents. Keep pixel sprites but use Phalanstère's `PROVIDERS[provider].color` for dot, `role` for system prompt.
- Backend: `server/roleModels.ts` → add providers `anthropic`, `openai`, `meta`, `xai`, `google`, `openrouter`, `opencode` with `endpoint` from env (`MODEL_API_KEY`, `ANTHROPIC_API_KEY`, etc.). Reuse Phalanstère's `local/phalanstere.py` env pattern.

- Model mapping: `meta/muse-spark-1.1` bare name `muse-spark-1.1` for direct `api.meta.ai/v1/responses` (see `docs/muse-example-api.py` in Phalanstère repo). CSP already fixed to allow `api.meta.ai`.

### 4. Pixel Office Phalanstère Panel (UI)

Keep 2D look, add a new tab in Pixel Office HUD:

- **Building tab**: sliders for floors (1-6), centralBays (3-9 odd), wingBays (0-5), agentsPerStudio (1-2) — live preview of 2D layout.
- **Residents tab**: list like Phalanstère's, with name/provider/model/role/count, add/remove, governance hint ("log decision before adding").
- **Memory tab**: reuse `memory.js` blackboard + shared doc — same as Phalanstère's new Memory tab.
- **File tab**: upload JSON, share link `#h=` compressed config (Phalanstère's `share.js`).

Use same styling as Phalanstère's `.top[role=tablist]` — wrap fix already applied (4 tabs fit in 356px).

### 5. Turn-taking & whisper in 2D

- Port `requestSpeak` / `releaseSpeak` token queue from Phalanstère's `main.js` to Pixel Office's `agentLogic.ts` / `coolerController.ts`.
- Speaking agent gets green outline (`tag.speaking` equivalent) in 2D — e.g., glow aura around pixel sprite.
- Whisper button in agent card → private `talk(a, text, {private:true})` that doesn't broadcast to cooler nor log to board.

### 6. Server endpoints (minimal)

- `GET /api/phalanstere/config` → returns `example-phalanstere.json` + presets
- `POST /api/phalanstere/plan` → body = raw config, returns `plan()` result + notes (validation)
- Reuse existing `/api/cooler/*` and `/api/flow/*` but feed them expanded agent list.

---

## Implementation order (small patches, no rewrite)

1. **Copy Phalanstère config lib** into `pixel_office/src/utils/phalanstere/` (config.ts, kit.ts, rooms.ts) — pure logic, no Three.js.
2. **Adapter** `phalanstereAdapter.ts` + conversion tests (mock, no real keys).
3. **UI Panel** `PhalansterePanel.tsx` (Building / Residents / Memory / File tabs) — gated by env `VITE_PHALANSTERE=true`.
4. **2D rendering**: make `drawOffice.ts` accept dynamic `OFFICE_LAYOUT` from adapter, not only static `OFFICE_LAYOUT`.
5. **Agent roster**: expand `agentPersonalities.ts` + `roleModels.ts` to include Meta + OpenRouter etc., color dots.
6. **Memory + turn-taking**: port `memory.js` + token queue, add to cooler controller.
7. **Governance doc**: `docs/governance.md` already exists in Phalanstère — copy pattern.

## Acceptance criteria

- Opening `pixel_office` with `VITE_PHALANSTERE=true` shows Phalanstère tab, can edit building (floors/bays) and see 2D layout update live, no Three.js.
- Can upload Phalanstère's `example-config.json` (Muse + Zordon on `muse-spark-1.1`) and see 13 pixel agents in correct rooms (Zordon near library/meeting, fixed `L1-1`).
- Agents chat via same provider routing as Phalanstère (direct Meta `api.meta.ai/v1/responses` or via OpenRouter), budget caps respected.
- Blackboard decisions persist across reloads, meeting agreed answers auto-log.
- Turn-taking green glow prevents 5 agents talking at once; whisper is private.
- Existing Pixel Office features (cooler → SCRUM, news, review heat) still work when flag off.
- No API keys in repo; keys from `.env` or browser `sessionStorage`.

## Out of scope for first pass

- Full 3D → 2D sprite conversion of Zordon's energy tube (use blue glow aura as fallback).
- Voice / video.
- Public-site OpenCode keys (needs CORS/terms check, same as Phalanstère's opencode local-only note).

---

## References

- Phalanstère live: https://photon1c.github.io/agent-phalanstere/
- Phalanstère repo: `~/systems-lab/infrastructure/agents/agent-phalanstere`
- Example integration file: `docs/muse-example-api.py` (Meta Responses API)
- Pixel Office canonical: `~/systems-lab/infrastructure/pixelworld/pixel_office/`
- Governance: `agent-phalanstere/docs/governance.md` + `upgrade-3.md`
