/**
 * Webpack loader that sanitizes unescaped single quotes in Next.js's
 * next-metadata-route-loader output when the workspace directory path
 * contains an apostrophe (e.g. "C:\KIRK'S FELONSMELON 2.0 ...").
 */
module.exports = function metadataPathEscapeLoader(source) {
  if (typeof source !== "string" || !source.includes("Default export is missing in ")) {
    return source;
  }
  return source.replace(
    /throw new Error\('Default export is missing in (.*)'\)/g,
    (_match, inner) => `throw new Error('Default export is missing in ' + ${inner})`,
  );
};
