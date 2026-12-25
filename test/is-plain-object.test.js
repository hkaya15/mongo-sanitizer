// Regression tests for #8: objects that have a data key named "constructor"
// must be sanitized like any other plain object.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sanitize } = require('../dist');

// JSON.parse is used so the objects look like parsed request bodies.
const parse = (s) => JSON.parse(s);

test('#8: nested object under a "constructor" key is sanitized', () => {
  const input = parse('{"constructor":{"foo":"bar","$key":"value"}}');
  assert.deepEqual(sanitize(input), {
    constructor: { foo: 'bar', _key: 'value' },
  });
});

test('"constructor" key does not affect sibling keys', () => {
  const input = parse('{"constructor":1,"field":{"$key":null}}');
  assert.deepEqual(sanitize(input), { constructor: 1, field: { _key: null } });
});

test('"constructor" key next to a key that needs sanitizing', () => {
  const input = parse('{"constructor":1,"$key":null}');
  assert.deepEqual(sanitize(input), { constructor: 1, _key: null });
});

test('"constructor" key in a deeply nested object', () => {
  const input = parse('{"a":{"b":{"constructor":1,"$key":""}}}');
  assert.deepEqual(sanitize(input), { a: { b: { constructor: 1, _key: '' } } });
});

test('"constructor" key in an object inside an array', () => {
  const input = parse('{"list":[{"constructor":1,"$key":"x"}]}');
  assert.deepEqual(sanitize(input), { list: [{ constructor: 1, _key: 'x' }] });
});

test('object with a null prototype is sanitized', () => {
  const input = Object.assign(Object.create(null), { $key: 1 });
  const out = sanitize(input);
  assert.equal(out.$key, undefined);
  assert.equal(out._key, 1);
});

test('regular objects still work', () => {
  assert.deepEqual(sanitize({ $key: null, a: { $other: 1 } }), {
    _key: null,
    a: { _other: 1 },
  });
});
