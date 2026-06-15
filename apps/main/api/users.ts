import { constants as c } from '@mmhe/core';
import type { AuthApi, CommonWebApi } from '@mmhe/core';
import apiRequestModule from '@modules/request';

type AppId = c.AppId;
type RequestViewAs = CommonWebApi.RequestViewAs;
type CancelViewAs = CommonWebApi.CancelViewAs;

const appId: AppId = 'eAT'; //eTrack

const createApi = apiRequestModule.createApi;

export const initialize = createApi<AuthApi.EmployeeInitialize>({
  url: `${process.env.NEXT_PUBLIC_ROOT_API_URL}/employee-auth/initialize`,
  method: 'GET',
  params: { app_id: appId },
});

export const requestViewAs = createApi<
  { userId: string },
  RequestViewAs['ResBody']
>(data => {
  return {
    url: `https://${process.env.NEXT_PUBLIC_HOST}/api/auth/view-as`,
    method: `POST`,
    data: { appId, userId: data.userId },
  };
});

export const cancelViewAs = createApi<
  { appId: string },
  CancelViewAs['ResBody']
>(data => ({
  url: `https://${process.env.NEXT_PUBLIC_HOST}/api/auth/view-as`,
  method: `DELETE`,
  data: { appId: data.appId },
}));
