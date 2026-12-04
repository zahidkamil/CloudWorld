# Requirements: Plan Changes View

Approved December 3, 2026. Extends the game-foundation-and-gameplay and game-interface specs.

## Introduction

A Terraform plan says what will change, not only what exists. The **Changes view** shows that in the world: a HUD
dropdown tints what the plan adds, modifies, removes or replaces, the rest of the world fades as it does for a
selection, and both side panels show the changes in colour. Plans are still loaded the same way (upload, paste or a
bundled sample). There is no CLI and no local server.

## Requirements

### R1 Import is unchanged

1. Plans load by upload, paste or bundled sample, in the browser, exactly as before. Nothing new is installed or run.
2. Two bundled samples show changes: **Single-AZ changes** (+2 ~5 -1 -/+1) and **Multi-region changes**
   (+3 ~5 -2 -/+1). They are the original samples, treated as already deployed, with edits in Terraform's documented
   JSON plan format (`actions`, `before`, `after`, sensitivity masks, `after_unknown`, `replace_paths`,
   `action_reason`, `prior_state`).

### R2 Changes dropdown

1. The HUD has a **Changes** dropdown: `Changes: off`, `All changes`, `+ Added`, `~ Modified`, `- Removed` and
   `-/+ Replaced`, each with its count. Kinds the plan does not have are disabled; the dropdown is disabled when the
   plan changes nothing. It is hidden on the World map.
2. `off` is the default and looks exactly like the world without this feature. Loading a new plan turns it off.
3. The choice belongs to the plan, not the theme: switching worlds keeps the same tints.

### R3 Tints in the world

1. Each choice tints the matching resources: create green, update bright yellow, delete red, replace white. The tint
   is a light, translucent wash: models stay opaque and their own colours and details show through, while the neon base
   ring takes the change colour.
2. Each world sets the tint's glow for its light (`changeGlow` in `scene` and `nightScene`): bright scenes keep the
   default 0.16, dark scenes use less so the glow does not hide the models' colours (Haunted World and Modern City's
   night preset use 0.08). The world validator fails a dark scene above 0.12, and the `create-cloudworld-world` skill
   tells new worlds to choose the value from their environment.
3. Every other resource and the scenery fade to the same transparency a selection uses.
4. Selecting a resource keeps the tints. The selection beacon, relationship rings and lines, and linked labels work as
   before.
5. Resource names follow the HUD **Labels** button (owner decision, C8). With Labels off, only the hovered and the
   selected resource are named. With Labels on and the Changes view on, only the tinted resources are named, with
   Terraform's symbol (`+`, `~`, `-`, `-/+`) and a border in the change colour; with a selection, the selected resource
   and its linked resources are named. The panel colours (legend counts, inspector names and field diffs) never depend
   on Labels.
6. The view adds no draw calls compared with the normal world.

### R4 Panels

1. The left Model legend shows coloured counts per type for the current choice (for example `EC2 instance ~2`).
   A type whose shown changes are one kind takes that colour; unchanged types recede.
2. The right inspector colours the names of the resources the choice shows, with their symbol, in both the By type and
   By location lists, and opens the sections that hold them.
3. For the selected resource, the inspector shows the planned change like `terraform plan` output: the action, the
   replacement order, Terraform's reason in plain words, and every changed field as old value → new value
   (`instance_type t3.micro → t3.small`). Fields that force a replacement are marked. New computed values are grouped
   as "known after apply". Changed display attributes show old → new in the change colour.
4. Colour is never the only cue: each colour comes with a Terraform symbol, and screen readers hear the change in words
   ("will be updated in place"). Panel text keeps at least 4.5:1 contrast.

### R5 Secrets

1. Values Terraform marked sensitive, on either side of a change, and secret-looking keys (`password`, `token`,
   `user_data`...) are never kept, displayed or logged. The inspector says "sensitive value changed" or
   "(sensitive value)" instead.
2. Raw before and after values never leave the parser. The graph keeps only display text, capped at 200 fields per
   resource and 200 characters per value.
3. Sensitive root variables stay out of the graph, as before.

### R6 Out of scope

A CLI or local server, drift (`resource_drift`), output changes, moved or imported resources, tints on the World map,
and saving the choice between sessions.
