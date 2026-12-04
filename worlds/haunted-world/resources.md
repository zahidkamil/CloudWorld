# AWS resource looks: Haunted World

Entry format: ``- `<key>` | model: `<file>.glb` | <status> | <how it looks>``. See `worlds/_template/resources.md`.
Style source: `docs/images/Haunted-Theme.jpeg`, pushed toward a lonely vampire estate where every house stands on its own.
Built by `worlds/haunted-world/blender/build_library.py` with the shared kit `worlds/_shared/blender/cw_kit.py`.
No model, file or layout is shared with another world.

## Structure

- `structure:region` | model: `region-gargoyle.glb` | built | A blue-grey stone pillar crowned by a crouching winged gargoyle with glowing orange eyes, guarding the edge of each region's floating estate. Inspired by the gargoyles of The Hunchback of Notre Dame and the gate statues of Castlevania.
- `structure:az` | model: `az-lamp-shrine.glb` | built | A tiny roadside shrine with a slate roof and a candle glowing inside, beside an iron post holding the district's hanging lantern. Inspired by the roadside shrines of Sleepy Hollow.
- `structure:vpc` | model: `vpc-wall-gate.glb` | built | The estate wall: crenellated blue stone blocks, two little watch turrets with witch-hat roofs, and a pointed archway lit by a hanging lantern. Inspired by the walls of Castle Dracula in Bram Stoker's Dracula (1992).
- `structure:subnet` | model: `subnet-graveyard.glb` | built | A frost-dusted graveyard yard: a cobble path between leaning rounded tombstones, a bare crooked tree and an iron lantern post. Inspired by the frosted graveyard of Corpse Bride.

## Families

- `family:compute` | model: `ec2-victorian-house.glb` | built | A tall purple-grey Victorian house in clapboard with a witch-hat corner turret, a widow's walk, a glowing bay window, a wrap-around porch, a round attic eye and a jack-o'-lantern on the step. Inspired by the Addams Family house and Disney's Haunted Mansion.
- `family:containers` | model: `containers-mausoleum-row.glb` | built | A row of three little stone mausoleums sharing one back wall, each with slate roof, corner piers, an arched door, a glowing grille and a candle. Inspired by the mausoleums of Sleepy Hollow and the Haunted Mansion graveyard.
- `family:serverless` | model: `lambda-wisp-lantern.glb` | built | An iron lantern floating above a stone plinth with a teal lightning-shaped flame inside and ghost wisps circling it. It flares when invoked and sleeps when idle. Inspired by the floating candles of Hogwarts' Great Hall and the will-o'-the-wisps of Pan's Labyrinth.
- `family:database` | model: `rds-moon-crypt.glb` | built | The moon crypt: a great round stone tower ringed with glowing teal oculi and pale buttresses, crenellated at the top, under a tall witch-hat slate roof with a teal beacon. Inspired by the moonlit towers of Castlevania and Dr Frankenstein's tower in the Hammer films.
- `family:storage` | model: `s3-pumpkin-cellar.glb` | built | A pumpkin cellar dug into a mossy mound: a stone entrance with a slate gable and glowing door, a giant jack-o'-lantern on top, pumpkins and barrels stacked outside. Inspired by the pumpkin patches of Sleepy Hollow and Tim Burton's Halloween Town.
- `family:gateway` | model: `igw-castle-gate.glb` | built | The great gatehouse: twin round towers with slate cones and arrow slits, a crenellated wall, a raised iron portcullis, blue heraldic banners and two burning torches. Inspired by Castle Dracula's gate in Nosferatu.
- `family:loadbalancer` | model: `lb-crossroads-gallows.glb` | built | A crossroads gallows: a dark timber post on a round stone base with three arms, each hanging an orange lantern, bone-white arrow signs pointing every way, and jack-o'-lanterns around it. Inspired by the crossroads of Sleepy Hollow and Hammer horror.
- `family:edge` | model: `edge-bell-tower.glb` | built | A chapel bell tower: blue stone, a glowing open belfry around a golden bell, a steep slate spire with four pinnacles and a teal light on the tip calling across the land. Inspired by the bell tower of Notre-Dame in The Hunchback of Notre Dame.
- `family:messaging` | model: `messaging-raven-tree.glb` | built | A twisted dead tree where black ravens perch on every branch holding glowing letters, with a little lit post box at its roots. Inspired by the ravens of Edgar Allan Poe's The Raven and the twisted tree of Sleepy Hollow.
- `family:security` | model: `kms-crypt-vault.glb` | built | A sealed crypt: stone walls with pale corner piers, a dark slate roof, an iron door carved with a glowing orange rune circle and a giant iron key hanging on a post. Inspired by the crypts of Crimson Peak and the tombs of the Hammer Dracula films.
- `family:monitoring` | model: `monitoring-angel-statue.glb` | built | A pale winged angel statue on a tall plinth holding up a glowing teal orb that watches the estate, with a teal inscription and candles at its feet. Inspired by the Weeping Angels of Doctor Who and the statues of Bloodborne's Yharnam.
- `family:generic` | model: `generic-tombstone.glb` | built | A great rounded tombstone on a stone step with a glowing orange rune circle and line, melting candles at its foot and a pumpkin beside it. Inspired by the headstones of Corpse Bride.

