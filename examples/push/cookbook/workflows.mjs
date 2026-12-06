#!/usr/bin/env node
// Create, read, update, switch on or off, and delete workspace workflows
// (Autopilots) from JSON files, with a workspace API key. No dependencies.
//
//   node workflows.mjs check <file.json>        checks it against your workspace
//   node workflows.mjs list
//   node workflows.mjs get <workflowName>
//   node workflows.mjs create <file.json>       checks, saves and switches it on
//   node workflows.mjs update <file.json>       checks and replaces it; stays on or off
//   node workflows.mjs on <workflowName>
//   node workflows.mjs off <workflowName>
//   node workflows.mjs delete <workflowName>
//
// Reads SOFTSYNC_API_KEY (and SOFTSYNC_API, default https://api.softsync.ai)
// from the environment or from ../server/.env.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(here, '../server/.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
}

const API = (process.env.SOFTSYNC_API || 'https://api.softsync.ai').replace(/\/$/, '');
const KEY = process.env.SOFTSYNC_API_KEY;

async function call(method, route, body, base = '/workflow/workspace') {
  const response = await fetch(`${API}${base}${route}`, {
    method,
    headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    // A refused definition lists each problem with its step and field.
    const problems = data?.diagnostics ?? data?.message ?? text;
    throw new Error(`${method} ${route} → ${response.status}${data?.code ? ` ${data.code}` : ''}\n${
      typeof problems === 'string' ? problems : JSON.stringify(problems, null, 2)
    }`);
  }
  return data;
}

/** A workflow file is its definition: name, version, displayName, description, trigger, nodes. */
function readWorkflow(file) {
  const definition = JSON.parse(readFileSync(file, 'utf8'));
  if (!definition.name || !definition.version) throw new Error(`${file} needs a "name" and a "version"`);
  return definition;
}

/**
 * Checks a workflow against the workspace: every step, field and value, the
 * same check Autopilot runs. Stops with each problem when there is one.
 */
async function check(definition) {
  const result = await call('POST', '/compile', { definition }, '/workflow/steps');
  const problems = result.diagnostics.filter((d) => d.severity === 'error');
  if (!problems.length) return result;
  throw new Error(
    `${definition.name} has ${problems.length} problem(s), nothing was saved:\n${problems
      .map((d) => `- ${d.nodeId ? `step "${d.nodeId}"` : 'workflow'}${d.field ? `, ${d.field}` : ''}: ${d.message}${d.suggestion ? `\n  ${d.suggestion}` : ''}`)
      .join('\n')}`,
  );
}

/** The version of a saved workflow, so on/off/delete need only its name. */
async function versionOf(name) {
  return (await call('GET', `/${encodeURIComponent(name)}`)).version;
}

const commands = {
  async check(file) {
    const result = await check(readWorkflow(file));
    console.log(`OK${result.warnings ? ` (${result.warnings} warning(s))` : ''}`);
  },
  async list() {
    for (const w of await call('GET', '')) {
      if (w.source !== 'custom') continue;
      console.log(`${w.enabled ? 'on ' : 'off'}  ${w.workflowName}  (${w.triggerType})  ${w.displayName ?? ''}`);
    }
  },
  async get(name) {
    console.log(JSON.stringify((await call('GET', `/${encodeURIComponent(name)}`)).definition, null, 2));
  },
  async create(file) {
    const definition = readWorkflow(file);
    await check(definition);
    const saved = await call('POST', '/create', {
      workflowName: definition.name,
      version: definition.version,
      displayName: definition.displayName,
      description: definition.description,
      definition,
    });
    console.log(`Created ${saved.workflowName}: ${saved.enabled ? 'on' : 'off'}`);
  },
  async update(file) {
    const definition = readWorkflow(file);
    await check(definition);
    const saved = await call('PUT', `/${encodeURIComponent(definition.name)}`, {
      version: await versionOf(definition.name),
      displayName: definition.displayName,
      description: definition.description,
      definition,
    });
    console.log(`Updated ${saved.workflowName}: ${saved.enabled ? 'on' : 'off'}`);
  },
  async on(name) {
    const saved = await call('PATCH', `/${encodeURIComponent(name)}/versions/${await versionOf(name)}/enabled`, { enabled: true });
    console.log(`${saved.workflowName}: on`);
  },
  async off(name) {
    const saved = await call('PATCH', `/${encodeURIComponent(name)}/versions/${await versionOf(name)}/enabled`, { enabled: false });
    console.log(`${saved.workflowName}: off`);
  },
  async delete(name) {
    await call('DELETE', `/${encodeURIComponent(name)}/versions/${await versionOf(name)}`);
    console.log(`Deleted ${name}`);
  },
};

const [command, arg] = process.argv.slice(2);
if (!KEY) {
  console.error('Set SOFTSYNC_API_KEY (a workspace API key), here or in ../server/.env.');
  process.exit(1);
}
if (!commands[command] || (command !== 'list' && !arg)) {
  console.error('Usage: node workflows.mjs check <file> | list | get <name> | create <file> | update <file> | on <name> | off <name> | delete <name>');
  process.exit(1);
}
commands[command](arg).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
