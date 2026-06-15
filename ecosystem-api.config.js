module.exports = {
  apps: [
    {
      name: 'my-track-api',
      script: 'npm',
      args: 'start',
      watch: false,
      cwd: 'apps/api',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
