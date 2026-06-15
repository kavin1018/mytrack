// ssr.ts
import { SSRModule } from '@mmhe/client';
import { initialize } from '@api/users';
import config from '@config';
// import { constants as c } from '@mmhe/core';

// type AppId = c.AppId;
// TODO: change appId accordingly
const appId = config.APP_ID;

// const ssrModule = SSRModule.create({
const ssrModule: ReturnType<typeof SSRModule.create> = SSRModule.create({
  basePath: config.BASE_PATH,
  defaultRequireAuth: config.DEFAULT_PAGE_REQUIRE_AUTH,
  signInPath: config.SIGN_IN_URL,
  signInPathRedirectQueryKey: config.REDIRECT_QUERY,

  getUser: async function (context) {
  
    const result = await initialize({ app_id: appId });

    if (!result.success || !result.data.data) return null;

    const { viewProfiles, rootProfile, roles } = result.data.data;

    const wildcardProfile = viewProfiles.find(profile => profile.appId === '*');
    const appProfile = viewProfiles.find(profile => profile.appId === appId);

    const viewProfile = appProfile || wildcardProfile;

    const isViewingAs = Boolean(
      viewProfile && viewProfile.employeeId !== rootProfile.employeeId
    );

    const employee = viewProfile
      ? { ...viewProfile, employeeId: viewProfile.employeeId }
      : { ...rootProfile, appId: null, employeeId: rootProfile.employeeId };

    const isSystemAdmin = Boolean(
      roles.find(role => role.role === 'system_admin')
    );

    const isAppAdmin = Boolean(
      roles.find(
        role => role.role === 'application_admin' && role.appId === appId
      )
    );

    const payload = {
      isViewingAs,
      employee,
      profile: rootProfile,
      isSystemAdmin,
      isAppAdmin,
    };

    return payload;
  },
});

export default ssrModule;
