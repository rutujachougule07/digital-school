module.exports = function override(config, env) {
  // Prevent Create React App from failing production builds on pre-existing ESLint warnings in CI (e.g. Vercel sets CI=true).
  if (env === 'production' && process.env.CI) {
    process.env.CI = 'false';
  }
  return config;
};
