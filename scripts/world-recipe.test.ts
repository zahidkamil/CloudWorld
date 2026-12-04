import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseResources } from './validate-worlds.mjs';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

interface WorkflowStep {
  id: string;
  prompt: string;
}
const steps = (JSON.parse(read('.kiro/workflows/create-world.workflow.json')) as { steps: WorkflowStep[] })
  .steps;
const prompt = (id: string) => steps.find((step) => step.id === id)?.prompt ?? '';

/** Keeps the template, skill and create-world recipe in step with what validate:worlds requires of a built world. */
describe('create-world asks for characters, sky and globe', () => {
  it('the template has Globe view, Sky and Characters sections and actor entries', () => {
    const world = read('worlds/_template/world.md');
    for (const heading of [
      '## Globe view',
      '## Sky',
      '## Characters',
      '## Cinematic and visual inspiration',
    ]) {
      expect(world, heading).toContain(heading);
    }
    expect(world).toMatch(/inspiration only/i);
    const actors = parseResources(read('worlds/_template/resources.md')).entries.filter((e) =>
      e.key.startsWith('actor:'),
    );
    expect(actors.length).toBeGreaterThanOrEqual(3);
    expect(actors.every((e) => e.model.startsWith('actor-'))).toBe(true);
  });

  it('the concept step writes the sky, globe and characters, with a reference image as inspiration only', () => {
    const concept = prompt('concept');
    expect(concept).toContain('## Globe view');
    expect(concept).toContain('## Sky');
    expect(concept).toContain('## Characters');
    expect(concept).toContain('actor:*');
    expect(concept).toMatch(/inspiration/);
    expect(concept).toMatch(/never copied or traced/);
  });

  it('two Blender agents build the resources and the background, then the world builder assembles them', () => {
    const agentOf = (id: string) =>
      (steps as (WorkflowStep & { agent: string })[]).find((s) => s.id === id)?.agent;
    expect(steps.map((s) => s.id)).toEqual([
      'concept',
      'resources',
      'background',
      'assemble',
      'integrate',
      'inspect',
      'verify',
    ]);
    expect(agentOf('resources')).toBe('world-resource-builder');
    expect(agentOf('background')).toBe('world-background-builder');
    expect(agentOf('assemble')).toBe('world-builder');
    for (const agent of ['world-builder', 'world-resource-builder', 'world-background-builder']) {
      expect(read(`.kiro/agents/${agent}.md`)).toMatch(new RegExp(`^---\\nname: ${agent}\\n`));
    }
  });

  it('AWS icon inspiration is an optional input that only the resource builder uses', () => {
    const workflow = JSON.parse(read('.kiro/workflows/create-world.workflow.json')) as {
      inputs: Record<string, string>;
    };
    expect(workflow.inputs).toHaveProperty('awsIconInspiration');
    expect(prompt('resources')).toContain('{{awsIconInspiration}}');
    expect(prompt('resources')).toMatch(/optional/);
    expect(prompt('resources')).toMatch(/Never reproduce an icon/);
    expect(prompt('background')).not.toContain('awsIconInspiration');
  });

  it('creates the world on its own branch from origin/main and keeps every step on it', () => {
    expect(prompt('concept')).toContain('git switch -c world/<id> origin/main');
    expect(prompt('concept')).toContain('WORLD_BRANCH: world/<id>');
    expect(prompt('concept')).toMatch(/git status --porcelain/);
    for (const step of steps.filter((s) => s.id !== 'concept')) {
      expect(step.prompt, step.id).toContain('git branch --show-current');
      expect(step.prompt, step.id).toMatch(/Never work on main/);
    }
    for (const step of steps) expect(step.prompt, step.id).not.toMatch(/git (commit|push)\b/);
  });

  it('the later steps build, write and check them', () => {
    expect(prompt('resources')).toMatch(/RESOURCE_FACTORIES/);
    expect(prompt('background')).toMatch(/actor-\*\.glb/);
    expect(prompt('background')).toMatch(/AMBIENT_ACTORS/);
    expect(prompt('background')).toMatch(/SKY_CFG/);
    expect(prompt('background')).toMatch(/GLOBE_CFG/);
    expect(prompt('assemble')).toMatch(/ambient\.actors/);
    expect(prompt('integrate')).toMatch(/ambient\.actors/);
    expect(prompt('integrate')).toMatch(/World map/);
    expect(prompt('inspect')).toMatch(/sky and characters/);
  });

  it('the skill describes the same requirements', () => {
    const skill = read('.kiro/skills/create-cloudworld-world/SKILL.md');
    for (const text of ['`actor:*`', '`ambient.actors`', '`globe`', '`sky`', 'inspiration only']) {
      expect(skill, text).toContain(text);
    }
  });
});
