module.exports = {
  apps: [
    {
      name: 'my-mytrack-app',
      script: 'npm',
      args: 'start',
      watch: false,
      cwd: 'apps/main',
      env: {
        NODE_ENV: 'production',
        PORT: 8080
      },
    },
  ],
};