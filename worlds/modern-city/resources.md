# AWS resource looks: Modern City

Entry format: ``- `<key>` | model: `<file>.glb` | <status> | <how it looks>``. See `worlds/_template/resources.md`.
Style source: `docs/images/City-Theme.jpeg`, pushed toward a sunlit Los Angeles downtown: glass towers beside Art Deco and
mission-revival landmarks, freeways, palms and murals.
Built by `worlds/modern-city/blender/build_library.py` with the shared kit `worlds/_shared/blender/cw_kit.py`.

## Structure

- `structure:region` | model: `region-island.glb` | built | A granite obelisk monument on a stepped plinth with a gold cap and four little lamps, standing at the edge of each region's floating island like a city founding stone. Inspired by the obelisks of Washington DC and Cleopatra's Needle in Central Park.
- `structure:az` | model: `az-district.glb` | built | A neighbourhood corner: a blue US mailbox beside a green lamp post carrying a district street sign. Each AZ block is ringed by its own avenue and palm-lined sidewalk. Inspired by the corner mailboxes and street-sign poles in every Los Angeles film.
- `structure:vpc` | model: `vpc-boundary.glb` | built | The district gateway: two terracotta stucco pylons with stone caps and glowing globe lamps, joined by a steel lintel with a cyan neon welcome sign. Inspired by the symmetrical, pastel entrances of Wes Anderson's The Grand Budapest Hotel and the mission arches of Olvera Street.
- `structure:subnet` | model: `subnet-lot.glb` | built | A downtown pocket park in the shade of palms: a paved plaza around a round stone planter, grass beds, two slatted benches and a warm street lamp. Inspired by Pershing Square and the small plazas along Grand Avenue.

## Families

- `family:compute` | model: `ec2-deco-loft.glb` | built | A turquoise Art Deco loft tower with gold piers, glowing floor bands, a clock tower under a gold pyramid, a vertical neon blade sign and palms at the corners. Inspired by the Eastern Columbia Building and the Broadway movie palaces of Downtown LA.
- `family:containers` | model: `containers-port.glb` | built | A container terminal: stacks of orange, blue, green, red and yellow shipping boxes on a concrete apron under a yellow gantry crane with a red beam and cyan warning lights. Inspired by the Port of Los Angeles and the docks of On the Waterfront.
- `family:serverless` | model: `lambda-food-truck.glb` | built | A white food truck with a teal cab, glowing serving hatch, red awning and a neon lightning bolt on the roof; little sidewalk tables with yellow umbrellas. It opens when invoked and is gone when idle. Inspired by the Kogi taco trucks of LA and the food truck of Chef (2014).
- `family:database` | model: `rds-dome.glb` | built | A data observatory: a colonnaded rotunda of sixteen white columns with statues on the balustrade, a grand stair, a great copper-green dome with gilded ribs, a glowing drum band, corner lamps and a cyan oculus beacon. Inspired by Griffith Observatory, the Pantheon and the US Capitol rotunda.
- `family:storage` | model: `s3-warehouse.glb` | built | A brick warehouse in the Arts District with a slate gable roof, arched lit windows, steel loading doors, stacked shipping containers and a huge painted mural down its side wall. Inspired by the Arts District warehouses of Los Angeles and Once Upon a Time in America.
- `family:gateway` | model: `igw-ribbon-bridge.glb` | built | The Sixth Street Viaduct over the LA River: a long white deck with a neon edge, carried by pairs of leaning concrete ribbon arches that cross above the road, with lamp posts and the blue river channel below. Inspired by the Sixth Street Viaduct of Grease and Terminator 2.
- `family:loadbalancer` | model: `lb-interchange.glb` | built | The Four Level Interchange: freeways cross at three heights above a round ramp, small cars stream every way under a green overhead sign gantry with glowing destinations. Inspired by the freeway stack of Heat and Drive.
- `family:edge` | model: `edge-broadcast-tower.glb` | built | A red-and-white lattice broadcast tower rising from a brick base, two white dishes aimed outward and a blinking aircraft light. Sends content to the world. Inspired by the broadcast masts of the Mount Wilson skyline and the Bat-Signal searchlights of Gotham.
- `family:messaging` | model: `messaging-subway.glb` | built | A Metro station portal: red railings, stairs sinking below the street, twin red globe lamps, and a newsstand with a red awning. Messages ride the trains below. Inspired by the Metro Red Line stations of Speed and The Italian Job.
- `family:security` | model: `kms-bank-vault.glb` | built | A granite reserve bank with banded rustication, four white columns, and a gleaming round steel vault door with a glowing rim and gold locking bolts. Inspired by the Federal Reserve gold vault in Die Hard with a Vengeance and the bank heist of Heat.
- `family:monitoring` | model: `monitoring-union-station.glb` | built | Union Station: a long mission-revival arcade with a red barrel-tile roof and a slim clock tower whose four glowing faces watch the whole district, palms and a neon sign. Inspired by Union Station in Blade Runner and Bugsy.
- `family:generic` | model: `generic-taqueria.glb` | built | A corner taqueria: cream stucco, a terracotta cap, a big painted mural, a striped turquoise and white awning, a glowing TACOS sign, bright sidewalk umbrellas and a palm. Inspired by the taco stands of Boyle Heights and Do the Right Thing's neighbourhood.

