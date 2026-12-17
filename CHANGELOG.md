# Changelog

## 0.7.3-beta.4

- Keep the designated observer’s visible chat at the bottom using the native Foundry v14 chat API; recover from missed message events and delayed resizing with a half-second watchdog. Default on in both modes; maintenance suspends it. Includes beta.3 Aftermath dismissal. Live validation pending.

## 0.7.3-beta.3

- Automatically close Monk’s PF2e Encounter Aftermath on the designated observer only, using the active Party sheet tab rather than a window title. Independent Broadcast and Tabletop presentation settings default on. Maintenance mode preserves access. Live validation pending.

## 0.7.3-beta.2

- Use Foundry v14’s observed pointerdown first-gesture event instead of the outdated documented mousemove listener.
- Report auto-unlock attempt status when audio remains locked; preserve manual warning and opt-in gating. Live verification still required.

## 0.7.3-beta.1

- Broadcast observer audio lock, mute, context and stale-report warnings in the GM Director and OBS toolbar.
- Gameplay transition confirmation includes unverified readiness; manual OBS gameplay transitions also warn on observer audio faults.
- Optional experimental first-gesture attempt on the embedded OBS observer only. No OBS mixer/output verification yet. Live validation required.

## 0.7.2-beta.2

- NPC turn banners now support public Hovered and Always token name display modes; owner-only, controlled and hidden names remain excluded.

## 0.7.2-beta.1

- Opt-in NPC turn metadata and token artwork for GM portrait integrations.
- Adjustable broadcast Follow Token zoom, default 75%.
- Beta only; separate pinned manifest. Live Foundry and Forge validation pending.

## 0.6.0.1

- Standby and Technical Difficulties production roles; mapped-only toolbar, draggable persistent position, collapsed-state persistence and configurable shortcuts.
- Immediate enable callback and persistent visual production warnings.

## 0.6.0

- Optional GM OBS production toolbar and manual mapped scene controls through Reactive Portraits bridge v1.2.0.
- Current program, streaming and recording status, opt-in production warnings; no automatic switching or broadcast start/stop.

## 0.2.0 — development build
- Observer selection and camera configuration.
- Optional broadcast layout editor, local overlay reference and safe-area geometry.
- Experimental observer-only chat and shared popout positioning.
- Runtime validation pending; layout disabled by default.

## 0.1.2
- Fixed scene-independent combat detection using Foundry's active combat state.
- Camera acceptance tests passed in the Curtain Call test world.

## 0.7.2-beta.3
- Optional, default-off GM export of actor artwork for publicly named NPC turns. Token artwork remains available; hidden or privately named combatants never export actor artwork.
