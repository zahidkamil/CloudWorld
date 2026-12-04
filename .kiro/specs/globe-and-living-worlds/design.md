# Design: Globe and Living Worlds

## Views

```mermaid
stateDiagram-v2
    [*] --> World
    World --> WorldMap: World map button
    WorldMap --> World: Back to world
```

- **World (default):** the flat diorama with every Region island, every AZ district and the Global hub together, the sky and ambient life.
- **World map:** the planet, one pin per Region, an AZ ring around each pin, the Global satellite, and Region and AZ link arcs.
- Switching changes nothing about the graph, layout or selection.

## Modules

| Module                        | Role                                                                                                                                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/geo`                  | Pure: the 34 commercial AWS Regions (AWS Regions docs) plus GovCloud and China with city coordinates, prefix fallback for unknown Regions, AZ ring, `latLonToVector` (matches three.js UVs), slerp, arcs, `poseOver`, `flightAt` |
| `engine/places`               | Pure: `placeLinks(graph, layout)` aggregation of cross-AZ and cross-Region edges                                                                                                                                                 |
| `engine/render/ResourceLabel` | Constant screen size labels                                                                                                                                                                                                      |
| `themes/kits/globe`           | Land-mask planet shader, atmosphere, stars, pins, satellite, link arcs                                                                                                                                                           |
| `themes/kits/sky`             | Per-world sky dome from `library.sky`                                                                                                                                                                                            |
| `themes/kits/ambient`         | Actor paths (extends the street planner) and instanced animation                                                                                                                                                                 |
| `ui/world/PlaceBar`           | Previous, Next, Back to orbit, place name                                                                                                                                                                                        |
| `public/globe/land-mask.png`  | Shared land shape from Natural Earth 110m (public domain), baked by `npm run bake:land-mask`: 2048x1024 equirectangular grayscale, white = land, matching three.js `SphereGeometry` UVs                                          |

The layout, graph and findings never read the theme. Dioramas stay flat; the camera moves to the place and the globe
fades out as the sky fades in.

## library.json additions

```json
{
  "globe": {
    "ocean": "#2f6fe0",
    "land": "#6fbf5f",
    "coast": "#bfe9ff",
    "ice": "#ffffff",
    "atmosphere": "#9fd4ff",
    "stars": "#ffffff",
    "spin": 0.02
  },
  "sky": {
    "top": "#4aa3ff",
    "horizon": "#cfeaff",
    "sun": { "color": "#fff1d6", "size": 1.0 },
    "clouds": 0.5
  },
  "ambient": {
    "actors": [
      {
        "file": "models/actor-pedestrian.glb",
        "kind": "walker",
        "placement": "sidewalk",
        "perDistrict": 6,
        "speed": 0.5,
        "scale": 0.3,
        "when": "always"
      },
      {
        "file": "models/actor-bird.glb",
        "kind": "flyer",
        "placement": "sky",
        "perDistrict": 4,
        "speed": 1.2,
        "scale": 0.3,
        "when": "always"
      }
    ]
  }
}
```

`nightScene` stays optional. `when` is `always`, or `day` / `night` only for worlds that define `nightScene`.

## Actor models

- Authored with the shared Blender kit. Named parts (`body`, `legL`, `legR`, `wingL`, `wingR`, `tail`), joined per part and material
  (the kit exports part-joined GLBs for actors).
- Each part is one instanced mesh, animated on a shared clock (leg swing, wheel spin, wing flap, tail wiggle, sway).
- Walkers loop sidewalks, vehicles loop traffic lanes, flyers orbit above districts, and swimmers loop in a water volume.
- Per-world behaviour tables: speed, gait, density, wander. City people stride, pets trot and cars roll. Haunted
  zombies and mummies shamble, Dracula floats, vampires stalk, Frankenstein's monster lumbers, skeletons skitter,
  werewolves trot, bats flutter erratically and the witch glides.

## Connections

`placeLinks` groups every edge whose endpoints lie in different places into one link per pair, with a count and
relationship kinds (network, dependency, data). The World map draws Region-to-Region arcs and AZ-to-AZ arcs inside a Region.
Thickness follows the count. Selecting a resource lights up its own arcs.

## Risks

- The globe is a separate canvas scene, so toggling must not reset selection or reload models. Keep the diorama mounted state in the stores.
- All-labels at constant size can pile up. Show them only near the camera; hover and selected always show.
- Draw calls: instance every actor part and every arc batch. Keep the 600 cap in `world3d.spec.ts`.
