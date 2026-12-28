// iOS uses Apple Maps by default. Android requires native Google Maps configuration.
function nativeMapAvailability(platform, nativeMaps) {
  const settings = nativeMaps || {};
  if (platform === 'android') return { enabled: settings.android === true, google: true };
  if (platform === 'ios') return { enabled: true, google: settings.iosGoogle === true };
  return { enabled: false, google: false };
}
module.exports = { nativeMapAvailability };
