import { MsalModule } from '@mmhe/client';

const tenantId = process.env.NEXT_PUBLIC_AZURE_TENANT_ID;
const clientId = process.env.NEXT_PUBLIC_AZURE_CLIENT_ID;

const msalModule = MsalModule.create({
  tenantId,
  clientId,
  authority: `https://login.microsoftonline.com/${tenantId}`,
  redirectUri: `${process.env.NEXT_PUBLIC_ORIGIN}/auth/azure`,
});

export default msalModule;
