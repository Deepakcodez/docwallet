const { getDefaultConfig } = require('expo/metro-config');
const { withNanoIcons } = require('react-native-nano-icons/metro');

const config = getDefaultConfig(__dirname);

// Rebuilds the icon font from assets/icons when an SVG changes, in development only.
module.exports = withNanoIcons(config);
