import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROUTES } from '../../Core/Commands/commands.js';
import { ROUTES as canonical } from '../../Core/Commands/routes.js';
test('command routes use a normal import and local export, not a module re-export', () => {
  const source = readFileSync(new URL('../../Core/Commands/commands.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /export\s*(?:\{[^}]*\}|\*)\s*from\s*['"]/);
  assert.match(source, /import\s*\{ROUTES\}\s*from\s*['"]\.\/routes\.js['"]/);
  assert.equal(ROUTES, canonical);
});
