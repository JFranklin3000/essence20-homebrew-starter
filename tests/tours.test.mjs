import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The script hooks into Foundry when it loads: give it somewhere harmless to do that.
globalThis.Hooks ??= { once() {}, on() {} };
const { APP_KEYS, TOURS, homebrewTourClass } = await import('../scripts/tours.mjs');
const { MODULE_ID } = await import('../scripts/house-rules.mjs');

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const lang = JSON.parse(fs.readFileSync(path.join(root, 'lang', 'en.json'), 'utf8'));
const localized = key => key.split('.').reduce((node, part) => node?.[part], lang);
const tours = TOURS.map(([file, id]) => ({ file, id, json: JSON.parse(fs.readFileSync(path.join(root, 'tours', `${file}.json`), 'utf8')) }));

test('every tour file is registered, and every registered tour has its file', () => {
  const files = fs.readdirSync(path.join(root, 'tours')).filter(name => name.endsWith('.json')).map(name => name.slice(0, -5));
  assert.deepEqual(files.sort(), TOURS.map(([file]) => file).sort());
});

test('each tour is this module\'s, GM only, with its own id', () => {
  for (const { file, id, json } of tours) {
    assert.equal(json.namespace, MODULE_ID, file);
    assert.equal(json.id, id, file);
    assert.equal(json.restricted, true, `${file} would show to players`);
    assert.ok(json.steps.length >= 3, file);
  }
});

test('every title, description and step text is in lang/en.json', () => {
  for (const { file, json } of tours) {
    for (const key of [json.title, json.description, ...json.steps.flatMap(step => [step.title, step.content])]) {
      assert.equal(typeof localized(key), 'string', `${file}: ${key} is missing from lang/en.json`);
      assert.ok(localized(key).trim(), `${file}: ${key} is empty`);
    }
  }
});

test('steps are well formed', () => {
  for (const { file, json } of tours) {
    const ids = json.steps.map(step => step.id);
    assert.equal(new Set(ids).size, ids.length, `${file} repeats a step id`);
    assert.ok(!json.steps[0].selector, `${file} should open on an introduction`);
    for (const step of json.steps) {
      if (step.app) {
        assert.ok(APP_KEYS.includes(step.app), `${file}/${step.id}: unknown app "${step.app}"`);
      }

      if (step.tab) {
        assert.equal(step.app, 'settings', `${file}/${step.id}: only Configure Settings has category tabs`);
        assert.equal(step.tabGroup, 'categories', `${file}/${step.id}`);
      }

      assert.ok(!step.optional || step.selector, `${file}/${step.id}: an optional step needs a selector`);
      if (step.tooltipDirection) {
        assert.ok(['UP', 'DOWN', 'LEFT', 'RIGHT', 'CENTER'].includes(step.tooltipDirection), `${file}/${step.id}`);
      }
    }
  }
});

test('suggested next tours are tours of this module', () => {
  const known = TOURS.map(([, id]) => `${MODULE_ID}.${id}`);
  for (const { file, json } of tours) {
    for (const next of json.suggestedNextTours ?? []) {
      assert.ok(known.includes(next), `${file} suggests ${next}`);
    }
  }
});

test('the homebrew windows open from their settings menus; the Game Lines window gets a line to show', async () => {
  const opened = [];
  const menus = new Map([
    [`${MODULE_ID}.gameLines`, { type: class { constructor() { opened.push('gameLines'); } } }],
    [`${MODULE_ID}.homebrewExport`, { type: class { constructor() { opened.push('homebrewExport'); } } }],
    ['essence20.houseRulesMenu', { type: class { constructor() { opened.push('houseRules'); } } }],
  ]);
  globalThis.game = { settings: { menus } };

  let clicked = 0;
  const empty = { element: { querySelector: selector => (selector == '.game-lines-line' ? null : { click: () => clicked++ }) } };
  class Base {
    static STANDALONE_APPS = { statBlockImporter: { id: 'x', open: async () => null } };
    async _ensureApp() { return empty; }
    async _waitForRender() {}
  }

  const Tour = homebrewTourClass(Base);
  assert.ok(Tour.STANDALONE_APPS.statBlockImporter, "the system's own windows still work");
  assert.equal(Tour.STANDALONE_APPS.gameLines.id, 'essence20-game-lines');
  assert.equal(Tour.STANDALONE_APPS.homebrewExport.id, 'essence20-homebrew-export');
  assert.equal(Tour.STANDALONE_APPS.houseRules.id, 'essence20-house-rules');
  assert.equal(Tour.STANDALONE_APPS.settings.id, 'settings-config');
  for (const key of ['gameLines', 'homebrewExport', 'houseRules']) {
    await Tour.STANDALONE_APPS[key].open();
  }

  assert.deepEqual(opened, ['gameLines', 'homebrewExport', 'houseRules']);

  const tour = new Tour();
  await tour._ensureApp('gameLines');
  assert.equal(clicked, 1, 'an empty Game Lines window gets a blank line');
  await tour._ensureApp('homebrewExport');
  assert.equal(clicked, 1, 'only the Game Lines window');
  delete globalThis.game;
});
