const path = require('path');

module.exports = function override(config, env) {
  // Prevent Create React App from failing production builds on pre-existing ESLint warnings in CI (e.g. Vercel sets CI=true).
  if (env === 'production' && process.env.CI) {
    process.env.CI = 'false';
  }

  const firebaseStub = path.resolve(__dirname, 'src/pages/firebase.js');
  config.resolve.alias = {
    ...(config.resolve.alias || {}),
    'firebase/compat/app': firebaseStub,
    'firebase/compat/database': firebaseStub,
    'firebase/compat/storage': firebaseStub,
    'firebase/database': firebaseStub,
    'firebase/functions': firebaseStub,
    'firebase/storage': firebaseStub,
  };
  return config;
};
