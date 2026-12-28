const { test } = require('node:test');
const assert = require('node:assert/strict');
const base = require('../app.json').expo;
const buildConfig = require('../app.config');
const { nativeMapAvailability } = require('../utils/mapAvailability');
const envKeys = ['GOOGLE_MAPS_ANDROID_API_KEY', 'GOOGLE_MAPS_IOS_API_KEY'];
function configure(android, ios) {
  const old = envKeys.map(k => process.env[k]);
  try {
    [android, ios].forEach((value, i) => value === undefined ? delete process.env[envKeys[i]] : process.env[envKeys[i]] = value);
    return buildConfig({ config: base });
  } finally {
    old.forEach((v, i) => v === undefined ? delete process.env[envKeys[i]] : process.env[envKeys[i]] = v);
  }
}
test('no keys or flags in tracked static config', () => {
  assert.equal(base.android.config?.googleMaps?.apiKey, undefined);
  assert.equal(base.ios.config?.googleMapsApiKey, undefined);
});
test('missing or whitespace keys stay absent; Android map disabled and iOS default map enabled', () => {
  const c = configure(undefined, '  ');
  assert.equal(c.android.config?.googleMaps?.apiKey, undefined);
  assert.equal(c.ios.config?.googleMapsApiKey, undefined);
  assert.deepEqual(c.extra.nativeMaps, { android: false, iosGoogle: false });
  assert.deepEqual(nativeMapAvailability('android', c.extra.nativeMaps), { enabled: false, google: true });
  assert.deepEqual(nativeMapAvailability('ios', c.extra.nativeMaps), { enabled: true, google: false });
});
test('opt-in native platform keys are isolated and flags reveal no values', () => {
  const c = configure('synthetic-android', 'synthetic-ios');
  assert.equal(c.android.config.googleMaps.apiKey, 'synthetic-android');
  assert.equal(c.ios.config.googleMapsApiKey, 'synthetic-ios');
  assert.deepEqual(c.extra.nativeMaps, { android: true, iosGoogle: true });
  assert.equal(JSON.stringify(c.extra).includes('synthetic-'), false);
  assert.deepEqual(nativeMapAvailability('android', c.extra.nativeMaps), { enabled: true, google: true });
  assert.deepEqual(nativeMapAvailability('ios', c.extra.nativeMaps), { enabled: true, google: true });
});
test('unsupported platform and forged truthy values do not enable native map', () => {
  assert.equal(nativeMapAvailability('web', { android: true }).enabled, false);
  assert.equal(nativeMapAvailability('android', { android: 'true' }).enabled, false);
  assert.equal(nativeMapAvailability('ios', {}).google, false);
});
