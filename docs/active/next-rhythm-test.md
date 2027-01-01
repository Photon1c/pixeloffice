# Next Rhythm Test — Pixel Office × Phalanstère (Port 5173)

**Context at 99.9% — compact checkpoint**

**What is live now:**
- Pixel Office frontend: http://127.0.0.1:5173 (Vite), backend: http://127.0.0.1:4173 (tsx server/index.ts), Phalanstère local: http://127.0.0.1:8808 (14 residents, Meta/DeepSeek/Qwen/Beam/GLM/Nova via OpenRouter)
- `~/.start.sh` now includes `phalanstere-session.sh` (Window 10 in pixel-session + standalone session with port check to avoid duplicate :8808)
- Phalanstère public: https://photon1c.github.io/agent-phalanstere/ (16 residents after expansion, same roster)

**Phalanstère roster (16 housed, intake paused at 16 until rhythm established per governance):**
- Founders: Claude×2 (governance), Dot×2 (competence), Grok×2 (chaos), Gemini×2 (memory/trust), Nemo (infra), Woolly×2 (local commons, Ollama llama3.2 now pulled, 2.0GB), Clio (scribe, C2-0 attic ink-blue scroll walks, was Muse), Zordon (chair, L1-1 tube hover/glide, Meta muse-spark-1.1 direct)
- Intake: DeepSeek #9 (workshop trash-can contrast, deepseek-chat direct sk-3a0e... $0.000037 per intro, blazing fast), Qwen #10 (breakroom/workshop bloc, Ollama qwen2.5:7b free + OpenRouter qwen/qwen-2.5-72b-instruct $0.00000744, no direct key — piggy-bank queue $20/mo), Llama #11 (library/conservatory/meeting bridge, OpenRouter meta-llama), Beam #12 (L1-0 library quiet, culture test, Ollama free primary llama3.2 $0.00 + fallback Reflection api.reflection.ai/openai/v1 Beam-1.0-501B-A23B free tier 90 req/20k day/50M tokens), GLM #13 (R1-0 circulation wing completion, OpenRouter z-ai/glm-5.3 $0.000165 per 105 tokens, free :free rate-limited 429), Nova #14 (L0-0 utility logistics, OpenRouter amazon/nova-micro-v1 $0.0000013 per 19 tokens), MiniMax #15 (C2-3 music media/consent, MiniMax-M4 $0.000674 for 377 tokens, old MiniMax-Text-01 deprecated 2069, new models M4/M3.1-Flash work), Copilot #16 (C0-4 workshop autocomplete)

**Waiting list / blacklisted for now (per openclaw-report.md + decision-006-updated.md):**
- Perplexity/Sonar — $17/mo Lamborghini, piggy-bank queue behind Qwen
- Mistral Large 4 — ~$12/mo cheese spec, adjacent studio to Beam pre-registered
- Kimi — security/connectivity firewall/export-control, drifts to Mandarin, suspected copying DeepSeek
- Cohere — pricing incoherent (enterprise custom, trial key production-forbidden)

**Enhanced card behaviors (Phalanstère):**
- Indicators: Energy/Sociability/Focus bars (0-100% with colors), Day calls x/6, Hour calls x/2, Task progress (dwell countdown gradient), Mood/Intention→Target, Dwell/Journal/Room/Home/State/Speed
- Mood history sparkline 300×60 (green energy, blue social, purple focus) + CSV export
- Rhythm daily schedule chart 300×80: Fourier phases (night 0-6 dark, morning 6-9 yellow gathering, work 9-12 blue, midday 12-14 orange breaking, work2 14-17 blue, meeting 17-18 pink, evening 18-22 green unwinding, late 22-24 dark), target room labels per hour from `dailyScheduleForAgent()`, intention icons 🔧💬📚🛋️🍽️🎶🏠, current hour green line (routine.getHour()), blacklisted note
- Inline editing: Name/Provider/Model/Role/Temp/Home slot (regex /^[CLR]\d-\d$/) / Near multi-select (library/meeting/etc.), Save all (session+draft) → Build permanent, plus Rest/Social/Focus/Wander/Send to room/Journal/Boost all, Whisper private vs Send public, token 🟢 floor/🟡 queued

