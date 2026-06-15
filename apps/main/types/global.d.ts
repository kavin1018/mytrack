export declare global {
  namespace NodeJS {
    interface ProcessEnv {
      // website
      NEXT_PUBLIC_NO_INDEX: 'TRUE' | 'FALSE';
      NEXT_PUBLIC_HOST: string;
      NEXT_PUBLIC_ORIGIN: string;
      NEXT_PUBLIC_API_URL: string;
      NEXT_PUBLIC_AZURE_TENANT_ID: string;
      NEXT_PUBLIC_AZURE_CLIENT_ID: string;
    }
  }
}
