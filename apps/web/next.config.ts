import type { NextConfig } from 'next';
const config: NextConfig = {
  transpilePackages: [
    '@blockstead/ui',
    '@blockstead/database',
    '@blockstead/types',
    '@blockstead/api',
  ],
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
  allowedDevOrigins: ['127.0.0.1'],
};
export default config;
