import { RequestorWebApi as WebApi } from '../../../../packages/my-track';
import apiRequestModule from '@modules/request';

const createApi = apiRequestModule.createApi;

export const createSubmission = createApi<
  WebApi.CreateSubmissionPayload & { files: File[] },
  WebApi.CreateSubmission['ResBody']
>(data => {
  const { files, ...others } = data;

  const formData = new FormData();
  formData.append('payload', JSON.stringify(others));
  files.forEach(file => formData.append('files', file));

  return {
    url: `/requestor/submissions`,
    method: `POST`,
    data: formData,
    headers: { 'content-type': 'multipart/form-data' },
  };
});

export const getSubmissions = createApi<WebApi.GetSubmissions>(data => ({
  url: `/requestor/submissions`,
  method: `GET`,
  params: data,
}));

// export const updateSubmissions = createApi<
//   WebApi.UpdateSubmissionsPayload & { files: File[] },
//   WebApi.UpdateSubmissions['ResBody']
// >(data => {
//   const { files, ...others } = data;

//   const formData = new FormData();
//   formData.append('payload', JSON.stringify(others));
//   files.forEach(file => formData.append('files', file));

//   return {
//     url: `/requestor/submissions`,
//     method: `PUT`,
//     data: formData,
//     headers: { 'content-type': 'multipart/form-data' },
//   };
// });
