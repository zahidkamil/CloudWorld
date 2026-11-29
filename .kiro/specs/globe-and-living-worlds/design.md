# Design: Globe and Living Worlds

## Views and camera

```mermaid
stateDiagram-v2
    [*] --> Orbit
    Orbit --> Region: zoom in / pick pin
    Region --> Local: pick AZ / Next
    Local --> Region: zoom out / Back
    Region --> Orbit: zoom out / Back to orbit
```

- **Orbit:** planet, region pins, Global satellite, region-to-region links.
- **Region:** the camera near a region pin, AZ markers around it, AZ-to-AZ links.
- **Local:** one district diorama (flat layout from `layoutGraph`), sky dome, ambient life.
- Flights use eased great-circle slerp plus distance. Reduced motion jump-cuts.

## Modules

| Module                        | Role                                                                                                                                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/geo`                  | Pure: the 34 commercial AWS Regions (AWS Regions docs) plus GovCloud and China with city coordinates, prefix fallback for unknown Regions, AZ ring, `latLonToVector` (matches three.js UVs), slerp, arcs, `poseOver`, `flightAt` |
| `engine/places`               | Pure: `places(layout)` ordering, `placeOf(resourceId)`, `placeLinks(graph, layout)` aggregation                                                                                                                                  |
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
- Each part is one instanced mesh, animated on a shared clock (leg swing, wing flap, tail wiggle, sway).
- Walkers loop sidewalks and lanes (extending `streetPlan`). Flyers orbit above districts. Swimmers loop in a water volume.
- Per-world behaviour tables: speed, gait, density, wander. City people stride, Haunted zombies shamble, bats flap erratically.

## Connections

`placeLinks` groups every edge whose endpoints lie in different places into one link per pair, with a count and
relationship kinds (network, dependency, data). Orbit draws region-to-region arcs, Region draws AZ-to-AZ arcs. Thickness
follows the count. Selection lights up the arcs of the selected resource at every level.

## Risks

- The camera rig is the riskiest piece (three states plus selection flights). Build it behind pure pose maths with tests.
- All-labels at constant size can pile up. Show them only near the camera; hover and selected always show.
- Draw calls: instance every actor part and every arc batch. Keep the 600 cap in `world3d.spec.ts`.
