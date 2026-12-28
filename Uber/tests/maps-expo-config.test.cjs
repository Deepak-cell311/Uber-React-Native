const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { getConfig } = require('@expo/config');
const android = require('@expo/config-plugins/build/android/GoogleMapsApiKey');
const ios = require('@expo/config-plugins/build/ios/Maps');
const project = path.resolve(__dirname, '..');
const cli = path.join(path.dirname(require.resolve('expo/package.json')), 'bin', 'cli');
const keys = ['GOOGLE_MAPS_ANDROID_API_KEY', 'GOOGLE_MAPS_IOS_API_KEY'];
const synthetic = ['synthetic-android', 'synthetic-ios'];
function publicConfig(values) {
  const env = { ...process.env, EXPO_OFFLINE: '1', CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1',
    [keys[0]]: values[0], [keys[1]]: values[1] };
  return JSON.parse(execFileSync(process.execPath, [cli, 'config', '--type', 'public', '--json'], {
    cwd: project, encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'ignore'],
  }));
}
test('real Expo CLI public manifest removes native key values, exposes only flags', () => {
  const absent = publicConfig(['', '']);
  const present = publicConfig(synthetic);
  assert.deepEqual(absent.extra.nativeMaps, { android: false, iosGoogle: false });
  assert.deepEqual(present.extra.nativeMaps, { android: true, iosGoogle: true });
  for (const val of synthetic) assert.equal(JSON.stringify(present).includes(val), false);
});
test('locked native config plugins add synthetic Android metadata and iOS plist; remove on blank', () => {
  const prior = keys.map(k => process.env[k]);
  try {
    keys.forEach((k, i) => process.env[k] = synthetic[i]);
    const config = getConfig(project).exp;
    assert.equal(android.getGoogleMapsApiKey(config), synthetic[0]);
    assert.equal(ios.getGoogleMapsApiKey(config), synthetic[1]);
    const plist = ios.setGoogleMapsApiKey(config, { CFBundleName: 'Fictional' });
    assert.equal(plist.GMSApiKey, synthetic[1]);
    const manifest = { manifest: { application: [{ $: { 'android:name': '.MainApplication' } }] } };
    const mapped = android.setGoogleMapsApiKey(config, manifest);
    assert.equal(mapped.manifest.application[0]['meta-data'][0].$['android:value'], synthetic[0]);
    keys.forEach(k => process.env[k] = '');
    const noKeys = getConfig(project).exp;
    assert.equal(android.getGoogleMapsApiKey(noKeys), null);
    assert.equal(ios.getGoogleMapsApiKey(noKeys), null);
    assert.equal(ios.setGoogleMapsApiKey(noKeys, plist).GMSApiKey, undefined);
    const cleared = android.setGoogleMapsApiKey(noKeys, mapped);
    assert.equal((cleared.manifest.application[0]['meta-data'] || []).some(x => x.$['android:value'] === synthetic[0]), false);
  } finally {
    keys.forEach((k, i) => prior[i] === undefined ? delete process.env[k] : process.env[k] = prior[i]);
  }
});
