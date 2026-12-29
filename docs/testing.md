# Prototype test plan

This is untested in Foundry v14. No release or install manifest URL yet.
1. Install source locally in a development world. Enable module.
2. Set Observer user ID to the dedicated non-GM account ID (GM console: game.users.map(u => ({name:u.name,id:u.id}))).
3. Ensure no other module is simultaneously directing the designated observer camera.
4. Enable spectator camera and refresh observer.
5. Test grouped party, isolated scout, evenly split party, combat start/end, movement, hidden tokens, scene changes, and ordinary player/GM camera independence.
6. Verify no camera movement on other clients and no changes to actor permissions.
7. Disable the Stream Director camera if problems occur.

Known limitations: relies on native token visibility; enemies outside current vision are excluded. No expanded vision, safe area offsets, manual override, or release packaging yet. Clustering uses connected components, so a chain of nearby tokens can span a large area. Camera API, visibility timing and scene association require runtime validation.


## v0.4.9.1 quality-of-life regression checks

- Enable Broadcast presentation and automatic Player Configuration dismissal; reload the designated observer with no assigned character. The native Player Configuration window should close automatically.
- Repeat in Tabletop presentation, with its independently enabled dismissal setting.
- Disable dismissal and reload: native behavior should remain unchanged. With presentation disabled, no dismissal should occur.
- In observer maintenance mode (Alt+Shift+U), manually open Player Configuration and confirm it remains open. Exit maintenance and verify automatic dismissal resumes.
- Confirm GM and ordinary player configuration windows remain unaffected.
- Open Integration settings: verify separate GM, observer and shared sections, portrait rows, selection count, Select all and Clear all, and Select active party where available. Bulk changes must not persist until Save settings.
- Confirm existing approvals survive opening and saving. Observer permission warnings appear only when observer integration and observer roster restriction are enabled.
- Run the existing GM and observer snapshot tests and check that Reactive Portraits still receives live HP and initiative without re-pairing the extension.

## v0.5.0 portable settings

- Open Setup & portable presets in GM settings; verify observer setup and diagnostics, without writing any setting on open.
- Export current settings, select Hybrid and review changes without applying. Verify cancel/close preserves current settings.
- Apply Hybrid, then import the exported backup and apply. Confirm layout regions, presentation and camera preferences restore.
- Save a named custom preset, reopen the panel, select it, export it and delete it. Import its JSON in another world and verify observer assignment, actor approvals, integration opt-ins, physical width and client calibration remain unchanged.
- Reject invalid JSON, unknown keys, unsupported versions, invalid numeric values and out-of-bounds regions without writes.
- Apply Physical Tabletop only off-stream; verify camera lock and existing calibration are not overwritten. Use the observer's ruler before placing miniatures.
- Verify Reactive Portraits pairing and combat indicators still work after a preset change and reload.

## v0.5.0.1 configuration panel layout

- Select a matching preset: the preview should show a readable no-change message and Apply should be disabled.
- Select a different camera style: the preview should show Setting, Current and Proposed in readable columns.
- Import a substantially different portable backup: verify long previews scroll internally without shrinking, and region values wrap correctly.
- Resize the settings window vertically and horizontally; verify the outer panel scrolls, controls remain accessible and compact section headings remain readable.
- Verify custom preset save/delete, export and import controls, diagnostic refresh and applying a reviewed change still function.

## v0.5.0.2 preview regression

- Switch repeatedly between Tactical, Cinematic, Hybrid and Tabletop without applying. Verify exactly one comparison grid (or matching-preset message), with rows only for the current selection and scroll position reset.
- Import a different preset, then select a built-in preset. Verify no imported comparison rows remain.
- Apply a preset and verify the preview updates to the matching-preset message.

## v0.6.0 OBS production checks (off-stream first)

- Enable authenticated OBS WebSocket, configure local connection and scene mappings for each campaign; verify passwords are never returned by configuration API.
- Enable GM OBS toolbar; verify current program scene, streaming and recording indicators and no toolbar on observer/player clients.
- Change scenes directly in OBS and verify status updates; manually select each mapped role from Foundry, cancel a confirmation, and confirm no automatic transition occurs.
- Verify controls disabled for an inactive campaign, disconnected OBS, missing mapping and stale bridge. Restart OBS and verify recovery.
- Start combat on mapped intro/break scene and verify a warning without a scene change. Verify opt-in recording warning.
- Check existing HP, initiative, Discord portraits, camera, intro/outro automation and Tabletop mode remain unchanged.

## v0.6.0.1 production polish

