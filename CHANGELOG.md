# Changelog

## 0.7.4-beta.3

- Opt-in GM-only immediate 10-minute OBS break shortcut for Stream Deck or keyboard. Preserves the standard break duration chooser, gameplay and ending confirmations; repeated presses cannot reset an active break. Live OBS/Foundry validation pending.

## 0.7.4-beta.2

- Combined tabletop beta with the Auto camera map-border correction. No tabletop reminders or rotation should activate in Broadcast mode. Live Broadcast and physical tabletop validation pending.

## 0.7.4-beta.1

- Optional current-turn condition reminders on the existing tabletop initiative panels (default on when initiative display is enabled). Compact, reminders-only and detailed modes; PC-only, public NPC and disabled visibility.
- Read-only PF2e/SF2e native condition data including persistent damage formulas/types and start/end markers. Respect hidden combatants, observer permissions, and the system secret-condition setting. Live tabletop readability and system validation pending.
- Experimental GM-controlled tabletop-only 0°/90°/180°/270° map orientation saved per scene. Physical/Free Scale retain center and zoom, Fit Scene uses rotated axes, and the draggable GM viewport follows applied orientation. No scene geometry edits. Verify native grid, fog, lighting and third-party shaders on the actual TV; reset to zero if any display issue appears.

## 0.7.3-beta.6

- Auto camera favors playable map borders instead of centering tokens over empty space. Retains the chosen zoom, gives visible tokens priority and leaves up to a 5% edge allowance per axis when possible. Manual modes and tabletop are unchanged. Live validation pending.

## 0.7.3-beta.5

- Keep the designated observer’s visible chat at the bottom using the Foundry v14 chat API, with a half-second watchdog for missed scrolls and delayed card resizing. Default on in both modes; maintenance suspends it. Live validation pending. Does not include the experimental Aftermath dismissal from beta.3/4.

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