## EC2 by instance size

The renderer reads `instance_type` and picks a tier: nano and micro are tiny, small and medium are small,
large and xlarge are large, 2xlarge and up (or metal) are huge.

- `aws_instance` | model: `ec2-deco-loft.glb` | built | Default EC2 when the size is unknown: the turquoise Art Deco loft with gold piers, floor bands and a gold-capped clock tower. Inspired by the Eastern Columbia Building.
- `aws_instance.tiny` | model: `ec2-stucco-lowrise.glb` | built | nano and micro: a two-storey cream stucco block with a terracotta barrel-tile roof, arched windows, a wrought-iron balcony with magenta bougainvillea, a mural down the side wall, a neon blade sign, a rooftop water tank and a palm out front. Inspired by Olvera Street and the neighbourhood of Chinatown (1974).
- `aws_instance.small` | model: `ec2-deco-loft.glb` | built | small and medium: the turquoise Art Deco loft: glazed terra-cotta, gold fins, glowing floor bands, a clock tower with a gold pyramid cap and a vertical neon blade sign. Inspired by the Eastern Columbia Building and the Broadway movie palaces.
- `aws_instance.large` | model: `ec2-glass-tower.glb` | built | large and xlarge: a blue curtain-wall tower on a parking-garage podium with a palm plaza, steel mullions, a glowing band on every floor, neon corner strips, a stepped crown with a heliport and an antenna. Inspired by the Aon Center and the glass offices around Pershing Square.
- `aws_instance.huge` | model: `ec2-crown-tower.glb` | built | 2xlarge and up: a round glass supertall tapering to a stepped crown lit by glowing rings, a helipad on top and a tall spire. The tallest thing in the skyline. Inspired by the US Bank Tower and the Wilshire Grand, as in Independence Day and Blade Runner 2049.

## Key services