- Map Standby and Technical Difficulties separately; verify old scene mappings persist and unmapped roles are hidden.
- Change mappings while GM toolbar is open; verify buttons update without reload. Disconnect OBS and bridge; verify cached mapped controls remain disabled.
- Verify combat warnings and gameplay confirmation from Standby and Technical Difficulties, including collapsed toolbar.
- Drag toolbar, collapse and reload; verify position and collapsed state persist; resize window and verify access. Disable/enable toolbar without browser refresh.
- Assign optional production shortcuts through Configure Controls; verify confirmation, GM-only and inactive-campaign guards.
- Assign **OBS: Break (10 minutes, immediate)** to a free key. With the adjustable break timer enabled and a connected active campaign, press it in the focused GM window; verify the mapped Break scene and shared 10-minute countdown without a dialog. Press again and verify the countdown continues without resetting. Verify the normal Break button still prompts for duration and Gameplay/Ending still require confirmation. Disable the timer, disconnect the bridge, select another campaign or remove the Break mapping; the shortcut must not switch scenes.
- In local OBS setup verify status refreshes, incorrect password is diagnosed and unsaved mapping choices survive polling.


## v0.7.4-beta.1 tabletop condition reminders (off-stream)

- In PF2e and SF2e, enable tabletop turn indicators and use default Compact mode. Start combat; apply frightened, slowed, sickened and two persistent damage types to the current PC. Confirm native icons and values, START/END labels, independent damage types, and no change to calibrated grid or map center.
- During the same turn, increment/decrement/remove conditions through the normal system UI; confirm live refresh. Advance/reorder turns and end combat; verify no stale previous-turn conditions or on-deck information. Test a critical persistent damage roll and compare the displayed formula with the system's prepared condition.
- Verify Reminders only (timing conditions only), Compact and Detailed modes; switch PC-only, public NPC and Disabled settings. NPC public visibility requires a visible, identified token and a readable system secret-condition setting set to false. Toggle that system setting during combat, hide the token/combatant, suppress its name, and test an observer with no PC permission. Confirm no hidden/unidentified NPC information or custom recovery DCs.
- Check all four edges, opposite sides, single side, longest labels and many conditions at the actual tabletop resolution; verify wrapping, orientation, readability and corner clearance. Verify maintenance, scene changes, reload and normal observer/GM/player/Broadcast isolation.
- Confirm all changes are read-only: no condition decrement, recovery check, damage application, turn advancement, camera movement, or new network messages are triggered by the reminder panels.

## v0.7.4-beta.1 tabletop rotation (off-stream, empty tabletop)

- With a tall portrait scene and a wide observer, choose Fit Scene, rotate clockwise to 90° and again to 180°; reset and rotate counterclockwise to 270°. Verify the full map fits the available axes at each orientation without clipping. At 0° the existing fit is unchanged.
- In Physical Scale, mark a fixed point at the observer center and measure grid squares with a physical ruler before and after 90°/180°/270°; the center and physical grid size must not change. In Free Scale check zoom remains identical during rotation.
- Verify Foundry's native grid and any baked map grid line up, and templates, tokens, tiles, doors, walls, lights, animations, darkness and fog of war remain aligned. Confirm unrevealed areas and hidden actors are not exposed. If anything is wrong, reset to 0° and do not use rotation until investigated. Test both PF2e and SF2e as applicable and avoid other camera controllers.
- Enable GM viewport. Its footprint swaps axes at 90°/270°, its TV-top indicator points in the correct unrotated world direction, and it redraws only after the correct observer orientation is applied. In Physical/Free Scale, drag using GM world coordinates and verify one-square snapping at calibrated scale. Try changing rotation during a pending drag: stale geometry and rotation-scoped focus commands must not settle or move the display.
- Verify GM/ordinary player and Broadcast maps stay unrotated; condition reminders, four-sided turn indicators, HUD and shared artwork remain oriented independently of the map. Revisit the rotated scene and reload the observer: the saved angle returns. Visit an unrotated scene or switch to Broadcast/disable the module: the module-owned angle clears.
- Only the per-scene Stream Director flag and existing deliberate local position settings may change. Test reset before putting miniatures back on the TV.

## v0.7.4-beta.2 combined beta — Broadcast smoke test before going live

- In the streaming world, confirm Observer mode is Broadcast. Reload the GM and OBS observer after updating. No tabletop corner/edge initiative panels, condition reminders, scene rotation, physical scale lock, or tabletop-only rotation controls should appear.
- Test Auto exploration and a short combat: move visible tokens near each map edge and check that Auto retains token visibility and avoids excess empty border space where possible. Test Follow Token and a saved bookmark to confirm manual framing is unchanged.
- Advance a combatant with conditions, including a publicly visible NPC; verify the normal Broadcast tracker and Reactive Portraits behave as before and no tabletop condition UI appears. Check hidden tokens stay hidden.
- Check observer chat follow, Foundry audio readiness and OBS mixer output, GM OBS scene controls, and one deliberate scene transition before starting the stream. Do not test the experimental tabletop rotation during a live broadcast.
- If Broadcast is impaired, stop testing and reinstall the prior known-good pinned beta manifest. Test physical rotation and conditions separately on the TV before declaring the tabletop functionality validated.
