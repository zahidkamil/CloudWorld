import { z } from 'zod';
import type { ResourceFamily } from '@/engine/registry/registry';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const modelFile = z.string().regex(/^models\/[a-z0-9]+(?:-[a-z0-9]+)*\.glb$/);

const modelSchema = z.object({
  file: modelFile,
  scale: z.number().positive().max(4),
  yOffset: z.number().min(-10).max(10),
  /** Measured model height in world units after scaling. Labels and the selection beacon sit above it. */
  height: z.number().positive().max(40).optional(),
});

/** Colours and lights for the shared renderer. Mirrors `ScenePalette` in engine/render/palette.ts. */
const sceneSchema = z.object({
  background: hex,
  ground: hex,
  earth: hex,
  base: hex,
  roof: hex,
  accent: hex,
  glow: hex,
  skyLight: hex,
  groundLight: hex,
  keyLight: hex,
  keyIntensity: z.number().min(0).max(8),
  fillIntensity: z.number().min(0).max(8),
  /** Rim trees: round blossom crowns, pines, or `none` for worlds with no scenery (such as AWS Icons). */
  decor: z.enum(['blossom', 'pine', 'none']),
  /** Fog density multiplier: 1 is the default distance fog, higher is thicker. */
  fog: z.number().min(0.2).max(4).optional(),
  /** Changes view tint glow (default 0.16). Lower it for dark scenes such as night worlds. */
  changeGlow: z.number().min(0).max(0.4).optional(),
});

/** Street dressing drawn around every district: a ring road, sidewalks, lamps and optional trees. */
const streetsSchema = z.object({
  road: hex,
  sidewalk: hex,
  /** Lane paint. Omit for unmarked lanes such as cobblestone. */
  marking: hex.optional(),
  crosswalk: hex.optional(),
  lampPost: hex,
  lampGlow: hex,
  /** Soft glowing discs under each lamp, for dark worlds. */
  lightPools: z.boolean().optional(),
  /** Street tree crowns. Omit for no trees. */
  tree: hex.optional(),
  trunk: hex.optional(),
  /** Street tree shape: round leafy crowns (default) or tall palms with a flat frond crown. */
  treeStyle: z.enum(['round', 'palm']).optional(),
});

/** A decorative model repeated across districts. Props never represent resources and are not selectable. */
const globeSchema = z.object({
  /** Empty space around the planet. */
  space: hex,
  ocean: hex,
  land: hex,
  /** Thin illuminated coast, sampled from the shared Natural Earth mask. */
  coast: hex,
  ice: hex,
  atmosphere: hex,
  stars: hex,
  /** Slow degrees per second while the player is in orbit. */
  spin: z.number().min(-5).max(5),
});

const skyDirection = z.tuple([
  z.number().min(-1).max(1),
  z.number().min(-1).max(1),
  z.number().min(-1).max(1),
]);
const celestialSchema = z.object({
  color: hex,
  halo: hex,
  size: z.number().min(0.5).max(12),
  direction: skyDirection,
});

/** Fixed atmosphere for a world diorama. `nightSky` is optional and only accompanies an optional nightScene. */
const skySchema = z.object({
  top: hex,
  horizon: hex,
  bottom: hex,
  sun: celestialSchema.optional(),
  moon: celestialSchema.optional(),
  clouds: z
    .object({
      color: hex,
      count: z.number().int().min(0).max(24),
      opacity: z.number().min(0).max(1),
      speed: z.number().min(0).max(2),
    })
    .optional(),
  stars: z
    .object({
      color: hex,
      count: z.number().int().min(0).max(1200),
      size: z.number().min(0.02).max(0.5),
      opacity: z.number().min(0).max(1),
    })
    .optional(),
  mist: z.object({ color: hex, opacity: z.number().min(0).max(0.5) }).optional(),
});

const propSchema = z.object({
  file: modelFile,
  placement: z.enum(['road', 'sidewalk', 'lot']),
  perDistrict: z.number().int().min(0).max(8),
  scale: z.number().positive().max(4),
});

