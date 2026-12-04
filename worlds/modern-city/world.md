---
id: modern-city
name: Modern City
status: built
reference_images:
  - docs/images/City-Theme.jpeg
ui_reference: docs/images/Game.png
---

# Modern City

A bright, vivid Los Angeles downtown on floating grass-and-earth slabs. Palm-lined boulevards run between
glass towers, Art Deco and mission-revival landmarks, painted murals and taco trucks, with freeways looping overhead.
Warm golden light, a clear blue sky and a coral-pink accent. Easy to read from above.

## Concept

Infrastructure as a living downtown. Regions are floating city slabs, AZs are blocks ringed by palm-lined avenues,
resources are buildings and street furniture. Building size tells you the machine size: an EC2 `t3.micro` is a
stucco low-rise with a mural, a `t3.small` an Art Deco loft, an `m5.large` a glass tower, a `2xlarge` the crowned
supertall of the skyline. Databases are big round landmarks (the Griffith-style dome for RDS, a tank refinery for
DynamoDB). Serverless is a food truck that only opens when invoked.

## Reference image notes

- `City-Theme.jpeg` (primary, copy this look):
  - Floating slab with a grass top and layered earth/brick cutaway edge, soft long shadow on a pale
    sky-blue background.
  - Towers in beige, sand, grey-blue and soft white stone with regular window grids, stepped setbacks,
    balconies, rooftop gardens and small rooftop units.
  - Round green trees and pink cherry-blossom trees along streets and the slab edge.
  - Asphalt roads with yellow centre lines, crosswalks, small cars, a delivery truck, street lamps.
  - A river channel crossed by a stone arch bridge, with tiny boats.
  - Clean low-poly look with soft ambient occlusion and gentle shading. No harsh outlines.
- `Game.png`: UI target only (card layout, dark panel). Not a 3D reference.

## Cinematic and visual inspiration

Models are original. These films and places are mood and silhouette references only, never copied artwork.

- **Downtown LA skyline:** the US Bank Tower and Wilshire Grand (Independence Day, Blade Runner 2049), the Aon Center and Pershing Square glass offices. Round and rectangular glass shafts with crowns, heliports and spires.
- **Art Deco and mission revival:** the Eastern Columbia Building, Los Angeles City Hall (Dragnet, Chinatown), Union Station (Blade Runner, Bugsy), Olvera Street. Turquoise terra-cotta, gold piers, clock towers, red barrel tile.
- **Freeways and bridges:** the Four Level Interchange (Heat, Drive) and the Sixth Street Viaduct over the LA River (Grease, Terminator 2). Ribbon arches and stacked ramps.
- **Civic landmarks:** Griffith Observatory and the Pantheon (databases), the Federal Reserve vault (KMS), the Port of Los Angeles (containers).
- **Street life:** the Kogi taco trucks and Chef (2014), the convertibles of La La Land, the pastel storefronts of The Grand Budapest Hotel, the murals of the Arts District, palms along every street.
- **Mood:** sunlit, optimistic and theatrical by day. The night preset borrows the neon of Blade Runner 2049 and the magic hour of La La Land.

## Globe view

Modern City opens in orbit around a bright blue Earth. The shared Natural Earth continent shape has deep Pacific-blue
oceans, sunlit sage-green land, pale ice caps and a cyan atmosphere. Pins mark the AWS Regions in the imported plan;
account-wide resources sit on a small solar-panel satellite. `us-east-1` and `us-west-2` are visible over North America.
The planet rotates slowly while the pin labels stay readable. Enter diorama to return to the LA downtown view.

## Palette

| Role              | Hex                             | Notes                                          |
| ----------------- | ------------------------------- | ---------------------------------------------- |
| sky / background  | `#a6d8f5`                       | clear blue with a warm horizon haze            |
| ground (dry lawn) | `#b7b074`                       | slab top, sun-baked sage                       |
| earth edge        | `#c8794a`                       | slab side layers, alternate with `#b9683f`     |
| road              | `#34363f`                       | with `#f2c94c` centre line                     |
| base (towers)     | `#e9dcc3`, `#cfd3dc`, `#f1dfc2` | stucco and concrete, mix per tower             |
| accent            | `#ff7f6e`                       | coral bougainvillea; region accents rotate hue |
| glow              | `#ffd479`                       | window and lamp light, used at dusk and night  |

## Lighting and atmosphere

- Default time: late morning. Warm key light from upper left, cool sky fill, soft shadows (long, light).
- Light distance haze at the slab edges. No heavy fog.
- Night variant (lighting preset, same models): deep navy sky, lit windows in warm yellow and cyan,
  lamp pools on roads, subtle bloom on emissive materials only. Inspired by the neon night city
  reference shared in chat. It is a preset of this world, not a separate world.
- Changes view glow: the default 0.16 by day; `changeGlow` 0.08 in the night preset, so lit towers keep their own
  colours under the tint.

## Camera

Isometric-style perspective, about 35 degrees elevation, 45 degrees yaw, framing the whole region slab.
Orbit limited to keep the slab visible. Zoom between whole-slab and street-level close-up.

## Ground and props

- Every district gets a ring avenue (asphalt, yellow lane dashes, white crosswalks), a pale sidewalk,
  globe street lamps and tall street palms. Colours live in `library.json` `streets`.
- Props from `library.json` `props`: convertibles on the avenues, taco carts on the sidewalks, and a juice shack
  or shop row on every empty lot. Placement is deterministic from the layout.
- Ambient actors from `library.json` `ambient`: coral electric taxis loop the lanes, colourful pedestrians and golden
  dogs wander the sidewalks, and white-and-coral gulls circle above the blocks by day. Seeded route phases and speeds
  make the movement feel unscripted while staying deterministic. Reduced motion freezes each actor in a static pose.
- Props and actors are decoration. They never represent AWS resources and are not selectable.

## Model style guide

- Built with the shared kit `worlds/_shared/blender/cw_kit.py`: Blender Z up, exported with `+Y up`, so
  models stand upright in three.js with no extra rotation.
- Three materials at most: `paint` (vertex colours), `glow` (warm windows `#ffd479`), `neon` (cyan
  `#5ff0e6`). Landmark meshes join per material. Actor meshes join per named part and material so the shared engine
  can instance and animate legs, wings, wheels and tails without skeletal clips.
- Budget: about 1,500 triangles per landmark, 3,000 for hero services. Draco compressed, under 40 KB each.
- 1 unit = 1 metre in Blender, footprint about 5.8 x 5.8, pivot at base centre. `library.json` scales
  landmarks by 0.42 so they fit a 3.2 m lot. Heights are measured at export and stored per model.
