import { constants as CoreConstants } from '@mmhe/core';
import type { EmployeeTable } from '@mmhe/server/src/modules/database/types/ips-apps-tables';

type CostAllocationType = keyof typeof CoreConstants.CostAllocation;
type SubmissionStatusType = keyof typeof CoreConstants.SubmissionStatus;
type WorkflowHistoryType = keyof typeof CoreConstants.WorkflowHistoryAction;
type SubmissionFlowActionType = keyof typeof CoreConstants.SubmissionFlowAction;

export interface SubmissionHeaderTable {
  Id: number;
  ReferenceNo: string;
  RequestorId: number;
  RequestorCostCentreCode: string;
  CostAllocationType: CostAllocationType;
  CostAllocationName: string; // job no or cost centre code

  CreatorId: number;
  Version: number;
  // Status: number;
  Status: SubmissionStatusType;
  SubmittedAt: Date | null;
  ApprovedAt: Date | null;
  DeletedAt: Date | null;
  CreatedAt: Date;
  UpdatedAt: Date;
}

export interface AttachmentTable {
  Id: number;
  FileId: string;
  Title: string;
  Mimetype: string;
  Size: number; // in bits
  Path: string; // StorageKey
  Url: string;
  CreatorId: number;
  Remarks: string | null;
  CreatedAt: Date;
}

export interface SubmissionAttachmentTable {
  Id: number;
  FileId: string;
  ReferenceNo: string;
  CreatedAt: Date;
}

export interface WorkflowHistoryTable {
  Id: number;
  ReferenceNo: string;
  SubmissionVersion: number;
  EmployeeId: number;
  WorkflowApproverId: number | null;
  Action: WorkflowHistoryType;
  /** Comment left by user. e.g. Rejection reason */
  Description: string;
  Comment: string | null;
  CreatedAt: Date;
}

export interface SubmissionApproverAttachmentTable {
  Id: number;
  WorkflowApproverId: number;
  FileId: string;
  CreatedAt: Date;
}

export interface WorkflowApproverTable {
  Id: number;
  ReferenceNo: string;
  EmployeeId: number;
  /** EmployeeId */
  DelegatedTo: number | null;
  Status: SubmissionStatusType | null;
  Action: SubmissionFlowActionType;
  Role: string;
  Sequence: number;
  InitiatedAt: Date | null;
  SettledAt: Date | null;
  /** EmployeeId */
  SettledBy: number | null;
  Duration: number;
  Comment: string | null;
  Active: boolean;
  Version: number;
  CreatedAt: Date;
}

export interface EmailNotificationTable {
  Id: number;
  Category:
    | 'request_for_approval'
    | 'submission_rejected'
    | 'submission_approved';
  ReferenceNo: string | null;
  EmailTo: string;
  EmailFrom: string;
  Subject: string;
  Content: string;
  Status: 'pending' | 'success' | 'error';
  DeliveredAt: Date | null;
  ErrorMessage: string | null;
  CreatedAt: Date;
  UpdatedAt: Date | null;
}

export type MyAppDatabase = {
  Employee: EmployeeTable;
  EmailNotification: EmailNotificationTable;
  SubmissionApproverAttachment: SubmissionApproverAttachmentTable;
  SubmissionAttachment: SubmissionAttachmentTable;
  SubmissionHeader: SubmissionHeaderTable;
  WorkflowApprover: WorkflowApproverTable;
  WorkflowHistory: WorkflowHistoryTable;
};