const actorKindSchema = z.enum(['walker', 'vehicle', 'flyer', 'swimmer']);
const actorPlacementSchema = z.enum(['sidewalk', 'lane', 'lot', 'sky', 'water']);
const actorMotionSchema = z.enum([
  'stride',
  'cruise',
  'trot',
  'glide',
  'shamble',
  'stalk',
  'lumber',
  'skitter',
  'flutter',
  'float',
  'swim',
]);
const actorSchema = z
  .object({
    file: modelFile,
    kind: actorKindSchema,
    placement: actorPlacementSchema,
    perDistrict: z.number().int().min(0).max(12),
    /** World units per second along the actor's route. */
    speed: z.number().positive().max(6),
    scale: z.number().positive().max(4),
    when: z.enum(['always', 'day', 'night']).default('always'),
    motion: actorMotionSchema.optional(),
    /** Seeded lateral path variation. Zero follows the route exactly; one is the strongest safe wander. */
    wander: z.number().min(0).max(1).default(0),
  })
  .superRefine((actor, context) => {
    const allowedPlacements: Record<
      z.infer<typeof actorKindSchema>,
      z.infer<typeof actorPlacementSchema>[]
    > = {
      walker: ['sidewalk', 'lane', 'lot'],
      vehicle: ['lane'],
      flyer: ['sky'],
      swimmer: ['water'],
    };
    const allowedMotions: Record<z.infer<typeof actorKindSchema>, z.infer<typeof actorMotionSchema>[]> = {
      walker: ['stride', 'trot', 'shamble', 'stalk', 'lumber', 'skitter', 'float'],
      vehicle: ['cruise'],
      flyer: ['glide', 'flutter', 'float'],
      swimmer: ['swim', 'glide'],
    };
    if (!allowedPlacements[actor.kind].includes(actor.placement)) {
      context.addIssue({
        code: 'custom',
        path: ['placement'],
        message: `${actor.kind} actors cannot use ${actor.placement} placement`,
      });
    }
    if (actor.motion && !allowedMotions[actor.kind].includes(actor.motion)) {
      context.addIssue({
        code: 'custom',
        path: ['motion'],
        message: `${actor.kind} actors cannot use ${actor.motion} motion`,
      });
    }
  });

const ambientSchema = z.object({ actors: z.array(actorSchema).min(1).max(16) });

/**
 * Ambient terrain: how a world fills the empty ground between districts so no slab looks bare. Decorative only: fill is
 * never selectable, never overlaps a district, and is placed deterministically from the layout (see themes/kits/fill).
 */
const fillItemSchema = z.object({
  file: modelFile,
  /** `edge` hugs the slab border (skylines, forests), `open` is the inner ground, `any` may use both. */
  zone: z.enum(['edge', 'open', 'any']),
  /** Relative chance of being picked among the items of the same zone. */
  weight: z.number().positive().max(20),
  scale: z.number().positive().max(4),
});

const fillSchema = z.object({
  /** Boulevards, lanes or cobbled paths that link the districts of an island. */
  path: z.object({ color: hex, width: z.number().min(0.3).max(2.5) }).optional(),
  /** Share of free ground cells that receive an item, 0 to 1. */
  density: z.object({ edge: z.number().min(0).max(1), open: z.number().min(0).max(1) }),
  items: z.array(fillItemSchema).min(1).max(16),
});

export const worldLibrarySchema = z.object({
  version: z.literal(1),
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1),
  referenceImages: z.array(z.string()).optional(),
  palette: z.object({
    sky: hex,
    ground: hex,
    earth: hex,
    base: hex,
    roof: hex,
    accent: hex,
    glow: hex,
  }),
  scene: sceneSchema.optional(),
  /** Per-world planet colours. The continent shape is the shared public-domain Natural Earth mask. */
  globe: globeSchema.optional(),
  /** Fixed diorama sky. Built worlds must provide one; validation enforces it. */
  sky: skySchema.optional(),
  /** Optional alternative lighting and matching sky (the HUD toggle only appears when nightScene exists). */
  nightScene: sceneSchema.optional(),
  nightSky: skySchema.optional(),
  streets: streetsSchema.optional(),
  lighting: z.object({ preset: z.string() }).passthrough(),
  camera: z.object({
    elevation: z.number(),
    yaw: z.number(),
    minDistance: z.number(),
    maxDistance: z.number(),
  }),
  models: z.record(z.string(), modelSchema),
  props: z.array(propSchema).max(12).optional(),
  /** Decorative per-world Blender actors animated by the shared ambient-life engine. */
  ambient: ambientSchema.optional(),
  fill: fillSchema.optional(),
  preview: z.string().optional(),
});