## EC2 by instance size

The renderer reads `instance_type` and picks a tier: nano and micro are tiny, small and medium are small,
large and xlarge are large, 2xlarge and up (or metal) are huge.

- `aws_instance` | model: `ec2-victorian-house.glb` | built | Default EC2 when the size is unknown: the tall Victorian house with a witch-hat turret, a widow's walk with iron rails, a glowing bay window, a wrap-around porch and a round attic eye. Inspired by the Addams Family house and Disney's Haunted Mansion.
- `aws_instance.tiny` | model: `ec2-crooked-cottage.glb` | built | nano and micro: a crooked little stone cottage with a sagging blue-slate roof and dormer, a weather vane, a bent chimney breathing teal ghost-smoke, shuttered windows glowing orange, a hanging rune sign, a lopsided pumpkin on the step and a spiked iron fence. Inspired by the cottages of Corpse Bride and Sleepy Hollow.
- `aws_instance.small` | model: `ec2-victorian-house.glb` | built | small and medium: the Victorian house in purple clapboard with a witch-hat turret, widow's walk, glowing bay window and a lightning rod, framed by dark cypress. Inspired by the Addams Family house and Disney's Haunted Mansion.
- `aws_instance.large` | model: `ec2-gated-manor.glb` | built | large and xlarge: a three-storey gated manor with two slate wings, buttresses, a central spire tower with a glowing rose window, a lit conservatory, clustered chimneys, griffins crouched on the gate pillars, a scrolled iron gate and an avenue of dark cypress. Inspired by Crimson Peak's Allerdale Hall and Rebecca's Manderley.
- `aws_instance.huge` | model: `ec2-dracula-castle.glb` | built | 2xlarge and up: Dracula's castle on a rocky crag. A lowered drawbridge, crenellated curtain walls, four witch-hat turrets joined to the keep by flying buttresses, a glowing rose window, parapet gargoyles, blood-red banners, a teal-lit spire and a swarm of bats circling the top. Its vampire lives alone. Inspired by Bram Stoker's Dracula (1992), Nosferatu and Castlevania.

## Key services

