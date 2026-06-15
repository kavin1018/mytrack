export type StatusType =
  | 'draft'
  | 'verified'
  | 'submitted'
  | 'rejected'
  | 'canceled';

export interface Submission {
  referenceNumber: string;
  requestorName: string;
  serviceName: string;
  provider: string;
  chargeTo: string;
  updatedAt: string;
  status: StatusType;
}

export const submissions: Submission[] = [
  {
    referenceNumber: 'RQ23012345001',
    requestorName: 'Jane Doe',
    serviceName: 'Facilities & Utilities',
    provider: 'FAST',
    chargeTo: '3.22M5276',
    updatedAt: new Date(168_25_22249390).toISOString(),
    status: 'draft',
  },
  {
    referenceNumber: 'RQ23012345002',
    requestorName: 'Eva Pearson',
    serviceName: 'Facilities & Utilities',
    provider: 'FAST',
    chargeTo: '3.22M5275',
    updatedAt: new Date(168_35_22249390).toISOString(),
    status: 'verified',
  },
  {
    referenceNumber: 'RQ23012345003',
    requestorName: 'Norman Walsh',
    serviceName: 'Gift Services',
    provider: 'FAST',
    chargeTo: '3.22M5272',
    updatedAt: new Date(168_24_22249390).toISOString(),
    status: 'verified',
  },
  {
    referenceNumber: 'RQ23012345004',
    requestorName: 'Mark Brewer',
    serviceName: 'ICT Equipment',
    provider: 'FAST',
    chargeTo: '3.22M5175',
    updatedAt: new Date(168_13_22249390).toISOString(),
    status: 'draft',
  },
  {
    referenceNumber: 'RQ23012345005',
    requestorName: 'Rachel Curtis',
    serviceName: 'ICT Services',
    provider: 'FAST',
    chargeTo: '3.22M5475',
    updatedAt: new Date(168_17_22249390).toISOString(),
    status: 'submitted',
  },
  {
    referenceNumber: 'RQ23012345006',
    requestorName: 'Jay Fuller',
    serviceName: 'ICT Services',
    provider: 'FAST',
    chargeTo: '3.23M5275',
    updatedAt: new Date(168_22_22249390).toISOString(),
    status: 'canceled',
  },
  {
    referenceNumber: 'RQ23012345007',
    requestorName: 'Alan Munoz',
    serviceName: 'Stationery',
    provider: 'FAST',
    chargeTo: '3.22M5277',
    updatedAt: new Date(168_26_22249390).toISOString(),
    status: 'submitted',
  },
  {
    referenceNumber: 'RQ23012345008',
    requestorName: 'Jim Sandoval',
    serviceName: 'Transport',
    provider: 'FAST',
    chargeTo: '3.22M5222',
    updatedAt: new Date(168_27_22249390).toISOString(),
    status: 'submitted',
  },
  {
    referenceNumber: 'RQ23012345009',
    requestorName: 'Charlie Hogan',
    serviceName: 'Facilities & Utilities',
    provider: 'FAST',
    chargeTo: '3.32M5275',
    updatedAt: new Date(168_30_22249390).toISOString(),
    status: 'submitted',
  },
  {
    referenceNumber: 'RQ23012345010',
    requestorName: 'Sophia Wade',
    serviceName: 'Transport',
    provider: 'FAST',
    chargeTo: '3.45M5275',
    updatedAt: new Date(168_29_22249390).toISOString(),
    status: 'submitted',
  },
  {
    referenceNumber: 'RQ23012345011',
    requestorName: 'Austin Baker',
    serviceName: 'Stationery',
    provider: 'FAST',
    chargeTo: '3.72M5275',
    updatedAt: new Date(168_28_22249390).toISOString(),
    status: 'submitted',
  },
];
