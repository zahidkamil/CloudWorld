# Product — CloudWorld

CloudWorld turns AWS Terraform plan JSON into interactive 3D game worlds. Built for the Kiroween
Skeleton Crew hackathon (deadline December 4, 2026, 5 PM Eastern).

Two applications share one foundation (parser, graph, registry, topology, layout, themes, renderer):

- **CloudWorld Explorer:** explore infrastructure, select resources, trace relationships, and see what a plan adds, modifies, removes or replaces (the Changes view, `.kiro/specs/plan-changes/`).
- **CloudWorld Defender (paused):** find attack paths, investigate findings, choose remediations, earn points. The Attack Path mission is hidden from the UI (globe-and-living-worlds G2). `engine/security` and `apps/defender` stay on disk, unmounted, for later.

## Priorities (in order)

1. Beautiful, playable, polished 3D worlds.
2. Simplicity and working functionality over feature count.
3. A reusable, documented foundation others can build on.

## Scope rules

- AWS only. Azure, GCP, on-prem, runtime LLMs, multiplayer, and advanced attack simulation are out of scope.
- Everything runs in the browser on GitHub Pages under `/CloudWorld/`. No backend, credentials, or API keys.
- Plans stay in memory. Never log, persist, or display sensitive values.
- Themes never change the graph, selection semantics, or security findings.
- Each world is a library under `worlds/<id>/` plus `public/worlds/<id>/`. New worlds follow the `create-cloudworld-world` Skill and start from a reference image in `docs/images/`.
- A reference image is optional for a world; a written brief is enough. Agents create worlds with the `create-world` Kiro Workflow and `world-builder` agent.
- In-app Create World is removed. An LLM version (OpenAI or Anthropic key) is deferred and probably not part of the hackathon.
- Defender remediation is simulated; never generate or modify Terraform.

## Progress

`docs/PROGRESS.md` and each Spec's `tasks.md` are the source of truth for status.
After each completed task: validate, report, wait for owner approval, then commit and push.