- `aws_s3_bucket` | model: `s3-pumpkin-cellar.glb` | built | The pumpkin cellar in its mossy mound: glowing door, a giant jack-o'-lantern on the roof, pumpkins and barrels piled outside. Objects go in, objects come out. Inspired by the pumpkin patches of Sleepy Hollow.
- `aws_db_instance` | model: `rds-moon-crypt.glb` | built | The round moon crypt tower: teal glowing oculi, crenellated rim, witch-hat slate roof and a candle-lit door. Big, round and impossible to miss. Inspired by the moonlit towers of Castlevania.
- `aws_dynamodb_table` | model: `dynamodb-cauldron-brewery.glb` | built | A witch's kitchen: three giant iron cauldrons bubbling teal over orange fires under a column of steam, a timber gantry with a hanging lantern and drying herbs and bones, a skull on a pole, an open glowing spell-book on a lectern and a tall stone chimney. Inspired by the witches' kitchen of Macbeth and Hocus Pocus.
- `aws_lambda_function` | model: `lambda-wisp-lantern.glb` | built | The floating spectral lantern: teal lightning flame, circling wisps and candles on the plinth. It flares when invoked. Inspired by the floating candles of Hogwarts' Great Hall.
- `aws_lb` | model: `lb-crossroads-gallows.glb` | built | The crossroads gallows: three hanging lanterns and bone-white arrow signs sending travellers to whichever house answers. Inspired by the crossroads of Sleepy Hollow.
- `aws_nat_gateway` | model: `nat-iron-gate.glb` | built | A heavy iron gate in a crenellated wall, swung outward between two slate-capped pillars, padlocked, under a teal one-way arrow. Leave, but never return uninvited. Inspired by the iron gates of Crimson Peak.
- `aws_internet_gateway` | model: `igw-castle-gate.glb` | built | The great gatehouse: twin round towers, raised portcullis, blue banners and torches. The only road from the estate to the outside world. Inspired by Castle Dracula's gate in Nosferatu.
- `aws_security_group` | model: `sg-spiked-fence.glb` | built | A ring of spiked iron posts with sagging chains and teal runes glowing on every other post, and a stone gate pillar with an orange lamp. Members stand inside. Inspired by the spiked fence of the reference image and the Addams Family cemetery railings.
- `aws_iam_role` | model: `iam-banner-standard.glb` | built | A heraldic standard: a stone pillar on round steps flying a long blue banner with a gold bar and a glowing teal crest, ringed by candles. It says who may enter. Inspired by the blue banner of the reference image and the heraldic standards of Bram Stoker's Dracula.
- `aws_kms_key` | model: `kms-crypt-vault.glb` | built | The sealed crypt: an iron door with a glowing orange rune circle, and a giant iron key hanging outside that no one may take. Inspired by the crypts of Crimson Peak.
- `aws_sqs_queue` | model: `messaging-raven-tree.glb` | built | The raven tree: ravens wait on the branches with glowing letters until someone collects them. Inspired by the ravens of Poe's The Raven.
- `aws_route53_zone` | model: `edge-bell-tower.glb` | built | The chapel bell tower: a glowing belfry and slate spire whose bell calls the estate's names across the land. Inspired by the bell tower of Notre-Dame.
- `aws_vpc` | model: `vpc-wall-gate.glb` | built | The estate wall: crenellated stone, two watch turrets and a lantern-lit archway. Inspired by the walls of Castle Dracula in Bram Stoker's Dracula.
- `aws_subnet` | model: `subnet-graveyard.glb` | built | The frosty graveyard yard: leaning tombstones, a crooked tree and a lantern post along a cobble path. Inspired by the frosted graveyard of Corpse Bride.
- `aws_route_table` | model: `signpost-crooked.glb` | built | A crooked wooden signpost with three bone-white arrow boards, a glowing lamp on top and a jack-o'-lantern at its foot. Inspired by the crooked signposts of Sleepy Hollow.
- `aws_route_table_association` | model: `candle-cluster.glb` | built | A cluster of melting cream candles on a dark stone, flames glowing orange. Small, everywhere, holding the estate together. Inspired by the candle-lit crypts of Bram Stoker's Dracula.
- `aws_lb_target_group_attachment` | model: `candle-cluster.glb` | built | The candle cluster: a small light that ties one house to the crossroads that sends it visitors. Inspired by the candle-lit crypts of Bram Stoker's Dracula.
- `aws_db_subnet_group` | model: `candle-cluster.glb` | built | The candle cluster: a small light that marks which yards the crypt may use. Inspired by the candle-lit crypts of Bram Stoker's Dracula.
- `aws_eip` | model: `lantern-post.glb` | built | An iron gallows post on a stone base with one hanging orange lantern. The light stays put wherever you move. Inspired by the gallows lanterns of Sleepy Hollow.
- `aws_lb_target_group` | model: `coffin-row.glb` | built | Three dark wooden coffins standing in a row with gold crosses, the middle lid ajar with light inside. The crossroads wakes whoever is ready. Inspired by the coffins of Nosferatu and the crypts of the Hammer Dracula films.

