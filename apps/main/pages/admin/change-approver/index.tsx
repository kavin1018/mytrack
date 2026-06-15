import {
  ReactNode,
  useState,
  useMemo,
  useEffect,
  useContext,
  useCallback,
} from 'react';
import { constants } from '@mmhe/core';
import Table from '@mmhe/client/components/Table';
import {
  Box,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useClientTable } from '@components/CustomTable/utils';
import {
  StatusIndicator,
  IndicatorStatusType,
} from '@mmhe/client/components/Indicator/index';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Searchbar from '@mmhe/client/components/Searchbar/index';
import CustomApproveModal from '@components/CustomApproverApproveModal';
import CustomRejectModal from '@components/RejectApproverCustomDialog';
import Button from '@mmhe/client/components/Button';
import { faCheck, faClose, faEye } from '@fortawesome/free-solid-svg-icons';
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import IconButton from '@mmhe/client/components/IconButtons/index';
import ssrModule from '@modules/ssr';
import DownloadIcon from '@mui/icons-material/Download';
import router from 'next/router';
import {
  getApproverItem,
  ApproverInfo,
  getApproverItemExcel,
  bulkUpdateStatus,
} from '@api/admin/change-approver-admin';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { GetServerSideProps } from 'next';
import { UserContext } from '@contexts/user/context';
import { getUserRoleItems } from '@api/admin/userType';
import { getDecryptedItem } from '@utils/storageHelper';
import snackbar from '@modules/snackbar';
import axios from 'axios';
export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

const ROW_HEIGHT = 35;
const TABLE_MIN_HEIGHT = 500;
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

type Item = ApproverInfo;

type ApproverItem = Item;

