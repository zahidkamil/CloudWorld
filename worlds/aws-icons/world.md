---
id: aws-icons
name: AWS Icons
status: in-progress
brief: A bright, clean diorama where every resource is the official AWS Architecture Icon, extruded into a standing 3D tile on a dark plinth.
---

# AWS Icons

Infrastructure as the diagram you already know. Each Terraform resource is its official AWS Architecture Icon
(category-coloured tile with the white glyph), extruded and standing on a squid-ink plinth. Structure pieces
(Region, AZ, VPC, subnet) use the matching AWS group icons.

## Concept

Icons are never redrawn or recoloured: the tile colour and glyph come straight from the AWS icon package
(`third_party/aws-icons/`, gitignored). `scripts/build-aws-icon-models.mjs` extrudes them into GLBs and writes
`public/worlds/aws-icons/library.json` and `resources.md`. Several resource types share a service icon.

## Palette

| Role    | Hex       | Notes                                      |
| ------- | --------- | ------------------------------------------ |
| ground  | `#3d4b66` | dark slate paving                          |
| earth   | `#1a2332` | slab edge                                  |
| plinth  | `#232f3e` | AWS squid ink                              |
| accent  | `#ff9900` | AWS orange, selection and highlights       |

## Notes

- No ambient actors, props or fill: the icons are the scene.
- AWS Architecture Icons are AWS trademarks. Keep them unmodified (no recolouring, cropping or distortion).
  See https://aws.amazon.com/architecture/icons/ for the usage terms. Only derived GLBs are committed.
- Size tiers of `aws_instance` reuse the EC2 model at different scales.
