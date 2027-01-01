// Regression tests for #10: objects that contain a "__proto__" data key must be
// sanitized like any other plain object, and must not alter prototypes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sanitize, default: mongoSanitizer } = require('../dist');

// JSON.parse is used so the objects look like parsed request bodies.
const parse = (s) => JSON.parse(s);

test('#10: object with a "__proto__" key is sanitized', () => {
  const input = parse('{"__proto__":{},"name":{"$key":null}}');
  assert.deepEqual(sanitize(input), { name: { _key: null } });
});

test('"__proto__" key with content is not applied as a prototype', () => {
  const input = parse('{"__proto__":{"$key":1},"name":{"$key":null}}');
  const out = sanitize(input);
  assert.deepEqual(out, { name: { _key: null } });
  assert.equal(Object.getPrototypeOf(out), Object.prototype);
});

test('"__proto__" key in a nested object', () => {
  const input = parse('{"a":{"__proto__":{},"$key":1}}');
  assert.deepEqual(sanitize(input), { a: { _key: 1 } });
});

test('"__proto__" key in an object inside an array', () => {
  const input = parse('{"list":[{"__proto__":{},"$key":1}]}');
  assert.deepEqual(sanitize(input), { list: [{ _key: 1 }] });
});

test('"__proto__" and "constructor" keys together', () => {
  const input = parse('{"__proto__":{},"constructor":1,"$key":null}');
  assert.deepEqual(sanitize(input), { constructor: 1, _key: null });
});

test('sanitizing does not modify Object.prototype', () => {
  sanitize(parse('{"__proto__":{"polluted":true},"a":{"__proto__":{"polluted":true}}}'));
  assert.equal({}.polluted, undefined);
});

test('the input object is not modified', () => {
  const input = parse('{"__proto__":{},"name":{"$key":null}}');
  sanitize(input);
  assert.deepEqual(Object.keys(input).sort(), ['__proto__', 'name']);
  assert.equal(Object.keys(input.name)[0], '$key');
});

test('middleware: req.sanitizedBody is sanitized when body has "__proto__"', () => {
  const req = {
    url: '/path',
    body: parse('{"__proto__":{},"name":{"$key":null}}'),
    headers: {},
    params: {},
  };
  let called = false;
  mongoSanitizer({ fields: ['body'] })(req, {}, () => {
    called = true;
  });
  assert.equal(called, true);
  assert.deepEqual(req.sanitizedBody, { name: { _key: null } });
});
