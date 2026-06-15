import React, { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  Typography,
  Tooltip,
  SvgIcon,
  useTheme,
  CircularProgress,
} from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons';
import DoubleArrowIcon from '@mui/icons-material/DoubleArrow';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faClose,
  faCommentDots,
  faPaperclip,
} from '@fortawesome/free-solid-svg-icons';
import Timeline from '@mui/lab/Timeline';
import TimelineItem, { timelineItemClasses } from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import dayjs from 'dayjs';
import { COLOR } from '@mmhe/client/constants/theme';
import { constants as c } from '@mmhe/core';
import { StatusIndicator } from '@mmhe/client';
import WorkflowAuditTrail from './WorkflowAuditTrail';
type SubmissionStatusType = keyof typeof c.SubmissionStatus;
const SubmissionStatus = c.SubmissionStatus;

type IndicatorStatusType =
  | 'Submitted'
  | 'Verified'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled'
  | 'Pending'
  | 'All';

// API Response interface
interface ApiWorkflowItem {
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
  IsUpdatedByDelegatedTo?:number;
  DelegatedToEmployeeName?:string;
  DelegatedToId?:number;
}

// Component interface (what the Timeline component expects)
interface WorkflowItem {
  WorkflowId?: number;
  WorkflowEmployeeId?: number;
  WorkflowType?: string;
  WorkflowStatus?: IndicatorStatusType | 'All';
  CurrentStatus?: string;
  EmployeeName?: string;
  WorkflowDate?: string;
  ReferenceNo?: string;
  Ageing?: string;
  WorkflowComment?: string;
  ApproveStatusReason?:string;
  IsUpdatedByDelegatedTo?:number;
  DelegatedToEmployeeName?:string;
  DelegatedToId?:number;
}

interface WorkflowData {
  status: string;
  message: string;
  statusCode: number;
  data: ApiWorkflowItem[];
}

interface WorkflowModalProps {
  open: boolean;
  onClose: () => void;
  workflowData: ApiWorkflowItem[] | WorkflowData | null; // Accept both formats
  loading: boolean;
}

type WorkflowProps = { steps: WorkflowItem[]; dateDisplayFormat?: string };

