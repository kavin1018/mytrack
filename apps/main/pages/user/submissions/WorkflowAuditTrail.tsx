import React, { useEffect } from 'react';
import { Box, Typography, styled, Grid } from '@mui/material';
import {
  StatusIndicator,
  IndicatorStatusType,
} from '@mmhe/client/components/Indicator/index';

interface WorkflowStep {
  WorkflowId: number;
  LeaveId: number;
  ReferenceNo: string;
  Status: string;
  CreatedBy: number;
  ModifiedBy: number;
  CreatedDate: string;
  ModifiedDate: string;
  EmployeeId: number;
  TodoId: number;
  SubmissionId: number;
  WorkflowType: string;
  WorkflowEmployeeId: number;
  WorkflowStatus: string;
  WorkflowDate: string;
  CurrentStatus: string;
  WorkflowComment: string;
  EmployeeName: string;
  ApproveStatusReason: string;
  Ageing: number | string;
  DeclarationTypeId: number;
  IsAutoApproved: number;
  IsApproved: boolean;
  RequestorName: string;
  Date: string;
  Time: string;
  IsUpdatedByDelegatedTo?: number;
  DelegatedToEmployeeName?: string;
  DelegatedToId?: number;
}

interface WorkflowAuditTrailProps {
  workflowData: WorkflowStep[];
  autoApprovers?: any[];
}

const StyledAuditBox = styled(Box)(({ theme }) => ({
  backgroundColor: 'rgb(250, 250, 250)',
  border: '1px solid rgb(221, 221, 221)',
  borderRadius: '10px',
  padding: theme.spacing(2),
  marginTop: 0,
}));

const StepDot = styled(Box)<{ completed: boolean }>(({ theme, completed }) => ({
  width: 10,
  height: 10,
  borderRadius: '50%',
  backgroundColor: completed
    ? theme.palette.primary.main
    : theme.palette.grey[300],
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  marginRight: theme.spacing(2),
  position: 'relative',
  zIndex: 1,
}));

const StepLine = styled(Box)(({ theme }) => ({
  width: 1,
  backgroundColor: theme.palette.divider,
  height: '70%',
  position: 'absolute',
  left: 20.5,
  top: 18,
}));

const WorkflowAuditTrail: React.FC<WorkflowAuditTrailProps> = ({
  workflowData,
  autoApprovers,
}) => {
  const getStatusType = (status: string): IndicatorStatusType => {
    switch (status) {
      case 'Approved':
        return 'APPROVED';
      case 'Pending':
        return 'PENDING';
      case 'Submitted':
        return 'ACTIVE';
      case 'Yet to Start':
        return 'INACTIVE';
      case 'Cancelled':
        return 'CANCELLED';
      case 'Inprogress':
        return 'PENDING';
      case 'Rejected':
        return 'REJECTED';
      case 'Verified':
        return 'VERIFIED';
      default:
        return status as IndicatorStatusType;
    }
  };

  const getApproverName = () => {
    const approvers = autoApprovers || [];
    return approvers.length > 0
      ? approvers.map(approver => approver.Name).join(', ')
      : '';
  };

  const getAuditMessage = (entry: WorkflowStep): string => {
    if (!entry.WorkflowStatus || entry.WorkflowStatus === '') {
      return '';
    }

    if (entry.WorkflowStatus === 'Draft' && entry.EmployeeName) {
      return `${entry.EmployeeName} submitted this Draft`;
    }
    if (entry.WorkflowStatus === 'Submitted' && entry.EmployeeName) {
      return `${entry.EmployeeName} submitted this Submission`;
    }

    if (entry.WorkflowStatus === 'Pending' && entry.EmployeeName) {
      return ``;
    }

    if (entry.IsUpdatedByDelegatedTo === 1 && entry.WorkflowStatus === 'Approved') {
      return `(Delegated To) ${entry.DelegatedToEmployeeName} approved this Submission`;
    }

    if (entry.IsUpdatedByDelegatedTo === 1 && entry.WorkflowStatus === 'Rejected') {
      return `(Delegated To) ${entry.DelegatedToEmployeeName} rejected this Submission`;
    }

    if (entry.WorkflowStatus === 'Rejected') {
      // For both normal functionality and special case
      return `${entry.EmployeeName} rejected the Submission`;
    }

    if (entry.WorkflowStatus === 'Cancelled' && entry.EmployeeName) {
      return `${entry.EmployeeName} cancelled the Submission`;
    }

    if (entry.WorkflowStatus === 'Verified' && entry.EmployeeName) {
      return `${entry.EmployeeName} verified the Submission`;
    }

    if (entry.WorkflowStatus === 'Approved') {
      // Normal approval (when IsUpdatedByDelegatedTo is 0 or not set)
      return `${entry.EmployeeName} approved the Submission`;
    }

    return '';
  };

  return (
    <Box sx={{ mt: 1 }}>
      <Typography
        variant="h6"
        sx={{ mb: 1, ml: { xs: '28%', sm: '40%', md: '45%' } }}
      >
        Audit Trail
      </Typography>
      <StyledAuditBox position="relative">
        <StepLine />
        {workflowData?.map((entry, index) => {
          // Skip rendering if Status is null
          if (!entry.Status || entry.Status === 'null') {
            return null;
          }

          const auditMessage = getAuditMessage(entry);

          return (
            <Box
              key={index}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                mb: 2,
                position: 'relative',
              }}
            >
              {!(
                entry.WorkflowStatus === 'Pending' ||
                entry.WorkflowStatus === ''
              ) && (
                <>
                  <Grid container spacing={2} alignItems="center" mb={2}>
                    <Grid item xs={1} md={1}>
                      <StepDot completed={entry.Status !== 'Pending'} />
                    </Grid>
                    <Grid item xs={8} md={8}>
                      <Box>
                        <Typography variant="body2">
                          {entry.WorkflowDate} @ {entry.Time} {auditMessage}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={2} md={3} sx={{ textAlign: 'end' }}>
                      <StatusIndicator
                        type={getStatusType(entry.WorkflowStatus)}
                        label={entry.WorkflowStatus}
                      />
                    </Grid>
                  </Grid>
                </>
              )}
            </Box>
          );
        })}
      </StyledAuditBox>
    </Box>
  );
};

export default WorkflowAuditTrail;
