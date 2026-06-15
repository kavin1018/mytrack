import { SentryModule } from '@mmhe/server';

const sentryModule = SentryModule.create({
  sentryDSN: process.env.SENTRY_DSN,
});

sentryModule.init();

export default sentryModule;