const BulkApprovalModal = ({
  open,
  onClose,
  items,
  condition,
  onConditionChange,
  loading,
  selectedRequests,
  setSelectedRequests,
  onBulkAction,
}: {
  open: boolean;
  onClose: () => void;
  items: any[];
  condition: any;
  onConditionChange: (condition: any) => void;
  loading: boolean;
  selectedRequests: string[];
  setSelectedRequests: React.Dispatch<React.SetStateAction<string[]>>;
  onBulkAction: (action: 'approve' | 'reject') => void;
}) => {
  const submittedItems = useMemo(
    () => items.filter(item => item.ApprovalStatus === 'Submitted'),
    [items]
  );

  const handleSelectAll = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const currentPageItems = submittedItems.slice(
        (condition.paginationModel.page - 1) *
        condition.paginationModel.pageSize,
        condition.paginationModel.page * condition.paginationModel.pageSize
      );

      if (event.target.checked) {
        const newSelected = [
          ...selectedRequests,
          ...currentPageItems.map(item =>
            item.ChangeApproverRequestId.toString()
          ),
        ];
        setSelectedRequests(Array.from(new Set(newSelected)));
      } else {
        const currentPageIds = currentPageItems.map(item =>
          item.ChangeApproverRequestId.toString()
        );
        setSelectedRequests((prev: string[]) =>
          prev.filter((id: string) => !currentPageIds.includes(id))
        );
      }
    },
    [
      submittedItems,
      condition.paginationModel,
      selectedRequests,
      setSelectedRequests,
    ]
  );

  const handleSelectOne = useCallback(
    (requestId: string) => {
      setSelectedRequests((prev: string[]) => {
        if (prev.includes(requestId)) {
          return prev.filter((id: string) => id !== requestId);
        } else {
          return [...prev, requestId];
        }
      });
    },
    [setSelectedRequests]
  );

  const isPageSelectAll = useMemo(() => {
    const currentPageItems = submittedItems.slice(
      (condition.paginationModel.page - 1) * condition.paginationModel.pageSize,
      condition.paginationModel.page * condition.paginationModel.pageSize
    );
    return currentPageItems.every(item =>
      selectedRequests.includes(item.ChangeApproverRequestId.toString())
    );
  }, [submittedItems, condition.paginationModel, selectedRequests]);

  const isIndeterminate = useMemo(() => {
    const currentPageItems = submittedItems.slice(
      (condition.paginationModel.page - 1) * condition.paginationModel.pageSize,
      condition.paginationModel.page * condition.paginationModel.pageSize
    );
    const selectedCount = currentPageItems.filter(item =>
      selectedRequests.includes(item.ChangeApproverRequestId.toString())
    ).length;
    return selectedCount > 0 && selectedCount < currentPageItems.length;
  }, [submittedItems, condition.paginationModel, selectedRequests]);

  const { tableProps } = useClientTable({
    keyword: '',
    rows: submittedItems,
    columns: [
      {
        headerName: '',
        id: 'selection',
        width: 50,
        renderHeader: () => (
          <Checkbox
            checked={isPageSelectAll}
            onChange={handleSelectAll}
            indeterminate={isIndeterminate}
          />
        ),
        renderCell: row => (
          <Checkbox
            checked={selectedRequests.includes(
              row.ChangeApproverRequestId.toString()
            )}
            onChange={() =>
              handleSelectOne(row.ChangeApproverRequestId.toString())
            }
          />
        ),
      },
      {
        headerName: 'Reference No',
        id: 'ReferenceNo',
        width: 130,
        getFilterValue: row => row.ReferenceNo ?? '',
        getSortValue: row => row.ReferenceNo ?? '',
        getSearchValue: row => row.ReferenceNo ?? '',
      },
      {
        headerName: 'Requester',
        id: 'Requestor',
        width: 240,
        getFilterValue:row => row.Requestor ?? '',
        getSortValue: row => row.Requestor ?? '',
        getSearchValue: row => row.Requestor ?? '',
      },
      {
        headerName: 'Requested Verifier 1',
        id: 'Approver1',
        width: 280,
        renderCell: row => {
          let Verifier1;
          if (row.Approver1 && row.Approver2 && row.Approver3) {
            Verifier1 = row.Approver1;
          } else if (row.Approver1 && !row.Approver2 && !row.Approver3) {
            Verifier1 = '';
          } else if (row.Approver1 && row.Approver2 && !row.Approver3) {
            Verifier1 = row.Approver1;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Verifier1}</Typography>
            </Stack>
          );
        },
        getFilterValue: row => row.Approver1 ?? '',
        getSortValue: row => row.Approver1 ?? '',
        getSearchValue: row => row.Approver1 ?? '',
      },
      {
        headerName: 'Requested Verifier 2',
        id: 'Approver2',
        width: 280,
        renderCell: row => (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{row.Approver3 ? row.Approver2 : ''}</Typography>
          </Stack>
        ),
        getFilterValue: row => row.Approver2 ?? '',
        getSortValue: row => row.Approver2 ?? '',
        getSearchValue: row => row.Approver2 ?? '',
      },
      {
        headerName: 'Requested Approver',
        id: 'Approver3',
        width: 280,
        renderCell: row => {
          let Approver;
          if (row.Approver1 && row.Approver2 && row.Approver3) {
            Approver = row.Approver3;
          } else if (row.Approver1 && !row.Approver2 && !row.Approver3) {
            Approver = row.Approver1;
          } else if (row.Approver1 && row.Approver2 && !row.Approver3) {
            Approver = row.Approver2;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Approver}</Typography>
            </Stack>
          );
        },
        getFilterValue: row => row.Approver2 ?? '',
        getSortValue: row => row.Approver3 ?? '',
        getSearchValue: row => row.Approver3 ?? '',
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 120,
        getFilterValue : (row:any) => row.ModifiedDateFormat ?? '',
        getSearchValue : (row :any) => row.ModifiedDateFormat ?? '',
        getSortValue : (row:any) => row.ModifiedDateFormat ?? '',
      },
    ],
  });

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    'approve' | 'reject' | null
  >(null);

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth>
        <DialogContent>
          <Box display={'flex'} justifyContent="center">
            <Typography
              sx={{
                fontWeight: 600,
                mb: 1,
                fontSize: '1.25rem',
              }}
            >
              Change Approver Requests{' '}
              <span style={{ color: '#05AA4B' }}>(Bulk Approval)</span>
            </Typography>
          </Box>
          <Box
            display={'flex'}
            justifyContent="end"
            alignItems={'center'}
            gap={1}
            mb={1}
          >
            <Typography
              sx={{
                mr: 'auto',
                fontSize: '0.875rem',
              }}
            >
              <span color="#002e48" style={{ fontWeight: 600 }}>
                Selected Requests :
              </span>{' '}
              {selectedRequests.length} selected
            </Typography>
            <Button
              onClick={() => {
                setPendingAction('reject');
                setConfirmDialogOpen(true);
              }}
              color="error"
              variant="contained"
              disabled={selectedRequests.length === 0}
            >
              Reject
            </Button>
            <Button
              onClick={() => {
                setPendingAction('approve');
                setConfirmDialogOpen(true);
              }}
              color="success"
              variant="contained"
              disabled={selectedRequests.length === 0}
            >
              Approve
            </Button>
          </Box>
          <Table
            {...tableProps}
            rowMinHeight={ROW_HEIGHT}
            minHeight={400}
            rows={submittedItems.map(item => ({
              id: item.ReferenceNo.toString(),
              ...item,
            }))}
            loading={loading}
            condition={condition}
            onConditionChange={onConditionChange}
            rowCount={submittedItems.length}
            noDataImageSource={'submission'}
          />
          <Box display={'flex'} justifyContent="end" mt={1}>
            <Button onClick={onClose} color="error" variant="outlined">
              Cancel
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
      >
        <DialogTitle>Confirm Action</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to{' '}
            {pendingAction === 'approve' ? 'approve' : 'reject'} the selected
            requests?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={() => setConfirmDialogOpen(false)}
            color="error"
          >
            No
          </Button>
          <Button
            variant="contained"
            color={'success'}
            onClick={() => {
              if (pendingAction) {
                onBulkAction(pendingAction);
              }
              setConfirmDialogOpen(false);
            }}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default function SubmissionList() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [maxApproverCount, setMaxApproverCount] = useState(0);
  const { user } = useContext(UserContext);
  const [totalCount, setTotalCount] = useState(0);
  const [isRoleHR, setIsRoleHR] = useState<boolean>(false);
  const [isHR, setIsHR] = useState<boolean>(false);
  const [isApprover, setIsApprover] = useState<boolean>(false);
  const [bulkApprovalOpen, setBulkApprovalOpen] = useState(false);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    'approve' | 'reject' | null
  >(null);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'ApprovalStatus',
      orderBy: 'desc' as any,
    } as SortModel, // Initialize as an empty array of SortModel type
  });

  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(
    undefined
  );
  const [customRejectOpen, setCustomRejectOpen] = useState(false);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null
  );
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [selectedReferenceNo, setSelectedReferenceNo] = useState<string | null>(
    null
  );
  const [customApproveOpen, setCustomApproveOpen] = useState(false);
  const [noDataFound, setNoDataFound] = useState(false);

  const fetchData = async (
    page: number,
    pageSize: number,
    keyword: string,
    sortModel: SortModel
  ) => {
    setLoading(true);
    try {
      const { data: response, totalCount } = await getApproverItem(
        page,
        pageSize,
        keyword,
        sortModel.sortBy,
        sortModel.orderBy.toLowerCase()
      );

      setItems(response);
      setNoDataFound(response.length === 0);

      setTotalCount(totalCount);
    } catch (err) {
      setError('An error occurred while fetching data');
      setNoDataFound(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  }, [condition.paginationModel, debouncedKeyword, condition.sortModel]);

  useEffect(() => {
    if (items.length > 0) {
      const maxCount = Math.max(...items.map(item => item.ApproverCount));
      setMaxApproverCount(maxCount);
    }
  }, [items]);

  const handleConditionChange = (newCondition: Condition) => {
    setCondition(newCondition);
  };

  const capitalizedStatus = (str: string | undefined) => {
    if (!str) return ''; // Return an empty string if str is undefined or null
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const fetchUserData = async () => {
    try {
      // const storedUserData = localStorage.getItem('userRoleData');
      const storedUserData = getDecryptedItem('userRoleData');

      if (!storedUserData) {
        console.error('No user data found in localStorage');
        return;
      }

      const parsedData = storedUserData;
      const employee = parsedData;
      console.log("employee", employee);

      // setIsHR(employee.EmployeeRole.IsHR === 1 ? true : false);
      // setIsApprover(employee.EmployeeRole.IsApprover === 1 ? true : false);
      setIsHR(employee.Role === 'HR' ? true : false);
      setIsApprover(employee.Role === 'HR' ? true : false);
      setIsRoleHR(employee.Role === 'HR' ? true : false);
    } catch (error) {
      console.log('Error fetching user data:', error);
    }
  };
  useEffect(() => {
    fetchUserData();
  }, [isRoleHR, isHR, isApprover]);

  const givePermission = () => {
    if (isRoleHR) {
      return true;
    } else if (isHR && isApprover) {
      return true;
    } else if (!isHR && isApprover) {
      return true;
    } else {
      return false;
    }
  };
  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1200),
    []
  );

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const handleApproveClick = (item: ApproverItem) => {
    setSelectedItem(item);
    setCustomApproveOpen(true);
  };

  const handleCustomApproveClose = () => {
    setCustomApproveOpen(false);
    setSelectedEmployeeId(null);
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  };

  const handleRejectClick = (item: ApproverItem) => {
    setSelectedItem(item);
    setCustomRejectOpen(true);
  };

  const handleRejectClose = () => {
    setCustomRejectOpen(false);
    setSelectedEmployeeId(null);
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  };

  const handleApproveSuccess = () => {
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  };

  const handleRejectSuccess = () => {
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
    setLoading(true);
  };

  const handleOpen = (referenceNumber: string) => {
    setSelectedProgram(referenceNumber);
    setOpen(true);
  };

  const handleCustomRejectClick = () => {
    setCustomRejectOpen(true);
  };
  const handleCustomRejectClose = () => {
    setCustomRejectOpen(false);
    fetchData(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  };

  const handleWorkflowOpen = (referenceNumber: string) => {
    setSelectedReferenceNo(referenceNumber);
    setWorkflowOpen(true);
  };

  const handleWorkflowClose = () => {
    setWorkflowOpen(false);
    setSelectedReferenceNo(null);
  };

  const handleViewScreen = (
    EmployeeId: number,
    referenceNo: any,
    requestId: any
  ) => {
    router.push(
      `/admin/change-approver/view?EmployeeId=${EmployeeId}&referenceNo=${referenceNo}&requestId=${requestId}`
    );
  };

  const handleChangeApprover = () => {
    router.push('/admin/change-approver/manualApproving');
  };

  const handleClose = () => setOpen(false);

  const initialState = {
    sortBy: 'referenceNumber',
    sortDirection: 'asc',
  };

  const { tableProps, resetCondition } = useClientTable({
    keyword,
    rows: items.map(item => ({
      id: item.ReferenceNo,
      ...item,
    })),
    columns: [
      {
        headerName: 'Reference No',
        id: 'ReferenceNo',
        width: 130,
        getFilterValue: row => row.ReferenceNo ?? '',
        getSortValue: row => row.ReferenceNo ?? '',
        getSearchValue: row => row.ReferenceNo ?? '',
      },
      {
        headerName: 'Requester',
        id: 'Requestor',
        width: 290,
        getFilterValue: row => row.Requestor ?? '',
        getSortValue: row => row.Requestor ?? '',
        getSearchValue: row => row.Requestor ?? '',
      },
      {
        headerName: 'Cost Center',
        id: 'CostCentre',
        width: 200,
        getFilterValue: row => row.CostCentre ?? '',
        getSortValue: row => row.CostCentre ?? '',
        getSearchValue: row => row.CostCentre ?? '',
      },
      {
        headerName: 'Requested Verifier 1',
        id: 'Approver1',
        width: 280,
        renderCell: row => {
          let Verifier1;
          if (row.Approver1 && row.Approver2 && row.Approver3) {
            Verifier1 = row.Approver1;
          } else if (row.Approver1 && !row.Approver2 && !row.Approver3) {
            Verifier1 = '';
          } else if (row.Approver1 && row.Approver2 && !row.Approver3) {
            Verifier1 = row.Approver1;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Verifier1}</Typography>
            </Stack>
          );
        },
        getFilterValue: row => row.Approver1 ?? '',
        getSortValue: row => row.Approver1 ?? '',
        getSearchValue: row => row.Approver1 ?? '',
      },
      {
        headerName: 'Requested Verifier 2',
        id: 'Approver2',
        width: 280,
        renderCell: row => (
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography>{row.Approver3 ? row.Approver2 : ''}</Typography>
          </Stack>
        ),
        getFilterValue: row => row.Approver2 ?? '',
        getSortValue: row => row.Approver2 ?? '',
        getSearchValue: row => row.Approver2 ?? '',
      },
      {
        headerName: 'Requested Approver',
        id: 'Approver3',
        width: 280,
        renderCell: row => {
          let Approver;
          if (row.Approver1 && row.Approver2 && row.Approver3) {
            Approver = row.Approver3;
          } else if (row.Approver1 && !row.Approver2 && !row.Approver3) {
            Approver = row.Approver1;
          } else if (row.Approver1 && row.Approver2 && !row.Approver3) {
            Approver = row.Approver2;
          }
          return (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography>{Approver}</Typography>
            </Stack>
          );
        },
        getFilterValue: row => row.Approver2 ?? '',
        getSortValue: row => row.Approver3 ?? '',
        getSearchValue: row => row.Approver3 ?? '',
      },
      {
        headerName: 'Status',
        id: 'ApprovalStatus',
        width: 120,
        renderCell: row => {
          const indicatorType = mapStatusToIndicatorType(
            row.ApprovalStatus === 'Submitted' ? 'Pending' : row.ApprovalStatus
          );
          return (
            <StatusIndicator
              sx={{ textTransform: 'capitalize' }}
              type={mapStatusToIndicatorType(indicatorType)}
              label={capitalizedStatus(indicatorType)}
            />
          );
        },
        getFilterValue: row => row.ApprovalStatus === 'Submitted' ? 'Pending' : row.ApprovalStatus,
        getSortValue: row => mapStatusToIndicatorType(row.ApprovalStatus),
        getSearchValue: row => mapStatusToIndicatorType(row.ApprovalStatus),
      },
      {
        headerName: 'Action By',
        id: 'ModifiedBy',
        width: 200,
        getFilterValue: row => row.ModifiedBy || '',
        getSortValue: row => row.ModifiedBy ?? '',
        getSearchValue: row => row.ModifiedBy ?? '',
      },
      {
        headerName: 'Remarks',
        id: 'ApprovalStatusReason',
        width: 150,
        getFilterValue: row => row.ApprovalStatusReason || '',
        getSortValue: row => row.ApprovalStatusReason ?? '',
        getSearchValue: row => row.ApprovalStatusReason ?? '',
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 180,
        getFilterValue: row => row.ModifiedDateFormat ?? '',
        getSortValue: row => row.ModifiedDateFormat ?? '',
        getSearchValue: row => row.ModifiedDateFormat ?? '',
      },
    ],
    tableProps: {},
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEye} style={smallIconStyle} />,
      label: 'Know more',
      onClick: () =>
        handleViewScreen(
          row.EmployeeId,
          row.ReferenceNo,
          row.ChangeApproverRequestId
        ),
      disabled: !givePermission(),
    },
    {
      icon: <FontAwesomeIcon icon={faCheck} style={smallIconStyle} />,
      label: 'Approve',
      onClick: () => handleApproveClick(row as ApproverItem),
      disabled: !givePermission() || row.ApprovalStatus !== 'Submitted',
    },
    {
      icon: <FontAwesomeIcon icon={faClose} style={smallIconStyle} />,
      label: 'Reject',
      onClick: () => handleRejectClick(row as ApproverItem),
      disabled: !givePermission() || row.ApprovalStatus !== 'Submitted',
    },
  ];

  const handleDownloadCsv = async () => {
    // Prepare CSV content with headers and serial numbers
    const headers = [
      'S.No',
      'Reference No',
      'Requester',
      'Cost Center',
      'Requested Verifier 1',
      'Requested Verifier 2',
      'Requested Approver',
      'Status',
      'Action By',
      'Remarks',
      'Updated On',
    ];

    const csvRows = [headers.join(',')]; // Add headers to the CSV

    const { data: response } = await getApproverItemExcel();

    response.forEach((item: any, index: any) => {
      const row = [
        index + 1, // Serial number
        item.ReferenceNo,
        item.Requestor,
        item.CostCentre,
        item.Approver1,
        item.Approver2,
        item.Approver3,
        item.ApprovalStatus,
        item.ModifiedBy,
        item.ApprovalStatusReason,
        item.ModifiedDateFormat,
      ].map(field => `"${field}"`); // Wrap each field in quotes
      csvRows.push(row.join(','));
    });

    // Join rows with newline character
    const csvString = csvRows.join('\n');

    // Create a Blob and download the CSV
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Change Approver Requests.csv';
    link.click();
  };

  const handleBulkApproval = () => {
    setBulkApprovalOpen(true);
  };

  const handleBulkAction = async (action: 'approve' | 'reject') => {
    try {
      // Implement your bulk approval/rejection API call here
      const bulkApprovalPayload = {
        ChangeApproverRequestId: selectedRequests.join(',') + '',
        ApprovalStatus: action === 'approve' ? 'Approved' : 'Rejected',
      };
      const response = await bulkUpdateStatus(bulkApprovalPayload);

      const appMsg = action === 'approve' ? 'Approved' : 'Rejected';
      const appVar = action === 'approve' ? 'success' : 'error';
      snackbar.open({
        message: `Selected Request(s) ${appMsg} Successfully`,
        variant: `${appVar}`,
      });
      setBulkApprovalOpen(false);
      setSelectedRequests([]);
      fetchData(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel
      );
    } catch (error) {
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'end',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            fontWeight: 'normal',
            marginRight: 'auto',
          }}
        >
          <Typography
            style={{
              color: 'rgb(0, 131, 194)',
              marginBottom: 1,
              fontWeight: '600',
              fontSize: '0.875rem',
            }}
          >
            Change Approver Requests
          </Typography>
        </Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Searchbar onChange={handleSearchChange} value={keyword} />

          <Tooltip title="Download">
            <DownloadIcon
              onClick={
                givePermission() ? handleDownloadCsv : e => e.preventDefault()
              }
              sx={{
                cursor: givePermission() ? 'pointer' : 'not-allowed',
                ml: 1,
                opacity: givePermission() ? 1 : 0.5,
              }}
            />
          </Tooltip>
          <Button
            color="success"
            variant="outlined"
            sx={{ ml: 1 }}
            onClick={handleBulkApproval}
            disabled={!givePermission()}
          >
            Bulk Approval
          </Button>
          <Button
            color="secondary"
            variant="contained"
            sx={{ ml: 1 }}
            onClick={handleChangeApprover}
            disabled={!givePermission()}
          >
            Change Approver
          </Button>
        </Box>
      </Box>
      <Box sx={{ position: 'relative' }}>
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.8)',
              zIndex: 1,
            }}
          >
            <CircularProgress />
          </Box>
        )}

        <Table
          {...tableProps}
          rowMinHeight={ROW_HEIGHT}
          minHeight={TABLE_MIN_HEIGHT}
          rows={items.map(item => ({
            id: item.ReferenceNo.toString(),
            ...item,
          }))}
          condition={condition}
          rowCount={totalCount}
          onConditionChange={handleConditionChange}
          getActions={getActions}
        />
      </Box>

      <CustomApproveModal
        open={customApproveOpen}
        onClose={handleCustomApproveClose}
        employeeId={selectedEmployeeId}
        item={selectedItem}
        onApproveSuccess={handleApproveSuccess}
      />

      <CustomRejectModal
        open={customRejectOpen}
        onClose={handleCustomRejectClose}
        employeeId={selectedEmployeeId}
        item={selectedItem}
        onApproveSuccess={handleRejectSuccess}
      />

      <BulkApprovalModal
        open={bulkApprovalOpen}
        onClose={() => {
          setBulkApprovalOpen(false);
          setSelectedRequests([]);
          setCondition(prev => ({
            ...prev,
            paginationModel: { page: 1, pageSize: 10 },
          }));
          // Fetch data with reset pagination
          fetchData(1, 10, debouncedKeyword, condition.sortModel);
        }}
        items={items}
        condition={condition}
        onConditionChange={handleConditionChange}
        loading={loading}
        selectedRequests={selectedRequests}
        setSelectedRequests={setSelectedRequests}
        onBulkAction={handleBulkAction}
      />
    </Box>
  );
}
