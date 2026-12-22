const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const root = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);

// The logic shared with the Next.js website lives outside this folder.
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.join(root, 'shared'),
  path.join(root, 'supabase/functions/_shared'),
];

// Packages needed by shared files must come from this app's node_modules, never
// the website's, which may hold other versions.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isPackage = !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
  const isShared = !context.originModulePath.startsWith(__dirname + path.sep);
  const ctx =
    isPackage && isShared
      ? { ...context, originModulePath: path.join(__dirname, 'package.json') }
      : context;
  return context.resolveRequest(ctx, moduleName, platform);
};

module.exports = config;
