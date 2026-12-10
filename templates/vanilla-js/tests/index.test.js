import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sayHi } from '../src/index.js';

test('sayHi greets the default name', () => {
  assert.equal(sayHi(), 'Hello, World!');
});

test('sayHi greets a given name', () => {
  assert.equal(sayHi('Ada'), 'Hello, Ada!');
});
