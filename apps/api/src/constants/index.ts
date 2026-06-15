export const EmailNotificationKey = {
  email_notification_tenant_id: 'Email Notification Tenant Id',
  email_notification_client_id: 'Email Notification Client Id',
  email_notification_client_secret: 'Email Notification Client Secret',
  email_notification_sender: 'Email Notification Sender',
  email_notification_overwrite_receiver: `Change all email notification receiver to this email. Can be used for testing purpose. Leave it blank after testing.`,
} as const;

/**
 * Record<key, description>
 */
export const MetaKey = {
  email_token_secret: 'Encryption key for token in email',
  ...EmailNotificationKey,
} as const;

export const Status = {
  ACTIVE: 'Active',
  INACTIVE: 'InActive',
  DELETED: 'Deleted',
}


export const requestApprovalStatus = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
}

export const employeeStatus = {
  P: "Permanent",
  Z: "Direct Hired (Contract)",
  C: "MSO"
}

export const employeeType = {
  P: "Permanent",
  Z: "Direct Hired (Contract)",
  C: "MSO",
  All: "All",
}

export const staffTypes = {
  1: "Permanent",
  2: "Contract Direct Hired",
  3: "Secondment",
  4: "Temporary,",
  5: "Non MISC",
  6: "Agency Contract MSO",
  7: "Petronas Secondees",
  8: "MISC Secondees"
}

//Staff Types displayed in deduction and Payback
export const dpStaffTypes = {
  0: "All",
  1: "Permanent",
  2: "Contract Direct Hired"
}

export const dpStaffTypeKeyArray = [1,2];

export const staffCategory = {
  E: "Executive",
  NE: "Non Executive",
  All: "All"
}


export const leaveCategory = {
  0: "All",
  1: "Morning (Halfday)",
  2: "AfterNoon (Halfday)",
  3: "Wholeday",  
}


export const sortIncompleteStatusCols = [
  'IncompleteStatusId',
  'IncompleteStatus',
  'Reason',
  'Justification',
  'IsAttachment',
  'IsSalaryDeduction',
  'Status',
  'CreatedBy',
  'ModifiedBy',
  'CreatedDate',
  'ModifiedDate'
];
export const sortSettingPayrollCols = [
  'PayRollUpdateId',
  'Status',
  'CreatedBy',
  'UpdatedBy',
  'CreatedDate',
  'UpdatedDate'
];
export const sortMigrationCols = [
  'MigrationId',
  'Status',
  'CreatedBy',
  'UpdatedBy',
  'CreatedDate',
  'UpdatedDate'
];
export const sortSettingExcludegroupCols = [
  'ExcludeGroupId',
  'Type',
  'Status',
  'CreatedBy',
  'UpdatedBy',
  'CreatedDate',
  'UpdatedDate'
];
export const sortSettingExcludegradeCols = [
  'ExcludeGradeId',
  'Type',
  'Status',
  'CreatedBy',
  'UpdatedBy',
  'CreatedDate',
  'UpdatedDate'
];


export const leaveCategories: Record<number, string> = {
  0: "All",
  1: "Morning (Halfday)",
  2: "AfterNoon (Halfday)",
  3: "Wholeday",
};

export const dayType = {
  1: "Working day",
  2: "Calendar day",
}


export const workingGroup = {
  1: "Yes",
  2: "No",
  3: "Not Applicable"
}

export const replacement = {
  1: "Yes",
  2: "No",
  // 3: "Not Applicable"
}

export const gender = {
  "M": "Male",
  "F": "Female",
  "All": "All",
}

export const religion = {
  B: "Buddha",
  C: "Chinese",
  H: "Hindu",
  M: "Islam",//"Malay",
  O: "Others",
  All: "All",
}

export const maritalStatus = {
  M: "Married",
  S: "Single",
  All: "All",
}

export const totalWorkingYearAndDay = {
  1: "Per Year",
  2: "<= 2 years",
  3: "2 to 5 years",
  4: "< 5 years",
  5: ">=5 years",
  6: "All"
}

export const autoUpdate = {
  1: "Yes",
  2: "No",
}

export const allowCrossYear = {
  1: "Yes",
  2: "No"
}

export const approvalWorkflow = {
  1: "Normal",
  2: "Normal > HR Approve"
}

export const attachmentOption = {
  1: "Mandatory",
  2: "Optional",  
}

export const availableLeave = {
  1: "Yes",
  2: "No"
}

export const sortEmailTemplatesCols = [
  'EmailTemplateId',
  'TemplateName',
  'Subject',
  'BodyContent',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];
export const sortSettingDayStatusCols = [
  'DayStatusId',
  'DayStatusType',
  'Status',
  'CreatedBy',
  'ModifiedBy',
  'CreatedDate',
  'ModifiedDate',
  'IsSalaryDeduction'
];
export const sortSettingUpdatedeductionCols = [
  'DailyTrackId',
  'EmployeeId',
  'Name',
  'Group',
  'Date',
  'Day',
  'Reason',
  'TAStatus',
  'IsCompleted',
  'Shift',
  'DeductionStatus',
  'PaybackStatus',
  'DeductionSalaryMonth',
  'PaybackDate',
  'PaybackSalaryMonth',
  'CreatedBy',
  'ModifiedBy',
  'CreatedDate',
  'ModifiedDate',
  'DayStatusId'
];
export const sortSettingUpdatePaybackCols = [
  'DailyTrackId',
  'EmployeeId',
  'Name',
  'Group',
  'Date',
  'Day',
  'Reason',
  'TAStatus',
  'IsCompleted',
  'Shift',
  'DeductionStatus',
  'PaybackStatus',
  'DeductionSalaryMonth',
  'PaybackDate',
  'PaybackSalaryMonth',
  'CreatedBy',
  'ModifiedBy',
  'CreatedDate',
  'ModifiedDate',
  'DayStatusId'
];