function NameComponent(props: { name: string; sx: any }) {
  const { name, sx } = props;
 
  return (
    <Typography
      sx={[
        { fontWeight: 'bold', lineHeight: 1 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {name}
    </Typography>
  );
}

const Workflow: React.FC<WorkflowProps> = ({
  steps,
  dateDisplayFormat = 'DD/MM/YYYY',
}) => {
  const theme = useTheme();

  // Find the current active step (first step without WorkflowStatus or with Pending status)
  // const index = steps.findIndex(step => 
  //   !step.WorkflowStatus || 
  //   step.WorkflowStatus === 'Pending' || 
  //   step.WorkflowStatus === 'All'
  // );
   const index = steps.findIndex(step => !step.WorkflowStatus);
  
  const cancelIndex = steps.findIndex(
    step => step.WorkflowStatus === 'Cancelled'
  );
  
  const activeStep = index === -1 ? steps.length - 1 : index - 1;
  const cancelStep = cancelIndex === -1 ? -1 : cancelIndex;

  return (
    <Box sx={{ display: 'flex' }}>
      <Timeline
        sx={{
          [`& .${timelineItemClasses.root}`]: {
            minHeight: '40px',
          },
          [`& .${timelineItemClasses.root}:before`]: {
            flex: 0,
            padding: 0,
          },
          px: { xs: 0, sm: 2 },
        }}
      >
        {steps.map((step, index) => {
          const isActive = activeStep === index;
          const isCancel = cancelStep === index;
          const isComplete =
            step.WorkflowStatus === 'Approved' ||
            step.WorkflowType === 'Approver';
          const isVerified = step.WorkflowStatus === 'Verified';
          const isRejected = step.WorkflowStatus === 'Rejected';
          const isPending = step.WorkflowStatus === 'Pending' || step.WorkflowStatus === 'All';
          const isSubmitted = step.WorkflowStatus === 'Submitted';

          return (
            <TimelineItem key={index}>
              <TimelineSeparator>
                <TimelineDot
                  variant="outlined"
                  sx={{
                    borderColor: t =>
                      isCancel
                        ? '#F36F21'
                        : isComplete
                        ? '#05AA4B'
                        : isVerified
                        ? '#F2C02B'
                        : isSubmitted
                        ? '#0083C2'
                        : isPending
                        ? '#F2C02B'
                        : index < activeStep
                        ? t.palette.tertiary.main
                        : '#7E7E7E',
                    borderWidth: '1px',
                    margin: 0,
                    p: '1px',
                  }}
                >
                  <FiberManualRecordIcon
                    sx={{
                      fontSize: '12px',
                      color: t =>
                        isCancel
                          ? '#F36F21'
                          : isComplete
                          ? '#05AA4B'
                          : isVerified
                          ? '#F2C02B'
                          : isSubmitted
                          ? '#0083C2'
                          : isPending
                          ? '#F2C02B'
                          : index < activeStep
                          ? t.palette.tertiary.main
                          : '#7E7E7E',
                    }}
                  />
                </TimelineDot>
                {steps.length - 1 !== index && (
                  <TimelineConnector
                    sx={{ width: '1px', bgcolor: '#DDDDDD' }}
                  />
                )}
              </TimelineSeparator>
              <TimelineContent
                sx={{
                  marginTop: '-5px',
                  paddingTop: 0,
                  pb: 2,
                  pr: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.5,
                  height: '110px'
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box
                    sx={{
                      display: 'block',
                      width: { xs: '70%', md: '80%' },
                    }}
                  >
                    <Typography
                      sx={{
                        fontWeight: 'bold',
                        minWidth: { xs: '100%', md: '20%' },
                        color: t =>
                          isCancel
                            ? '#F36F21'
                            : isComplete
                            ? '#05AA4B'
                            : isVerified
                            ? '#F2C02B'
                            : isSubmitted
                            ? '#0083C2'
                            : isPending
                            ? '#F2C02B'
                            : index < activeStep
                            ? t.palette.tertiary.main
                            : '#7E7E7E',
                        lineHeight: 1,
                      }}
                    >
                      {step.WorkflowType}
                    </Typography>
                    {/* <Box mt={1}>
                      {step.EmployeeName && (
                        <NameComponent
                          name={step.EmployeeName}
                          sx={{
                            color: index > activeStep ? '#7E7E7E' : undefined,
                            display: { xs: 'block' },
                          }}
                        />
                      )}
                    </Box> */}
                    <Box mt={1}>
                      {/* {step.EmployeeName && (
                        <NameComponent
                          name={step.EmployeeName}
                          sx={{
                            color: index > activeStep ? '#7E7E7E' : undefined,
                            display: { xs: 'block' },
                          }}
                        />
                      )} */}
                        {step.DelegatedToEmployeeName && (
                          <Box
                          display="block"
                          alignItems="center"
                          sx={{
                            flexDirection: {
                              xs: 'column', // On small devices, stack vertically
                              sm: 'column',    // On larger devices, display in a row
                            },
                            alignItems: {
                              xs: 'flex-start', // Align left on small
                              sm: 'center',     // Center on large
                            },
                            gap: 1, // Adds spacing between items
                          }}
                        >
                          <NameComponent
                          name={step.EmployeeName || ''}
                          sx={{
                            color: index > activeStep ? '#7E7E7E' : undefined,
                            display: { xs: 'block' },
                          }}
                        />
                          <DoubleArrowIcon sx={{ color: 'green', fontSize: 18, mx: { xs: 0, sm: 1 },rotate:'90deg' }} />
                          <Box>
                            <Typography variant="caption" color="textSecondary">
                              Delegated To
                            </Typography>
                            <Typography variant="body2" fontWeight="bold">
                              {step.DelegatedToEmployeeName}
                            </Typography>
                          </Box>
                        </Box>
                        ) || (
                          <>
                            <NameComponent
                          name={step.EmployeeName || ''}
                          sx={{
                            color: index > activeStep ? '#7E7E7E' : undefined,
                            display: { xs: 'block' },
                          }}
                        /> {step.DelegatedToEmployeeName}
                          </>
                        )}
                    </Box>
                  </Box>

                  <Box sx={{ flex: 1, flexBasis: 180, width: '100%' }}>
      
                     {step?.WorkflowStatus && (
                      <StatusIndicator
                        label={
                          step.WorkflowStatus === 'Pending'
                            ? 'Pending'
                            : SubmissionStatus[
                                step.WorkflowStatus.toUpperCase() as keyof typeof SubmissionStatus
                              ]
                        }
                        type={
                          step.WorkflowStatus === 'All'
                            ? undefined // Handle "ALL" separately
                            : (step.WorkflowStatus.toUpperCase() as keyof typeof SubmissionStatus)
                        }
                        sx={{
                          color: t =>
                            // step.WorkflowStatus !== 'Draft' &&
                            step.WorkflowStatus !== 'Cancelled' &&
                            step.WorkflowStatus !== 'Verified' &&
                            step.WorkflowStatus !== 'Approved' &&
                            step.WorkflowStatus !== 'Rejected' &&
                            step.WorkflowStatus !== 'Submitted' &&
                            step.WorkflowStatus !== 'Pending' &&
                            step.WorkflowStatus !== 'All'
                              ? t.palette.tertiary.main
                              : undefined,
                          backgroundColor: t =>
                            // step.WorkflowStatus !== 'Draft' &&
                            step.WorkflowStatus !== 'Cancelled' &&
                            step.WorkflowStatus !== 'Verified' &&
                            step.WorkflowStatus !== 'Approved' &&
                            step.WorkflowStatus !== 'Rejected' &&
                            step.WorkflowStatus !== 'Submitted' &&
                            step.WorkflowStatus !== 'Pending' &&
                            step.WorkflowStatus !== 'All'
                              ? COLOR.TERTIARY_BG
                              : undefined,
                        }}
                        // type={step.WorkflowStatus}
                      />
                    )}
                    <Box mt={0.5}>
                      <Typography sx={{ width: { xs: '100%' } }}>
                        {step.WorkflowDate}
                      </Typography>
                    </Box>
                    {/* Comment */}
                    <Box mt={0.5}>
                      {step.ApproveStatusReason && step.ApproveStatusReason !== '' && (
                        <Tooltip
                          placement="right"
                          slotProps={{
                            tooltip: {
                              sx: {
                                color: theme.palette.secondary.main,
                                borderRadius: `10px`,
                                backgroundColor: 'white',
                                border: `1px solid ${COLOR.BORDER}`,
                              },
                            },
                          }}
                          title={step.ApproveStatusReason}
                        >
                          <SvgIcon
                            fontSize="small"
                            color="primary"
                            sx={{ fontSize: 15 }}
                          >
                            <FontAwesomeIcon
                              icon={faCommentDots}
                              color={theme.palette.primary.main}
                            />
                          </SvgIcon>
                        </Tooltip>
                      )}
                    </Box>
                    <Box>
                      {step.Ageing !== undefined && step.Ageing !== '' && cancelIndex === -1 ? (
                        <Typography
                          sx={{
                            fontWeight: 'bold',
                            color: t => t.palette.tertiary.main,
                          }}
                        >
                          {`${step.Ageing} ${
                            Number(step.Ageing) > 1 && step.Ageing !== ''
                              ? 'Day(s)'
                              : Number(step.Ageing) === 1
                              ? 'Day'
                              : Number(step.Ageing) === 0
                              ? 'Day'
                              : ''
                          }`}
                        </Typography>
                      ) : (
                        <Typography>{``}</Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              </TimelineContent>
            </TimelineItem>
          );
        })}
      </Timeline>
    </Box>
  );
};

const WorkflowModal: React.FC<WorkflowModalProps> = ({
  open,
  onClose,
  workflowData,
  loading,
}) => {
  // Function to convert API data to component format
  const convertApiDataToWorkflowItems = (apiData: ApiWorkflowItem[]): WorkflowItem[] => {
    return apiData.map(item => ({
      WorkflowId: item.WorkflowId,
      WorkflowEmployeeId: item.WorkflowEmployeeId,
      WorkflowType: item.WorkflowType,
      WorkflowStatus: (item.WorkflowStatus) as IndicatorStatusType,
      CurrentStatus: item.CurrentStatus,
      EmployeeName: item.EmployeeName,
      WorkflowDate: item.WorkflowDate ||'',
      ReferenceNo: item.ReferenceNo,
      Ageing: item.Ageing?.toString(),
      WorkflowComment: item.WorkflowComment,
      ApproveStatusReason:item.ApproveStatusReason,
      IsUpdatedByDelegatedTo:item.IsUpdatedByDelegatedTo,
      DelegatedToEmployeeName:item.DelegatedToEmployeeName,
      DelegatedToId:item.DelegatedToId
    }));
  };

  // Handle different data formats
  let workflowItems: WorkflowItem[] = [];
  
  if (workflowData) {
    if (Array.isArray(workflowData)) {
      // Direct array format
      workflowItems = convertApiDataToWorkflowItems(workflowData);
    } else if (workflowData.data && Array.isArray(workflowData.data)) {
      // Wrapped in response object format
      workflowItems = convertApiDataToWorkflowItems(workflowData.data);
    }
  }

  // Sort workflow items by workflow order
  const sortedWorkflowItems = workflowItems.sort((a, b) => {
    const getOrder = (type: string) => {
      if (type === 'Requester') return 1;
      if (type?.includes('Verifier')) return 2;
      if (type === 'Approver') return 3;
      return 4;
    };
    
    return getOrder(a.WorkflowType || '') - getOrder(b.WorkflowType || '');
  });


  return (
    <Box>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', pr: 5 }}>
          <DialogTitle sx={{ ml: { xs: '28%', sm: '40%', md: '45%' } }}>
            Workflow
          </DialogTitle>
          <IconButton
            label="Close"
            icon={
              <FontAwesomeIcon
                color="rgb(214, 0, 0)"
                style={{ width: '22px', height: '20px' }}
                icon={faClose}
              />
            }
            onClick={onClose}
          />
        </Box>

        <DialogContent>
          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
              <CircularProgress />
            </Box>
          ) : workflowItems.length > 0 ? (
            <>
            <Workflow steps={sortedWorkflowItems} />
            <WorkflowAuditTrail 
              workflowData={workflowData as any[]} 
           
            />
            </>
          ) : (
            <Typography>No workflow data available.</Typography>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default WorkflowModal;