- `aws_s3_bucket` | model: `s3-warehouse.glb` | built | The Arts District warehouse: brick, slate gable roof, arched lit windows, loading doors, stacked containers and a painted mural. Objects go in, objects come out. Inspired by the Arts District warehouses.
- `aws_db_instance` | model: `rds-dome.glb` | built | The copper-domed data observatory: sixteen white columns, gilded dome ribs, corner lamps and a cyan lantern beacon. Big, round and impossible to miss. Inspired by Griffith Observatory and the Pantheon.
- `aws_dynamodb_table` | model: `dynamodb-refinery.glb` | built | A data refinery: three tall white storage tanks with domed tops, cyan glowing rings and caged ladders, a steel catwalk and pipe bridge, a brick pump house with a saw-tooth roof, a red-and-white smokestack and a flare stack that never stops burning. Inspired by the oil fields and refineries of Chinatown and the flaming towers of Blade Runner's opening shot.
- `aws_lambda_function` | model: `lambda-food-truck.glb` | built | The pop-up food truck: white body, teal cab, glowing serving hatch, red awning, neon lightning bolt on the roof and sidewalk tables with yellow umbrellas. Inspired by the Kogi taco trucks of LA.
- `aws_lb` | model: `lb-interchange.glb` | built | The Four Level Interchange: three freeway levels over a round ramp, cars streaming every way, a green sign gantry with glowing destinations. Inspired by the freeway stack of Heat and Drive.
- `aws_nat_gateway` | model: `nat-tollbooth.glb` | built | A toll plaza: three white booths with lit windows and red-and-white barrier arms under a yellow canopy with a neon sign. Private traffic leaves; nothing comes in uninvited. Inspired by the toll plazas and checkpoints of Escape from New York.
- `aws_internet_gateway` | model: `igw-ribbon-bridge.glb` | built | The Sixth Street Viaduct: a white deck on leaning concrete ribbon arches over the LA River, carrying traffic to the internet. Inspired by the Sixth Street Viaduct of Terminator 2.
- `aws_security_group` | model: `sg-checkpoint.glb` | built | A checkpoint ring of fourteen yellow-and-black bollards linked by a steel chain, with a white guard booth, a lit window and a blue beacon on its roof. Inspired by the LAPD barricades of Training Day and L.A. Confidential.
- `aws_iam_role` | model: `iam-city-hall.glb` | built | Los Angeles City Hall: a pale Art Deco block with a columned arcade, a tall stepped tower and a gold pyramid cap that glows at night, flags on the steps and palms either side. It decides who may act. Inspired by City Hall in Dragnet and Chinatown.
- `aws_kms_key` | model: `kms-bank-vault.glb` | built | The granite reserve bank: columns, a round steel vault door with a glowing rim and gold bolts, and a neon sign over the entrance. The keys never leave. Inspired by the Federal Reserve vault of Die Hard with a Vengeance.
- `aws_sqs_queue` | model: `messaging-subway.glb` | built | The Metro station portal: stairs down, red railings and globe lamps, a newsstand. Messages wait on the platform until a train takes them. Inspired by the Metro Red Line of Speed.
- `aws_route53_zone` | model: `edge-broadcast-tower.glb` | built | The red-and-white lattice broadcast tower with two dishes and an aircraft light, announcing the city's names to the world. Inspired by the Mount Wilson broadcast masts.
- `aws_vpc` | model: `vpc-boundary.glb` | built | The district gateway arch: terracotta pylons, globe lamps and a cyan neon welcome sign over the avenue. Inspired by the mission arches of Olvera Street.
- `aws_subnet` | model: `subnet-lot.glb` | built | The palm-shaded pocket park: paved plaza, round planter, grass beds, benches and a lamp. Each subnet is a little public square in its block. Inspired by Pershing Square.
- `aws_route_table` | model: `street-sign.glb` | built | A corner signal mast: black pole, crossed green street-name signs and a traffic light. It tells packets which way to turn. Inspired by the signal masts at every Los Angeles boulevard corner.
- `aws_route_table_association` | model: `fire-hydrant.glb` | built | A red fire hydrant with a domed cap and side nozzles on a little paving square. Small, everywhere, holding things together. Inspired by the red hydrants in every street scene.
- `aws_lb_target_group_attachment` | model: `fire-hydrant.glb` | built | The red fire hydrant: a small connector that clips a server to its target group, as common as hydrants on a street. Inspired by the red hydrants in every street scene.
- `aws_db_subnet_group` | model: `fire-hydrant.glb` | built | The red fire hydrant: a small fixture that ties the database to the subnets it may use. Inspired by the red hydrants in every street scene.
- `aws_eip` | model: `payphone.glb` | built | A blue city phone booth with a glowing glass door and a lit sign. Its number stays the same wherever you move it. Inspired by the last payphone booths of Phone Booth.
- `aws_lb_target_group` | model: `taxi-stand.glb` | built | A rideshare pickup spot: a teal convertible waiting beside a sign post with a neon arrow. The load balancer sends riders to whichever car is free. Inspired by the convertibles of LA noir and La La Land.

## Street props (decoration only, never resources)

- `prop:convertible` | model: `prop-convertible.glb` | built | A teal convertible with dark seats, a windshield, glowing headlights and a yellow surfboard standing in the back, cruising the boulevards three per block. Inspired by the convertibles of La La Land and Clueless.
- `prop:taco-cart` | model: `prop-food-cart.glb` | built | A steel taco cart with a lit menu panel and a coral-and-turquoise striped umbrella, parked on the sidewalk facing the block. Inspired by the street vendors of Boyle Heights and Chef (2014).
- `prop:juice-shack` | model: `prop-cafe.glb` | built | A cream stucco juice shack with a terracotta roof, glowing windows, a coral awning, a neon sign and turquoise-and-white umbrella tables out front. Fills an empty lot. Inspired by the sidewalk cafés of Venice Beach.
- `prop:shop-row` | model: `prop-shop-row.glb` | built | Three narrow storefronts in cream, turquoise and stucco with coral, gold and magenta awnings and glowing shop windows. Fills an empty lot. Inspired by the pastel storefronts of The Grand Budapest Hotel and Melrose Avenue.

