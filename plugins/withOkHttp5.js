const { withProjectBuildGradle } = require('expo/config-plugins');

// Force the use of OkHttp 5 to enable Happy Eyeballs (`fastFallback`, on by default)
const OKHTTP_VERSION = '5.5.1';
const MARKER = '// @generated withOkHttp5';

module.exports = function withOkHttp5(config) {
  return withProjectBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes(MARKER)) {
      config.modResults.contents += `
${MARKER}
allprojects {
  configurations.configureEach {
    resolutionStrategy {
      force "com.squareup.okhttp3:okhttp:${OKHTTP_VERSION}"
      force "com.squareup.okhttp3:okhttp-urlconnection:${OKHTTP_VERSION}"
    }
  }
}
`;
    }
    return config;
  });
};
