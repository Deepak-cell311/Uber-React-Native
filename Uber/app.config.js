// SDK 53 dynamic native configuration. These mobile SDK keys are extractable
// from native builds; never reuse server-side secrets here.
module.exports = ({ config }) => {
  const androidKey = (process.env.GOOGLE_MAPS_ANDROID_API_KEY || '').trim();
  const iosKey = (process.env.GOOGLE_MAPS_IOS_API_KEY || '').trim();
  return {
    ...config,
    android: {
      ...config.android,
      ...(androidKey ? { config: { ...config.android?.config, googleMaps: { apiKey: androidKey } } } : {}),
    },
    ios: {
      ...config.ios,
      ...(iosKey ? { config: { ...config.ios?.config, googleMapsApiKey: iosKey } } : {}),
    },
    extra: { ...config.extra, nativeMaps: { android: Boolean(androidKey), iosGoogle: Boolean(iosKey) } },
  };
};
