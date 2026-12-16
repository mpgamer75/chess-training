import next from 'eslint-config-next';
const config = [
  ...next,
  {
    rules: {
      // Les pièces sont de petits SVG statiques : next/image n'apporte rien et ajoute un aller-retour.
      '@next/next/no-img-element': 'off',
    },
  },
  // src/components/reactbits : composants tiers copiés de reactbits.dev, gardés tels quels.
  { ignores: ['src/components/reactbits/**', 'legacy/**', 'public/**', '.next/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts'] },
];

export default config;
