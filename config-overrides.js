const path = require('path');

module.exports = function override(config) {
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
