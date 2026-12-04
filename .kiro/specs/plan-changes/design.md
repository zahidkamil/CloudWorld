# Design: Plan Changes View

## Data flow

```mermaid
flowchart LR
  A["Plan JSON (upload, paste or sample)"] --> B["parsePlan: sanitize + diffChange"]
  B --> C["buildGraph: action + change"]
  C --> D[("useSession.graph")]
  E["Changes dropdown"] --> F[("useSelection.changeFilter")]
  D --> G["computeHighlights + changeTints"]
  F --> G
  G --> H["WorldScene: tint matches, fade the rest"]
  D --> I["ModelLegend: coloured counts"]
  F --> I
  D --> J["GraphInspector: coloured names + field diff"]
  F --> J
```

## Modules

| Module                                     | Role                                                                                                                                                                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/terraform/secrets`                 | `isSecretKey` and `sanitize`, shared by the parser and the diff                                                                                                                                                                        |
| `engine/terraform/diff`                    | Pure `diffChange(change, action, reason)`: walks `before` and `after` together and returns display-safe `FieldChange`s                                                                                                                 |
| `engine/terraform/parse`                   | Attaches `change` to every create, update, delete and replace; skips `deposed` objects with a warning so addresses stay unique                                                                                                         |
| `engine/graph/changes`                     | Pure `ChangeKind`, `ChangeFilter` (`off`, `all` or a kind), symbols, labels, counts, filter matching, `changeTints`                                                                                                                    |
| `engine/graph/highlight`                   | `computeHighlights(..., changeFilter)`: with the filter off the result is unchanged; otherwise matches are never dimmed and everything the selection, a type highlight or hover does not light is dimmed                               |
| `engine/render/changeColors`               | Tint colours (`#22e06b`, `#ffd60a`, `#ff3b3b`, `#ffffff`) and mix and glow strengths                                                                                                                                                   |
| `engine/render/GltfLandmark`, `materials`  | Optional `tint`, a translucent wash: painted colours mixed 30% toward the tint with a faint glow, windows and lanterns 35%, the `CW_neon` base ring 90%; restored when the tint goes. Dimmed and faded materials draw in a single pass |
| `engine/render/ResourceLabel`              | Tinted resources are labelled from any distance: compact, bordered in the change colour, with Terraform's symbol                                                                                                                       |
| `ScenePalette.changeGlow` (`library.json`) | Tint glow per scene palette: default 0.16 for bright scenes, 0.08 in Haunted World and the City night preset. `validate:worlds` fails a dark scene above 0.12                                                                          |
| `ui/world/ChangeFilterSelect`              | Native `<select>` in the HUD (keyboard and screen readers behave the same in every engine)                                                                                                                                             |
| `ui/world/ResourceChanges`                 | The selected resource's change in `terraform plan` style                                                                                                                                                                               |
| `scripts/make-change-samples.mjs`          | Builds the two change samples from the originals, without running Terraform                                                                                                                                                            |

## Field diff

- Paths read like Terraform addresses: `tags.Environment`, `ingress[1].from_port`, `tags["kubernetes.io/role"]`.
- `null`, missing and empty containers all mean "no value". Creates and deletes list every field with a value;
  updates and replacements list only fields that differ.
- List elements are matched by value first (Terraform sets have no order), so removing one security group rule does
  not appear to change every rule after it. The rest pair up in order.
- A value marked sensitive on either side is hidden on both; only "changed" is reported. Secret-looking keys are hidden
  the same way. Containers shown as one value (a type change, or a value that becomes unknown) are sanitized with both
  masks first.
- `after_unknown` leaves become "(known after apply)". Fields on a `replace_paths` path get `forcesReplacement`.
- Order: fields that force the replacement, then ordinary changes, then values known only after apply.
- Caps: 200 fields per resource (the rest counted in `omitted`), 200 characters per value.

```ts
interface FieldChange {
  path: string;
  before?: string; // display text; undefined = no value
  after?: string; // undefined = no value, or unknown
  hidden?: 'sensitive' | 'secret'; // before/after then only hold a placeholder
  unknown?: boolean;
  forcesReplacement?: boolean;
}
interface ResourceChange {
  replaceOrder?: 'delete-first' | 'create-first';
  reason?: string; // Terraform action_reason
  fields: FieldChange[];
  omitted: number;
}
```

## Colours

| Change  | 3D tint   | Panel text (`--change-*`) | Symbol |
| ------- | --------- | ------------------------- | ------ |
| create  | `#22e06b` | `#4ade80`                 | `+`    |
| update  | `#ffd60a` | `#fde047`                 | `~`    |
| delete  | `#ff3b3b` | `#f87171`                 | `-`    |
| replace | `#ffffff` | `#ffffff`                 | `-/+`  |

Bright yellow sits near the pale peer ring (`#fde68a`) and the gold selection beacon (`#ffd479`). Shape keeps them
apart: a change tints the model body, a peer gets a dashed line and a ground ring, the selection gets a beacon.

## Samples

`node scripts/make-change-samples.mjs` reads `src/samples/single-az.plan.json` and `multi-region.plan.json` (made by
`terraform show -json`, creates only) and:

1. Turns every resource into a no-op whose `before` equals `after`, with plausible IDs and ARNs (types whose ID is
   their name keep no ID, because those names repeat across services and CloudWorld links matching IDs).
2. Applies each scenario: updates edit `after`; replacements get `["delete","create"]`, `replace_paths`,
   `action_reason` and the original create's `after_unknown`; deletions get `after: null` and a `delete_because_*`
   reason; new resources get a configuration block so their relationships appear.
3. Rebuilds `planned_values` (no deleted resources) and `prior_state` (no new ones), and writes minified JSON.

The Lambda function's `API_KEY` comes from a sensitive variable with a deliberately fake, low-entropy value, so the
tests can prove it never reaches the graph or the page and secret scanners do not flag it.

## Testing

- Unit: `diff.test.ts` (each action, both replacement orders, nested values, list matching, unknowns, sensitive values
  on either side, secret keys, caps), parser and graph tests, `changes.test.ts`, highlight and material tests, sample
  tests, `ChangeFilterSelect`, `ResourceChanges`, `GraphInspector` and `ModelLegend` component tests.
- E2E: `tests/e2e/changes.spec.ts` (tagged `@smoke`) on Chromium, Firefox and WebKit: tint counts per choice, fading,
  coloured legend and inspector, field diff, hidden API key, theme switch, both Regions, draw calls under 600.