export const sortEmployeesCols = [
  'EmployeeId',
  'EmployeeNo',
  'Name',
  'Email',
  'Grade',
  'DesignationCode',
  'Designation',
  'CostCentreCode',
  'DepartmentCode',
  'Department',
  'eType',
];

export const sortRoleCols = [
  'RoleId',
  'Name',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortSettingExcludestaffCols = [
  'ExcludeStaffId',
  'EmployeeId',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortHrUserCols = [
  'HrUserId', 
  'EmployeeId', 
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortCostCentresCols = [
  'CostCentreCode',
  'DepartmentCode',
  'Description',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortDepartmentCols = [
  'DepartmentId', 
  'CostCentreCode', 
  'DepartmentCode', 
  'Description', 
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortLeaveTypesCols = [
  'LeaveTypeId',
  'Name',
  'Gender',
  'Religions',
];

export const sortEmployeeRoleCols = [
  'EmployeeRoleId',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortSubLeaveTypesCols = [
  'SubLeaveTypeId',
  'LeaveTypeId',
  'Name'
];


export const sortPanelClinicsCols = [
  'PanelClinicId',
  'ClinicName',
  'City',
  'State',
  'Pincode',
  'Address',
  'Latitude',
  'Longitude',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortPublicHolidaysCols = [
  'PublicHolidayId',
  'Date',
  'Details',
  'Year',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortStaffTypesCols = [
  'StaffTypeId',
  'Name',
  'Category',
  'Details',
  'Status',
  'CreatedDate',
  'ModifiedDate'
];

export const sortLeaveEntitlementsCols = [
  'LeaveEntitlementId',
  'LeaveTypeId',
  'SubLeaveTypeId',
  'StaffTypes',
  'Grades',
  'WorkingGroup',
  'LeaveCategories',
  'IncludePublicHoliday',
  'IncludeOffDay',
  'IncludeRestDay',
  'Gender',
  'MaritalStatus',
  'Religions',
  'TotalServiceId',
  'TotalServiceId',
  'TotalDays',
  'AutoUpdate',
  'DayType',
  'AllowCrossYear',
  'ApprovalWorkflow',
  'IsAttachmentRequired',
  'IsAvailableLeave',
];

export const sortSpecialLeaveEntitlementsCols = [
  'SpecialLeaveEntitlementId',
  'EmployeeId',
  'LeaveTypeId',
  'SubLeaveTypeId',
  'StaffTypes',
  'Groups',
  'WorkingGroup',
  'LeaveCategory',
  'IncludePublicHoliday',
  'IncludeOffDay',
  'IncludeRestDay',
  'Gender',
  'MaritalStatus',
  'Religion',
  'TotalWorkingYearAndDay',
  'TotalDays',
  'AutoUpdate',
  'DayType',
  'AllowCrossYear',
  'ApprovalWorkflow',
  'IsAttachmentRequired',
  'IsAvailableLeave',
];

export const sortLeavesCols = [
  'LeaveId',
  'ReferenceNumber',
  'EmployeeId',
  'LeaveTypeId',
  'SubLeaveTypeId',
  'StartDate',
  'EndDate',
  'LeaveCategory',
  'Reason',
  'PanelClinicId',
  'RequestLetterPath',
  'ApprovalStatus',
  'LeaveEntitlementId',
];

export const sortAssignedCostCentreCols = [
  'AssignedCostCentreId',
  'EmployeeId',
  'CostCentreCode',
];

export const sortApproversCols = [
  'ApproverId',
  'EmployeeId',
  'FirstVerifierEmployeeId',
  'SecondVerifierEmployeeId',
  'ApproverEmployeeId',
];

export const sortChangeApproverRequestCols = [
  'ChangeApproverRequestId',
  'EmployeeId',
  'ApproverEmployeeId',
  'ApprovalStatus',
];

export const sortSubmissionListCols = [
  'EmployeeId',
  'LeaveId',
  'ApproverEmployeeId',
  'ReferenceNumber',
  'ApprovalStatus',
];

export const sortRequestsCols = [
  'EmployeeId',
  'ReferenceNumber',
  'ApprovalStatus',
];
export const sortTodoListCols = [
  'EmployeeId',
  'ApproverEmployeeId',
  'ReferenceNo',
  'RequestType',
  'ApprovalStatus',
]
export const sortSubLeaveGroupsCols = [
  'SubLeaveGroupId',
  'SubLeaveTypeIds',
  'Name',
]
export const sortUserattendanceCols = [
  'Date',
  'Name',
  'EmployeeId',
  'Day',
  'TrackTimeIn',
  'TrackTimeOut',
  'UpdateTimeIn',
  'UpdateTimeOut',
  'TAStatus',
  'IsCompleted',
  'Reason',
  'Justification'
];


