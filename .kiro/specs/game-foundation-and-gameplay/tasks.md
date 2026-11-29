# Tasks — Game Foundation and Gameplay

Task numbers map to the global sequence in `docs/PROGRESS.md`.

- [x] 1. Project foundation
  - [x] 1.1 Scaffold Vite + React + strict TypeScript, ESLint, Prettier, Vitest, Playwright
  - [x] 1.2 Create engine/app/ui directory conventions and session store
  - _Requirements: all (foundation)_

- [x] 2. Terraform ingestion and topology
  - [x] 2.1 Write parser tests (root, nested modules, count/for_each, unknowns, invalid, unsupported version, sensitive values)
  - [x] 2.2 Implement plan parser and sanitizer
  - [x] 2.3 Implement edge extraction and shared dependency groups
  - [x] 2.4 Implement topology resolver (region, AZ, global, unresolved) with tests
  - [x] 2.5 Author multi-region sample plan (provider aliases, 2 regions, 3+ AZs, modules, count, for_each, shared SGs)
  - [x] 2.6 Import flow: sample / upload / paste, preview, confirm, failure recovery, temporary inspector
  - _Requirements: R1, R2.1, R3_

- [x] 3. Multi-region 3D vertical slice
  - [x] 3.1 Deterministic layout for global hub, region islands, AZ districts (`src/engine/layout`, tests)
  - [x] 3.2 Shared R3F scene: landmarks by silhouette family, instanced rim props, isometric orbit camera, hover, click, click-to-focus, selection beacon, dependency lines, peer highlight, dimming
  - [x] 3.3 Inspector card driven by the shared selection store
  - [ ] 3.4 Relationship arcs: dotted parabolic arcs from the selected resource to dependencies and consumers (capped, theme-colored, reduced-motion safe) with a test on arc endpoints
  - _Requirements: R3, R4.1, R5.1, R5.2_

- [x] 4. Expanded registry and shared highlighting
  - [x] 4.1 Terraform MCP schema spot checks (ECS, EKS, CloudFront, WAFv2); tiered data registry covering the expanded catalog, service-family fallbacks, relationship metadata, validation tests
  - [x] 4.2 Highlight controller: primary, dependency, shared peer, type, dimmed; type selection from the legend
  - _Requirements: R2.2–R2.4, R4_

- [ ] 9. Defender rules _(paused: the Attack Path UI was removed in globe-and-living-worlds G2; `engine/security` stays)_
  - [x] 9.0 Early slice: `open-sensitive-port` rule, `scanGraph`, scoring (100 pts, hints -25, wrong -10), Attack Path panel with hints and simulated fixes, `find-terraform-security-issues` skill
  - [ ] 9.1 Rule fixtures (positive, negative, partial data) and rule implementations
  - [ ] 9.2 Attack-path search, finding markers, remediation cards, deterministic scoring
  - _Requirements: R6.1–R6.3_

- [ ] 10. Guided mission and Explorer polish
  - [ ] 10.1 Curated vulnerable scenario and guided mission flow
  - [ ] 10.2 Relationship tracing from the inspector, category filters
  - _Requirements: R5.3, R6.4_
