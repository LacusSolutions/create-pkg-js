import anyConfig from 'eslint-config-any';

export default anyConfig.node({
  ignores: [...anyConfig.files.ignores, '**/bin/**', '**/tests/__coverage__/**', '**/templates/**'],
});