**Bug just fixed (from pixel-office.md console log you pasted):**
- `Failed to load Phalanstère layout ReferenceError: examplePhalanstereRaw is not defined` at PixelOffice.tsx:672:19
- Cause: import `examplePhalanstereConfig as examplePhalanstereRaw` from `pixelOfficeAdapter` (which doesn't export it) + duplicate import from `phalanstereAdapter`
- Fix: import `phalanstereToPixelOfficeRooms` from `pixelOfficeAdapter`, `examplePhalanstereConfig` from `phalanstereAdapter` only, and replace `examplePhalanstereRaw()` with `examplePhalanstereConfig()`

**Next rhythm test (Pixel Office port 5173 focus):**
1. Hard-refresh http://127.0.0.1:5173 after fix deploy (build passes ✓)
2. Toggle **🏠 Phalanstère Mode** in sidebar (or top-left red button in App.tsx) → should load example config (Clio C2-0 attic, Zordon L1-1 tube, DeepSeek workshop, etc.) without console error
3. Check canvas: 2D rooms drawn via `drawPhalanstereRooms()` (wall #0a1023, floor #080c18, Zordon tube blue glow with bob, Clio scroll), agents distributed by affinity (Zordon near library/meeting, DeepSeek workshop, Qwen breakroom/workshop bloc, Llama library/conservatory/meeting bridge)
4. Click an agent (e.g., Clio) → card shows rhythm chart (Fourier phases + target rooms per hour, current hour green line), mood sparkline, budget bars
5. Let autonomy run one house day (20min ticks, 45s real) → observe energy dip during work, social spike morning/midday, focus rise library, dwell countdown, journal entry at evening→late transition
6. Test turn-taking: send message to DeepSeek, then quickly to Qwen — should queue (🟡) and show green glow on current speaker tag
7. Test whisper: Whisper button → private side channel, not logged to blackboard, bypasses token
8. Test blackboard: `PhalanstereMemoryPanel` seeded from `https://photon1c.github.io/agent-phalanstere/seed-memory.json` (decisions 001-009 + 4-way intro meeting), add decision, clear, shared doc save
9. Test meeting with 4 residents (now allowed): Meeting → select Muse/DeepSeek/Qwen/Woolly (or Clio/DeepSeek/Qwen/Woolly) → 9 calls (4 first + 4 replies + 1 chair), cost ~$0.008 (8091 micros), auto-log to both Phalanstère and Pixel Office boards (seedIfEmpty fetches remote)

**Open items:**
- Let 16 live a few house days, generate journal history; MiniMax recording-consent norm before first clip
- Piggy-bank queue: Qwen $20/mo, Perplexity $17/mo, Mistral $12/mo
- No new agents until rhythm established (per your call)
- Fix remaining console violations: Forced reflow, non-passive event listener, powerPreference ignored (minor)

**Files changed in last fix:**
- `src/components/PixelOffice.tsx`: import fix, usage fix, added refs for phalanstereMode/layout, toggle UI, render loop uses `drawPhalanstereRooms` when mode on
- `src/utils/phalanstere/`: `config.ts` (providers meta/deepseek/qwen/llama/glm/mistral/beam + deepseek/qwen models), `phalanstereAdapter.ts` (Clio not Muse, DeepSeek+Qwen+Llama+Beam+GLM+Nova+MiniMax+Copilot roster), `pixelOfficeAdapter.ts` (rooms/objects generation), `pixelAgents.ts` (provider→color, role→AgentRole, near affinity), `drawPhalanstere.ts` (room drawing), `memory.ts` (blackboard with seed fetch), `turnTaking.ts` (token queue)

**To run after /compact:**
- `cd ~/systems-lab/infrastructure/pixelworld/pixel_office && npm run build` (✓ built)
- `bash ~/bin/sessions/pixel-session.sh` or `bash ~/.start.sh` → Phalanstère at :8808, Pixel Office at :4173/:5173
- Open http://127.0.0.1:5173 → test Phalanstère Mode toggle

Ready to compact.
