# Tasks: Plan Changes View

All tasks were built together on the `plan-changes` branch at the owner's request. Validate, report, wait for approval,
then commit and push.

- [x] C1. Spec and both change samples
  - [x] C1.1 `scripts/make-change-samples.mjs` builds `single-az-changes.plan.json` (+2 ~5 -1 -/+1) and
        `multi-region-changes.plan.json` (+3 ~5 -2 -/+1) from the original samples, with `prior_state` and a
        fake sensitive `api_key` variable
  - [x] C1.2 Registered as bundled samples; `samples/README.md` lists both change sets and the command
  - [x] C1.3 `changeSamples.test.ts`: counts, plan format, configuration for new resources, secrets kept out
  - _Requirements: R1_
- [x] C2. Changes dropdown and tinted 3D view
  - [x] C2.1 `engine/graph/changes`, `changeFilter` in the selection store (reset when a plan loads), filter-aware
        `computeHighlights`
  - [x] C2.2 `ChangeFilterSelect` in the HUD; tints in `GltfLandmark`, `Landmark` and `materialFor`; scenery fades
  - [x] C2.3 Dimmed and faded materials draw in a single pass, so the view uses fewer draw calls than the normal world
  - [x] C2.4 `data-change-filter` and `data-change-tints` on the canvas; `tests/e2e/changes.spec.ts`
  - _Requirements: R2, R3_
- [x] C3. Safe field diff and inspector details
  - [x] C3.1 `engine/terraform/secrets` and `diff`; the parser attaches `change` and skips deposed objects
  - [x] C3.2 `ResourceChanges`: action, order, reason, changed fields, forces replacement, "known after apply" group
  - [x] C3.3 Changed display attributes show old → new in the change colour
  - _Requirements: R4.3, R5_
- [x] C4. Colours in the legend, inspector lists and labels
  - [x] C4.1 Model legend counts per type; one-kind types take the colour; unchanged types recede
  - [x] C4.2 Inspector names coloured with symbols and spoken wording; sections with shown changes open
  - [x] C4.3 Label badge with Terraform's symbol
  - _Requirements: R3.5, R4.1, R4.2, R4.4_
- [x] C5. Verification and documentation
  - [x] C5.1 1440x900 screenshots of both worlds with both change samples (all changes, one kind, a selected
        replacement)
  - [x] C5.2 `npm run validate`, `npm run format:check`, `npm run build`, `npm run review:visual`, full Playwright
        on Chromium, Firefox and WebKit
  - [x] C5.3 README, product rule, progress notes
- [x] C6. Owner feedback
  - [x] C6.1 Lighter, translucent tint: painted colours 30%, windows 35%, the neon base ring 90%, so models keep their
        own colours and details
  - [x] C6.2 Replaced resources are white, not red (3D tint, badge, legend, inspector, dropdown edge)
  - [x] C6.3 Every tinted resource is labelled from any distance, with its symbol and a border in the change colour
  - _Requirements: R3.1, R3.5_
- [x] C7. Tint glow per environment
  - [x] C7.1 `changeGlow` in `scene` and `nightScene` (schema, palette type, renderer); default 0.16
  - [x] C7.2 Haunted World and Modern City's night preset use 0.08 (`library.json` and `build_library.py`)
  - [x] C7.3 `validate:worlds` fails a dark scene (background luminance below 0.05) above 0.12; skill, template,
        world README, both `world.md` files and the `create-world` workflow tell new worlds to set it for their light
  - _Requirements: R3.2_
- [x] C8. Labels follow the Labels button; collapsible panels
  - [x] C8.1 Pure `shouldShowResourceLabel(..., changed, focusActive)`: hover and selection always; everything else only
        with Labels on, narrowed to the resources in focus while a selection or the Changes view is active (tests)
  - [x] C8.2 Model legend and Infrastructure panel collapse to a tab; the camera frames the freed space
  - [x] C8.3 Aqua card removed (instruction set kept); `create-world` runs from a prompt alone; final README
  - _Requirements: R3.5_