## Ambient actors (decoration only, never resources)

These original Blender actors move on deterministic, seeded routes. Cars stay in lanes, people and pets use sidewalks,
and birds circle above blocks. They never receive a resource plinth, label or pointer interaction.

- `actor:pedestrian` | model: `actor-pedestrian.glb` | built | A colourful downtown walker in a coral shirt and mismatched indigo trousers, with swinging arms, a turquoise satchel, dark hair and a yellow belt bright enough to read from the isometric camera. Inspired by the sunlit street crowds of La La Land and Grand Central Market.
- `actor:car` | model: `actor-car.glb` | built | A compact coral electric taxi with a white roof, panoramic blue glass, cyan destination light, glowing headlamps and four spinning wheels, looping through each block's traffic lanes. Inspired by the jewel-coloured traffic of La La Land and the compact taxis of Downtown Los Angeles.
- `actor:pet` | model: `actor-pet.glb` | built | A friendly golden street dog with a cream muzzle, floppy brown ears, turquoise collar, four trotting legs and a wagging tail, wandering the sidewalks beside pedestrians. Inspired by the dogs and walkers along Venice Beach and Echo Park Lake.
- `actor:bird` | model: `actor-bird.glb` | built | A white-and-coral city gull with a dark eye mask, yellow beak, fan tail and broad flapping wings, circling high over the avenues in daylight. Inspired by the gulls above Santa Monica Pier and the airborne city vignettes of Kiki's Delivery Service.

## Ambient terrain (decoration only, never resources)

These fill the open ground between districts so no slab looks bare. They are chosen by the `fill` block in `library.json`:
`open` for the inner ground, `edge` for the slab border, and `any` for both.

- `fill:dingbat` | model: `fill-dingbat.glb` | built | An LA dingbat apartment: a stucco box floating over open carport columns with three cars parked underneath, a glowing neon starburst sign, a terracotta plaque, a rooftop AC unit and a palm at each corner. Inspired by the dingbat apartments of Los Angeles that fill Hollywood's side streets, and the apartment blocks of La La Land.
- `fill:office` | model: `fill-office.glb` | built | A five-storey cream office block with glowing floor bands, a turquoise ground-floor shop, stone corner piers, a bracketed cap, rooftop plant and a wooden water tank. Inspired by the mid-century offices along Wilshire Boulevard and the office towers of Collateral.
- `fill:warehouse` | model: `fill-warehouse.glb` | built | An Arts District warehouse: red brick walls, a three-bay sawtooth slate roof, a huge colour-block mural with a pale sun, two steel roll-up doors, a neon sign and a palm. Inspired by the murals of the Arts District and the warehouse chases of Drive.
- `fill:palm-grove` | model: `fill-palm-grove.glb` | built | A small palm grove on a dry lawn: five palms of different heights around a paved circle with a slatted bench and a warm lamp. Inspired by the palm-lined parks of Venice Beach and the sunsets of La La Land.
- `fill:parking` | model: `fill-parking.glb` | built | A downtown surface lot: asphalt with painted white stalls and a yellow centre line, five parked cars in coral, turquoise, white, indigo and yellow, two tall glowing light poles and a blue parking sign. Inspired by the open lots of Downtown LA in Collateral and Heat.
- `fill:billboard` | model: `fill-billboard.glb` | built | A roadside billboard on twin steel posts: a black frame, a glowing neon panel with coral and turquoise blocks, a lit catwalk and three spotlights. Inspired by the billboards of the Sunset Strip and Blade Runner 2049's glowing hoardings.
- `fill:skyline-glass` | model: `fill-skyline-glass.glb` | built | A distant glass tower for the skyline edge: a slim blue shaft with glowing floors, steel corner mullions, a stepped crown with a neon ring and a red beacon on its mast. Inspired by the US Bank Tower and Wilshire Grand in the Downtown LA skyline.
- `fill:skyline-deco` | model: `fill-skyline-deco.glb` | built | A distant stepped Art Deco tower for the skyline edge: three cream tiers with vertical fins and glowing bands, a gold pyramid crown, a spire and a neon beacon. Inspired by Los Angeles City Hall and the Art Deco towers of Chinatown (1974).
