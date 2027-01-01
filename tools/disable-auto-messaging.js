const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');
module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app,
      'firebase_messaging_auto_init_enabled',
      'false',
    );
    return c;
  });
