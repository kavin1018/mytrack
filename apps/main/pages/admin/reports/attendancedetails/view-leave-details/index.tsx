import React, { useContext, useEffect, useState } from 'react';
import { GetServerSideProps } from 'next';
import ssrModule from '@modules/ssr';
import {
  Alert,
  AlertTitle,
  Box,
  Card,
  Checkbox,
  Grid,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import router, { useRouter } from 'next/router';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import {
  faArrowLeft,
  faBan,
  faCheck,
  faEye,
  faFile,
  faFileAlt,
  faTimes,
  faTimesCircle,
  faTimesSquare,
} from '@fortawesome/free-solid-svg-icons';
import {
  getViewSubmissions,
  getDocument,
} from '@api/admin/attendenceReport';
import Button from '@mmhe/client/components/Button';
import { getApprovers, GetApproversItem } from '@api/user/change-approver';
import snackbar from '@modules/snackbar';
import { EmployeeValue } from '@components/CustomEmployeeLookup';
import UserContext from '@contexts/user/context';
import { getDecryptedItem } from '@utils/storageHelper';
import { EmployeeTooltipIcon } from '@mmhe/client';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

const mapStatusToIndicatorType = (status: string): IndicatorStatusType => {
  switch (status) {
    case 'Approved':
      return 'APPROVED';
    case 'Pending':
      return 'PENDING';
    case 'Submitted':
      return 'ACTIVE';
    case 'Verified':
      return 'VERIFIED';
    case 'Yet to Start':
      return 'INACTIVE';
    case 'Approved':
      return 'COMPLETED';
    case 'Cancelled':
      return 'CANCELLED';
    case 'Inprogress':
      return 'PENDING';
    case 'Rejected':
      return 'REJECTED';
    case 'Draft':
      return 'DRAFT';
    default:
      return status as IndicatorStatusType;
  }
};

const capitalizedStatus = (str: string | undefined) => {
  if (!str) return ''; // Return an empty string if str is undefined or null
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export interface UserLoginData {
  EmployeeId: number;
  EmployeeNo: string;
  Name: string;
  NTAccount: string;
  Email: string;
  DesignationCode: string;
  DepartmentCode: string;
  CostCentreCode: string;
  eType: string;
  eMStatus: string;
  Status: string;
  Designation: string;
  Department: string;
  Division: string;
  eGroup: string;
  Grade: string;
  Guid: string;
  'Employee Type': string;
  Role: string;
  EmployeeRole: any;
}

const formatDate = (dateString: string | number | Date) => {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-based
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function ViewSubmission() {
  const { user } = useContext(UserContext);
  const LoggedInEmployeeId = user?.employee.employeeId;
  const LoggedInEmployeeName = user?.employee.name;
  const [selectedEmployee, setSelectedEmployee] =
    useState<EmployeeValue | null>({
      employeeId: String(LoggedInEmployeeId),
      name: LoggedInEmployeeName || '',
    });
  const [userDetails, setUserDetail] = useState<UserLoginData | any>(null);
  const router = useRouter();
  const { referenceNo, submissionId } = router.query;
  const [items, setItems] = useState<any>([]);
  const [joiningDate, setJoiningDate] = useState<any>(null);
  const [relievingDate, setRelievingDate] = useState<any>(null);
  const [fileInfo, setFileInfo] = useState<any>([]);
  const [currentApprovers, setCurrentApprovers] = useState<GetApproversItem[]>(
    []
  );
  const [cancelInformation, setCancelInformation] = useState<any>([]);
  const [includePublicHoliday, setIncludePublicHoliday] = useState(false);
  const [includeOffDay, setIncludeOffDay] = useState(false);
  const [includeRestDay, setIncludeRestDay] = useState(false);
  const [confirmationDraftDialogOpen, setConfirmationDraftDialogOpen] =
    useState(false);

  const fetchItems = async () => {
    try {
      const response = await getViewSubmissions(String(referenceNo), submissionId);

      setItems(response.data.leave);
      const cancelData = response.data.leave.CancelLeave[0] || [];
      setCancelInformation(cancelData);
      setFileInfo(response.data.fileInfo);
      setIncludePublicHoliday(response.data.leave.IncludePublicHoliday);
      setIncludeOffDay(response.data.leave.IncludeOffDay);
      setIncludeRestDay(response.data.leave.IncludeRestDay);
      // fetchCurrentApprovers(String(response.data.leave.EmployeeId));
    } catch (error) {
      console.error('Error fetching submission:', error);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [referenceNo]); // Re-fetch if referenceNo changes

  const handleBack = () => {
    router.push({
      pathname: '/admin/reports/attendancedetails',
    });
  };

  
 
  const smallIconStyle = { fontSize: '0.9rem' };

  // const fetchCurrentApprovers = async (employeeId: string) => {
  //   try {
  //     const response = await getApprovers();
  //     if (response.status === 'success' && Array.isArray(response.data)) {
  //       setCurrentApprovers(response.data);
  //     } else {
  //       // If response.data is not an array, initialize with empty array
  //       setCurrentApprovers([]);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching approvers:', error);
  //     snackbar.open({ message: 'Error fetching approvers', variant: 'error' });
  //     // Initialize with empty array on error
  //     setCurrentApprovers([]);
  //   }
  // };

  useEffect(() => {
    const storedData = getDecryptedItem('userRoleData');
    setUserDetail(storedData);
    console.log('storedData', storedData);
    setJoiningDate(storedData?.DateJoin || '');
    setRelievingDate(storedData?.DateEnd || '');
  }, []);

  const handleViewDocument = async (item: any) => {
    try {
      if (item) {
        const response = await getDocument(item.FileInfoId);
        const SASUrl = response.SASUrl;

        window.open(SASUrl, '_blank'); // Open the document URL
      } else {
        snackbar.open({
          message: 'No document available to view',
          variant: 'error',
        }); // Error handling
      }
    } catch (error) {
      console.log('Error fetching issue:', error);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    }
  };

  const toolTipAdditionalInfo = [
    { label: 'Cost Centre', value: userDetails?.CostCentreCode },
    { label: 'Date of Joining', value: formatDate(joiningDate) },
    { label: 'Relieving Date', value: formatDate(relievingDate) },
  
  ];

  return (
    <>
      <Box>
        <Box sx={{ my: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {/* <IconButton
            label={''}
            icon={<FontAwesomeIcon icon={faArrowLeft} />}
            onClick={handleBack}
          /> */}
          <Typography
            sx={{
              fontWeight: 700,
              color: 'rgb(0, 131, 194)',
              fontSize: '0.875rem',
            }}
          >
            View Details
          </Typography>

          <StatusIndicator
            sx={{ textTransform: 'capitalize' }}
            type={mapStatusToIndicatorType(items.ApprovalStatus)}
            label={capitalizedStatus(items.ApprovalStatus)}
          />
          <Typography sx={{ fontSize: '.875rem', fontWeight: 600, color: 'rgb(0, 131, 194)' }}>( {referenceNo} )</Typography>
        </Box>
        <Box
          sx={{
            border: '1px solid rgba(0,0,0,.2)',
            borderRadius: '5px',
            padding: 2,
          }}
        >
          {/* Employee Information */}
          <Box>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    // color: 'rgb(0, 131, 194)',
                    fontSize: '0.875rem',
                  }}
                >
                  Employee Information
                </Typography>
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography
                  sx={{
                    fontWeight: 400,
                    fontSize: '0.875rem',
                  }}
                >
                  Employee
                </Typography>
              </Grid>
              <Grid
                item
                xs={12}
                md={4}
                display={'flex'}
                gap={1}
                alignItems={'center'}
              >
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={`${items?.EmployeeId} - ${items?.EmployeeName}`}
                />
                <EmployeeTooltipIcon
                  employeeId={String(LoggedInEmployeeId)}
                  additionalInfo={toolTipAdditionalInfo}
                />
              </Grid>
            </Grid>
          </Box>
          {/* Leave Information */}
          <Box mt={1} sx={{ borderTop: '1px solid rgba(0,0,0,.2)' }} py={1}>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    // color: 'rgb(0, 131, 194)',
                    fontSize: '0.875rem',
                  }}
                >
                  Leave Information
                </Typography>
              </Grid>
            </Grid>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} md={2}>
                <Typography>Leave Type</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={items?.LeaveTypeName}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography ml={{ xs: 0, sm: 2 }}>Sub Leave Type</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={items?.SubLeaveTypeName}
                />
              </Grid>
            </Grid>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} md={2}>
                <Typography>Start Date</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={`${items.StartDate}`}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography ml={{ xs: 0, sm: 2 }}>End Date</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={`${items.EndDate}`}
                />
              </Grid>
            </Grid>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} md={2}>
                <Typography>Start Leave Category</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={items.StartCategoryLabel}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography ml={{ xs: 0, sm: 2 }}>
                  End Leave Category
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={
                    items.StartDate === items.EndDate
                      ? ''
                      : items.EndCategoryLabel
                  }
                />
              </Grid>
            </Grid>

            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} md={2}>
                <Typography>Total Number of day(s)</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={items.TotalDays}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <Typography ml={{ xs: 0, sm: 2 }}>Holidays Included</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Box display={'flex'}>
                  <Typography display={'flex'} alignItems={'center'}>
                    <Checkbox
                      checked={includePublicHoliday}
                      disabled={true}
                      // onChange={e =>
                      //   handleIncludeHolidays('publicHoliday', e.target.checked)
                      // }
                      icon={
                        includePublicHoliday === true ? (
                          <FontAwesomeIcon
                            icon={faCheck}
                            fontSize={'1rem'}
                            color="green"
                          />
                        ) : (
                          <FontAwesomeIcon
                            icon={faTimesSquare}
                            fontSize={'1rem'}
                            // color="#002e48"
                          />
                        )
                      }
                    />
                    Public Holiday(s)
                  </Typography>
                  <Typography display={'flex'} alignItems={'center'}>
                    <Checkbox
                      checked={includeOffDay}
                      disabled={true}
                      icon={
                        includeOffDay === true ? (
                          <FontAwesomeIcon
                            icon={faCheck}
                            fontSize={'1rem'}
                            color="green"
                          />
                        ) : (
                          <FontAwesomeIcon
                            icon={faTimesSquare}
                            fontSize={'1rem'}
                            // color="#002e48"
                          />
                        )
                      }
                    />
                    Day Off
                  </Typography>
                  <Typography display={'flex'} alignItems={'center'}>
                    <Checkbox
                      checked={includeRestDay}
                      disabled={true}
                      icon={
                        includeRestDay === true ? (
                          <FontAwesomeIcon
                            icon={faCheck}
                            fontSize={'1rem'}
                            color="green"
                          />
                        ) : (
                          <FontAwesomeIcon
                            icon={faTimesSquare}
                            fontSize={'1rem'}
                            // color="#002e48"
                          />
                        )
                      }
                      // onChange={e =>
                      //   handleIncludeHoltrueidays('restDay', e.target.checked)
                      // }
                    />
                    Rest Day
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} md={2}>
                <Typography>Reason</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  InputProps={{ readOnly: true }}
                  fullWidth
                  value={items.Reason}
                />
              </Grid>
            </Grid>
            <Grid container spacing={1} alignItems={'center'}>
              <Grid item xs={12} mt={1}>
                {/* Attachments */}
                <Box sx={{ borderTop: '1px solid rgba(0,0,0,.2)' }}>
                  <Grid container spacing={1} mt={0.5}>
                    <Grid item xs={12}>
                      <Box>
                        <Box>
                          <Typography
                            sx={{
                              fontSize: '0.875rem',
                              fontWeight: 700,
                              color: '#002e48',
                            }}
                          >
                            Attachments
                          </Typography>
                        </Box>
                        <Grid container spacing={1} mt={0.5} ml={0.2}>
                          {fileInfo && fileInfo.length > 0 ? (
                            fileInfo.map((file: any) => (
                              <Grid
                                item
                                xs={12}
                                sm={12}
                                display={'flex'}
                                justifyContent={'space-between'}
                                alignItems={'center'}
                                sx={{
                                  border: '1.5px dashed rgba(0,0,0,.2)',
                                  borderRadius: '5px',
                                  padding: 1,
                                  mt: 1,
                                }}
                                key={file.FileInfoId} // Ensure unique key for each file
                              >
                                <Typography
                                  sx={{
                                    fontSize: '0.875rem',
                                    color: '#002e48',
                                  }}
                                >
                                  <FontAwesomeIcon
                                    icon={faFileAlt}
                                    style={{
                                      fontSize: '0.9rem',
                                      marginRight: '1rem',
                                      color: '#002e48',
                                    }}
                                  />
                                  {file.Filename}
                                </Typography>
                                <IconButton
                                  label={'View'}
                                  icon={<FontAwesomeIcon icon={faEye} />}
                                  onClick={() => handleViewDocument(file)}
                                  style={smallIconStyle}
                                />
                              </Grid>
                            ))
                          ) : (
                            <Typography
                              sx={{
                                fontSize: '0.875rem',
                                fontWeight: 400,
                                color: '#002e48',
                              }}
                            >
                              Attachments not found
                            </Typography>
                          )}
                        </Grid>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              </Grid>
            </Grid>
          </Box>
          {cancelInformation.CancelLeaveId &&
            items.ApprovalStatus === 'Approved' && (
              <>
                <Box
                  sx={{
                    my: 1,
                    display: 'flex',
                    alignItems: 'center',
                    borderTop: '1px solid rgba(0,0,0,.2)',
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#02e48',
                      fontSize: '0.875rem',
                      mt: 1,
                    }}
                  >
                    Cancel Leave Request{' '}
                    {/* <StatusIndicator
                label={capitalizedStatus(cancelInformation?.ApprovalStatus)}
                type={mapStatusToIndicatorType(cancelInformation?.ApprovalStatus)}
                /> */}
                  </Typography>
                </Box>
                <Box>
                  <Grid container spacing={2}>
                    <Grid
                      item
                      xs={12}
                      sm={3}
                      md={3}
                      display={'flex'}
                      alignItems={'center'}
                      gap={4}
                    >
                      <Typography sx={{ textWrap: 'nowrap' }}>
                        Start Datec
                      </Typography>
                      <TextField
                        fullWidth
                        InputProps={{ readOnly: true }}
                        label=""
                        value={formatDate(cancelInformation.StartDate)}
                      />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      sm={3}
                      md={3}
                      display={'flex'}
                      alignItems={'center'}
                      gap={4}
                    >
                      <Typography sx={{ textWrap: 'nowrap' }}>
                        End Date
                      </Typography>
                      <TextField
                        fullWidth
                        InputProps={{ readOnly: true }}
                        label=""
                        value={formatDate(cancelInformation.EndDate)}
                      />
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      sm={3}
                      md={3}
                      display={'flex'}
                      alignItems={'center'}
                      gap={4}
                    >
                      <Typography sx={{ textWrap: 'nowrap' }}>
                        Start Leave Category
                      </Typography>
                      <TextField
                        fullWidth
                        InputProps={{ readOnly: true }}
                        label=""
                        value={cancelInformation.StartCategoryLabel}
                      />
                    </Grid>
                    {/* End category */}
                    {formatDate(cancelInformation?.StartDate) !==
                      formatDate(cancelInformation?.EndDate) && (
                      <Grid
                        item
                        xs={12}
                        sm={3}
                        md={3}
                        display={'flex'}
                        alignItems={'center'}
                        gap={4}
                      >
                        <Typography sx={{ textWrap: 'nowrap' }}>
                          End Leave Category
                        </Typography>
                        <TextField
                          fullWidth
                          InputProps={{ readOnly: true }}
                          label=""
                          value={cancelInformation.EndCategoryLabel}
                        />
                      </Grid>
                    )}
                    <Grid
                      item
                      xs={12}
                      sm={3}
                      md={3}
                      display={'flex'}
                      alignItems={'center'}
                      gap={4}
                    >
                      <Typography sx={{ textWrap: 'nowrap' }}>
                        Total Days
                      </Typography>
                      <TextField
                        label={''}
                        fullWidth
                        value={cancelInformation?.TotalDays || 0}
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3} md={12}>
                      <Typography sx={{ textWrap: 'nowrap' }}>
                        Reason
                      </Typography>
                      <TextField
                        label={''}
                        fullWidth
                        value={cancelInformation?.Reason || ''}
                        rows={2}
                        multiline
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                  </Grid>
                </Box>
              </>
            )}
          {/* Routing Details */}
          {/* <Box mt={1} sx={{ borderTop: '1px solid rgba(0,0,0,.2)' }} py={1}>
            <Grid container>
              <Grid item xs={12} md={6}>
                <Grid container spacing={1} alignItems={'center'}>
                  <Grid item xs={12}>
                    <Typography
                      sx={{
                        fontWeight: 700,
                        // color: 'rgb(0, 131, 194)',
                        fontSize: '0.875rem',
                      }}
                    >
                      Routing Details
                    </Typography>
                  </Grid>
                </Grid>

                <Grid container spacing={1} alignItems={'center'}>
                  <Grid item xs={12} md={4}>
                    <Typography>Verifier 1</Typography>
                  </Grid>
                  <Grid item xs={12} md={8}>
                    <TextField
                      InputProps={{ readOnly: true }}
                      fullWidth
                      value={
                        currentApprovers.length >= 2
                          ? `${currentApprovers[0]?.employeeId}-${currentApprovers[0]?.name}`
                          : ''
                      }
                    />
                  </Grid>
                </Grid>
                <Grid container spacing={1} alignItems={'center'}>
                  <Grid item xs={12} md={4}>
                    <Typography>Verifier 2</Typography>
                  </Grid>
                  <Grid item xs={12} md={8}>
                    <TextField
                      InputProps={{ readOnly: true }}
                      fullWidth
                      value={
                        currentApprovers.length >= 3
                          ? `${currentApprovers[1]?.employeeId}-${currentApprovers[1]?.name}`
                          : ''
                      }
                    />
                  </Grid>
                </Grid>
                <Grid container spacing={1} alignItems={'center'}>
                  <Grid item xs={12} md={4}>
                    <Typography>Verifier 3</Typography>
                  </Grid>
                  <Grid item xs={12} md={8}>
                    <TextField
                      InputProps={{ readOnly: true }}
                      fullWidth
                      value={
                        currentApprovers.length >= 4
                          ? `${currentApprovers[2]?.employeeId}-${currentApprovers[2]?.name}`
                          : ''
                      }
                    />
                  </Grid>
                </Grid>
                <Grid container spacing={1} alignItems={'center'}>
                  <Grid item xs={12} md={4}>
                    <Typography>Approver</Typography>
                  </Grid>
                  <Grid item xs={12} md={8}>
                    <TextField
                      InputProps={{ readOnly: true }}
                      fullWidth
                      value={`${
                        currentApprovers[currentApprovers.length - 1]
                          ?.employeeId
                      }-${currentApprovers[currentApprovers.length - 1]?.name}`}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </Box> */}

         
        </Box>
      </Box>
      {/* {cancelInformation.CancelLeaveId && (
                    <>
                      <Box sx={{ my: 1, display: 'flex', alignItems: 'center' }}>
                        <Typography
                          sx={{
                            fontWeight: 700,
                            color: 'rgb(0, 131, 194)',
                            fontSize: '0.875rem',
                          }}
                        >
                          Cancel Information{' '}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          border: '1px solid rgba(0,0,0,.2)',
                          borderRadius: '5px',
                          p: 2,
                        }}
                      >
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={3} md={2.4}>
                            <TextField
                              InputProps={{ readOnly: true }}
                              label="Start Date"
                              value={formatDate(cancelInformation.StartDate)}
                            />
                          </Grid>
                          <Grid item xs={12} sm={3} md={2.4}>
                            <TextField
                              InputProps={{ readOnly: true }}
                              label="End Date"
                              value={formatDate(cancelInformation.EndDate)}
                            />
                          </Grid>
                          <Grid item xs={12} sm={3} md={2.4}>
                            <TextField
                              InputProps={{ readOnly: true }}
                              label="Start Leave Category"
                              value={cancelInformation.StartCategoryLabel}
                            />
                          </Grid>
                         
                          {formatDate(cancelInformation?.StartDate) !==
                            formatDate(cancelInformation?.EndDate) && (
                            <Grid item xs={12} sm={3} md={2.4}>
                              <TextField
                                InputProps={{ readOnly: true }}
                                label="End Leave Category"
                                value={cancelInformation.EndCategoryLabel}
                              />
                            </Grid>
                          )}
                          <Grid item xs={12} sm={3} md={2.4}>
                            <TextField
                              label={'Total Days'}
                              fullWidth
                              value={cancelInformation?.TotalDays || 0}
                              InputProps={{ readOnly: true }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={3} md={12}>
                            <TextField
                              label={'Reason'}
                              fullWidth
                              value={cancelInformation?.Reason || ''}
                              rows={2}
                              multiline
                              InputProps={{ readOnly: true }}
                            />
                          </Grid>
                        </Grid>
                      </Box>
                    </>
                  )} */}

    </>
  );
}