## Street props (decoration only, never resources)

- `prop:hearse` | model: `prop-hearse.glb` | built | A black horse-less hearse with glowing windows, red velvet curtains, iron spikes on the roof and two coach lamps, rolling along the cobbled lanes. Inspired by the hearse of The Addams Family and the funeral processions of Hammer horror.
- `prop:pumpkin-patch` | model: `prop-pumpkin-patch.glb` | built | A heap of pumpkins, two of them carved jack-o'-lanterns grinning orange, with a candle beside them on the frosty sidewalk. Inspired by the pumpkin patch of the reference image and The Nightmare Before Christmas.
- `prop:ghost` | model: `prop-ghost.glb` | built | A small teal ghost with dark eyes and a trailing wispy tail, floating along the sidewalk. Inspired by the ghost wisps of the reference image and Casper.
- `prop:graveyard` | model: `prop-graveyard.glb` | built | A little family graveyard behind a spiked iron fence: seven leaning tombstones, candles and two teal ghost wisps rising. Fills an empty lot. Inspired by the graveyard of Disney's Haunted Mansion.
- `prop:dead-tree` | model: `prop-dead-tree.glb` | built | A bare twisted tree with orange fairy lights on its branches and a teal ghost drifting at its roots. Fills an empty lot. Inspired by the Tree of the Dead in Sleepy Hollow.

## Ambient actors (decoration only, never resources)

The estate hosts an original ensemble of classic Halloween monsters. Their silhouettes borrow mood from gothic cinema,
but no film character is copied. Walkers keep to lanes, sidewalks and empty graveyard lots; bats and the witch fly above.

- `actor:zombie` | model: `actor-zombie.glb` | built | A friendly graveyard zombie in a torn indigo undertaker coat with moss-green skin, mismatched boots, one reaching arm and warm lantern eyes. It shambles through family plots and occasionally onto a cobbled lane, never gory. Inspired by the stark cemetery walkers of Night of the Living Dead and the playful crowd movement of Shaun of the Dead.
- `actor:bat` | model: `actor-bat.glb` | built | A broad-winged indigo bat with scalloped membranes, tall ears, a pointed tail and bright teal eyes, fluttering in erratic moonlit loops above every district. Inspired by the bat transformations of Dracula (1931), the castle swarms of Bram Stoker's Dracula (1992) and the silhouettes of Nosferatu.
- `actor:dracula` | model: `actor-dracula.glb` | built | An elegant original vampire lord in black evening clothes with a crimson-lined cape, high collar, gold medallion, pale face and ember eyes. He floats slowly along the frosty walks like the estate's host. Inspired by the formal silhouettes of Dracula (1931), Christopher Lee's Hammer Dracula films and Bram Stoker's Dracula (1992).
- `actor:vampire-countess` | model: `actor-vampire-countess.glb` | built | A moonlit vampire countess in a bell-shaped velvet gown with a winged indigo collar, silver hair, gold throat band and teal eyes, stalking the sidewalks with controlled steps. Inspired by the aristocratic vampires of The Fearless Vampire Killers, The Lost Boys and Interview with the Vampire.
- `actor:frankenstein-monster` | model: `actor-frankenstein-monster.glb` | built | A towering stitched laboratory creation with a square moss-green head, flat black hair, iron neck bolts, broad stone-dark coat, heavy boots and orange eyes. It lumbers down the lanes with huge deliberate strides. Inspired by the monumental silhouette of Frankenstein (1931) and the theatrical laboratory creature of Bride of Frankenstein.
- `actor:mummy` | model: `actor-mummy.glb` | built | An ancient figure layered in bone and frost-white linen wraps, arms held forward, a loose bandage trailing behind and a teal scarab glowing on its chest. It circles graveyard lots in an uneven shuffle. Inspired by the restrained wrapped silhouette and desert relics of The Mummy (1932).
- `actor:witch` | model: `actor-witch.glb` | built | A broom-riding indigo witch with a crooked slate hat, moonlit cape, sage face, wooden broom and a tiny orange lantern under its nose, gliding above the roofs. Inspired by the airborne silhouettes of Hocus Pocus, the witches of Macbeth and the warm nocturnal flights of Kiki's Delivery Service.
- `actor:skeleton` | model: `actor-skeleton.glb` | built | A moon-white stop-motion skeleton with round skull, orange eye sparks, visible spine, rib hoops, narrow pelvis and articulated bone limbs, skittering around tombstones. Inspired by Ray Harryhausen's skeleton army in Jason and the Argonauts and the dancing bones of classic Halloween animation.
- `actor:werewolf` | model: `actor-werewolf.glb` | built | A hunched moonlit werewolf with dark-brown fur, long muzzle, pointed ears, pale teeth, amber eyes, powerful clawed arms and a sweeping tail, trotting the sidewalks. Inspired by the shadowy transformation poses of The Wolf Man (1941) and An American Werewolf in London.

