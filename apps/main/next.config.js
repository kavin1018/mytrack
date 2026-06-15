const { version } = require('./package.json');

/** @type {import('next').NextConfig} */
const nextConfig = {
  publicRuntimeConfig: {
    version,
    updatedAt: new Date().toISOString(),
  },
  reactStrictMode: true,
  compiler: { emotion: true },
  transpilePackages: ['@mmhe/client'],
  basePath: '/mytrack',
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: ['@svgr/webpack'],
    });

    return config;
  },
  i18n: {
    locales: ['app', 'embed'],
    defaultLocale: 'app',
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          destination: `${process.env.NEXT_PUBLIC_ORIGIN}/api/auth/initialize`,
          basePath: false,
        },
      ],
    };
  },
};

module.exports = nextConfig;
