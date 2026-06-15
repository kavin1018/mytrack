import { AuthModule } from '@mmhe/server';

const sessionModule = AuthModule.create({
  // TODO: Replace it with ur id
  appId: 'eAT',
  sessionType: 'employee',
});
export default sessionModule;
