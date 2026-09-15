# PORTING GUIDE (LL-CONSOLE-001)
The world does not know what renders it. Porting is implementing adapters.

1. **Keep the core untouched.** `src/core/*` owns all authority. A renderer,
   an input device or a platform service may never write world state.
2. **Input**: implement a device map in `platform/input.js` shape — raw signals
   in, canonical actions out. Deadzone and repeat-suppression are already
   applied for you; do not add your own timers.
3. **Platform services**: implement the interface in `platform/platform.js`
   (signIn, currentUser, unlockAchievement, entitlement, storage). Two laws:
   achievements MIRROR canonical badges (pass `canonical_badge` evidence or be
   refused), and no service result may set `grants_world_state`.
4. **Save**: use `platform/save.js`. Write seals open sessions; read refuses
   corrupt, foreign-user and future-version files. Do not "repair" a save.
5. **Lifecycle**: drive `platform/lifecycle.js` from the platform's suspend/
   resume/sign-out callbacks. While not PLAYING, `guard()` refuses world actions.
6. **Rendering**: the current renderer is 2D SVG in one page. A 3D client
   implements the same canonical states; it does not gain authority by drawing.
7. **Test before hardware**: `platform/simulator.js` fires sign-in, controller,
   network, suspend, entitlement, cloud-save, achievement, storage and locale
   events. Its output is labelled synthetic and is never certification evidence.
