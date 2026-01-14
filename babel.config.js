// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],      // includes expo-router transforms
    plugins: [
      // DO NOT include 'expo-router/babel' anymore
      'react-native-reanimated/plugin',  // must be last
    ],
  };
};