## Ambient terrain (decoration only, never resources)

These fill the open ground between districts so no slab looks bare. They are chosen by the `fill` block in `library.json`:
`open` for the inner ground, `edge` for the slab border, and `any` for both.

- `fill:graveyard` | model: `fill-graveyard.glb` | built | A family graveyard: seven leaning headstones of different heights, a pale Celtic cross, a spiked iron fence, melting candles and two teal wisps rising from the grass. Inspired by the graveyard of Disney's Haunted Mansion and the headstones of Corpse Bride.
- `fill:mausoleum` | model: `fill-mausoleum.glb` | built | A moss-stained mausoleum: four stone columns, a slate gabled roof, a glowing door with teal runes above it, candle urns either side and moss creeping over one corner. Inspired by the crypts of Bram Stoker's Dracula (1992) and Crimson Peak.
- `fill:cypress` | model: `fill-cypress.glb` | built | A stand of five dark cypress of different heights around a mossy clearing, with a lantern burning among the trunks and one pale wisp drifting above. Inspired by the cypress avenue of Rebecca's Manderley and the moonlit forests of Sleepy Hollow.
- `fill:dead-grove` | model: `fill-dead-grove.glb` | built | Two twisted dead trees strung with orange fairy lights, with a teal ghost drifting between them on bare earth. Inspired by the Tree of the Dead in Sleepy Hollow and the twisted trees of The Nightmare Before Christmas.
- `fill:chapel` | model: `fill-chapel.glb` | built | A ruined chapel: a broken back wall with one glowing pointed window, fallen stone, a buttress, two candles and a teal rune circle on the cobbles. Inspired by the ruined abbey of Hammer's Dracula films and the broken cathedrals of Bloodborne.
- `fill:pumpkin-cart` | model: `fill-pumpkin-cart.glb` | built | A farmer's wagon heaped with pumpkins, two of them carved and glowing, beside a hanging orange lantern on an iron post. Inspired by the pumpkin cart of the reference image and the harvest wagons of The Nightmare Before Christmas.
- `fill:thorn-hedge` | model: `fill-thorn-hedge.glb` | built | A thorn hedge curving round a stone urn of orange fire: black-green bushes with iron-sharp thorns and tiny glowing teal roses. Inspired by the briar hedge of Sleeping Beauty's Maleficent castle and the garden of Crimson Peak.
- `fill:castle-ridge` | model: `fill-castle-ridge.glb` | built | A distant castle for the slab edge: a jagged rock crag, a crenellated keep, three witch-hat towers, a slate spire and a few lit windows. Inspired by Castle Dracula on its crag in Bram Stoker's Dracula (1992) and Nosferatu.