export type WorldLibrary = z.infer<typeof worldLibrarySchema>;
export type LibraryModel = z.infer<typeof modelSchema>;
export type LibraryScene = z.infer<typeof sceneSchema>;
export type LibraryGlobe = z.infer<typeof globeSchema>;
export type LibrarySky = z.infer<typeof skySchema>;
export type LibraryStreets = z.infer<typeof streetsSchema>;
export type LibraryProp = z.infer<typeof propSchema>;
export type LibraryActor = z.infer<typeof actorSchema>;
export type LibraryActorKind = z.infer<typeof actorKindSchema>;
export type LibraryActorPlacement = z.infer<typeof actorPlacementSchema>;
export type LibraryActorMotion = z.infer<typeof actorMotionSchema>;
export type LibraryFill = z.infer<typeof fillSchema>;
export type LibraryFillItem = z.infer<typeof fillItemSchema>;

export type SizeTier = 'tiny' | 'small' | 'large' | 'huge';

/**
 * Maps an EC2-style size (`t3.micro`, `m5.2xlarge`, `db.r6g.large`) to a building size tier:
 * nano and micro are tiny, small and medium are small, large and xlarge are large, 2xlarge and up (or metal) are huge.
 */
export function sizeTierOf(instanceType: unknown): SizeTier | undefined {
  if (typeof instanceType !== 'string') return undefined;
  const size = instanceType.toLowerCase().split('.').pop() ?? '';
  if (size === 'nano' || size === 'micro') return 'tiny';
  if (size === 'small' || size === 'medium') return 'small';
  if (size === 'large' || size === 'xlarge') return 'large';
  if (/^\d+xlarge$/.test(size) || size.startsWith('metal')) return 'huge';
  return undefined;
}

/**
 * Resolves sized type (`aws_instance.large`) -> exact Terraform type -> family model -> generic model.
 * File URLs always use Vite's GitHub Pages base path, never a hard-coded leading slash.
 */
export function resolveLibraryModel(
  library: WorldLibrary | null,
  resourceType: string,
  family: ResourceFamily,
  attributes: Record<string, unknown> = {},
): (LibraryModel & { url: string }) | null {
  if (!library) return null;
  const tier = sizeTierOf(attributes.instance_type ?? attributes.instance_class);
  const model =
    (tier ? library.models[`${resourceType}.${tier}`] : undefined) ??
    library.models[resourceType] ??
    library.models[`family:${family}`] ??
    library.models['family:generic'];
  return model ? { ...model, url: `${import.meta.env.BASE_URL}worlds/${library.id}/${model.file}` } : null;
}

/** URL of a library file such as a prop model. */
export function libraryAssetUrl(library: WorldLibrary, file: string): string {
  return `${import.meta.env.BASE_URL}worlds/${library.id}/${file}`;
}

/** Small safe loader for world manifests served from public/worlds/. Invalid or unavailable libraries fall back to procedural landmarks. */
export async function loadWorldLibrary(
  id: string,
  fetcher: typeof fetch = fetch,
): Promise<WorldLibrary | null> {
  try {
    const response = await fetcher(`${import.meta.env.BASE_URL}worlds/${id}/library.json`);
    if (!response.ok) return null;
    const parsed = worldLibrarySchema.safeParse(await response.json());
    return parsed.success && parsed.data.id === id ? parsed.data : null;
  } catch {
    return null;
  }
}
