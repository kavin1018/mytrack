import {
  Box,
  Card,
  Checkbox,
  Grid,
  Typography,
  List,
  ListItem,
  ListItemText,
  Tooltip,
  styled,
  TooltipProps,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  FormControl,
  Stack,
  MenuItem,
  InputLabel,
} from '@mui/material';
import { IconButton as MyIconButton } from '@mui/material';
import ReactDOM from 'react-dom';

import logoImage from '../../../../admin/assets/img/logo_pdf.jpg';
import TravelReportPDF from './TravelReportPDF'
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Select as MySelect } from '@mui/material';
import { draftItem } from '@api/admin/travelDetails/travelDetails';
import axios from 'axios';
import { Menu } from '@mui/material';
import { faEllipsisVertical } from '@fortawesome/free-solid-svg-icons';
import CloseIcon from '@mui/icons-material/Close';
import CircularProgress from '@mui/material/CircularProgress';

import React, { useEffect, useState, useContext, useRef, use } from 'react';
import {
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  Select,
  TextField,
} from '@mmhe/client';
import AddIcon from '@mui/icons-material/Add';
import { UserContext } from '@contexts/user/context';
import ssrModule from '@modules/ssr';
import Button from '@mmhe/client/components/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEye,
  faMinus,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import IconButton from '@mmhe/client/components/IconButtons';
import { useRouter } from 'next/router';
import { useClientTable } from '@components/CustomTable/utils';
import SvgDeleteIcon from '../../../../assets/actionIcons/delete.svg';
import { GetServerSideProps } from 'next';
import { getPurposeData, PurOption } from '@api/admin/travelDetails/purpose';
import { TrOption } from '@api/admin/travelDetails/travelMode';
import { Approver, UserData } from '@api/admin/travelDetails/travel';
import snackbar from '@modules/snackbar';
import { CompanyOption } from '@api/admin/travelDetails/flightentitlement';

// Import the necessary types
import { ButtonProps } from '@mui/material/Button';
import { getTodoById } from '@api/user/todos';
import { getSubmissionView } from '@api/admin/travelDetails/travelDetails';
import {
  IndicatorStatusType,
  StatusIndicator,
} from '@mmhe/client/components/Indicator/index';
import ItinearyTable from './ItinearyTable';
import ColequeTable from './ColequeTable';
import CustomCancelModal from '@components/CustomCancelModal';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type TravelHeaderProps = {
  mode: 'create' | 'view' | 'view2';
};

type ColequeItem = {
  id: number;
  empName: string;
  department: string;
};

type ItinearyItem = {
  id: number;
  isExpanded: boolean;
  formData: {
    selectedDate: Date;
    selectedTransport: string;
    selectedHotelName: string;
    selectedArrangement: number;
    selectedDateCheckIn: Date;
    selectedDateCheckOut: Date;
    selectedRemarks: string;
  };
};

type EmpItem = {
  id: any;
  empIdName: string;
  position: string;
  department: string;
  costCenter: string;
};

// index.tsx
type Item = {
  id: any;
  hotelName: string;
  arrangement: number;
  datecheckin: string;
  datecheckout: string;
  remarks: string;
  transport: string;
  date: Date | string;
  activity: string; // Add this
  time: any; // Add this
  TravelModeId?: string | number; // Add this if needed
  ServiceProvider: any;
};

interface Attachments {
  name: string;
  size: number;
  type: string;
  file: File;
}

type ButtonLinkProps = ButtonProps & {
  target?: string;
  rel?: string;
  download?: string;
};
const InfoRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'start',
  marginBottom: theme.spacing(0.5), // Adds spacing between rows
}));

const InfoLabel = styled(Typography)(({ theme }) => ({
  color: 'white',
  width: 180,
  marginBottom: theme.spacing(0.5),
}));

const InfoValue = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(0.5),
  width: 180,
  color: 'white',
}));

const CustomTooltip = styled(({ className, ...props }: TooltipProps) => (
  <Tooltip {...props} classes={{ popper: className }} />
))(({ theme }) => ({
  '& .MuiTooltip-tooltip': {
    backgroundColor: 'transparent',
    padding: 0,
    maxWidth: 400,
  },
}));

const TooltipContent = styled(Card)(({ theme }) => ({
  backgroundColor: '#002E48',
  color: 'white',
  padding: theme.spacing(1.5),
  borderRadius: 0,
  width: 380,
  maxWidth: 400,
}));

interface TypeOption {
  label: string;
  value: number;
}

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

const Index: React.FC<TravelHeaderProps> = ({ mode }) => {



  const [payloadForm, setPayloadForm] = useState<any>();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isRevertingToDraft, setIsRevertingToDraft] = useState(false);
  const [auditTrailData, setAuditTrailData] = useState<any[]>([]);
  const [cashAdvanceTrailData, setCashAdvanceTrailData] = useState<any[]>([]);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isLoadingAuditTrail, setIsLoadingAuditTrail] = useState(false);

  const [customApproveOpen, setCustomApproveOpen] = useState(false);

  const router = useRouter();
  const { referenceNo } = router.query;
  const { CAStatus } = router.query;
  const [items, setItems] = useState<Item[]>([]);
  const [selectedApprover, setSelectedApprover] = useState<
    { id: string; name: string }[]
  >([]);
  const [colequeItems, setColequeItems] = useState<ColequeItem[]>([]);

  const [allDestinationOptions, setAllDestinationOptions] = useState<
    Array<{ label: string; value: number }>
  >([]);

  const [malaysiaTravelOptions, setMalaysiaTravelOptions] = useState<
    TypeOption[]
  >([]);
  const [allTravelOptions, setAllTravelOptions] = useState<TypeOption[]>([]);

  const [JobNoOption, setJobNoOption] = useState<
    Array<{ type: string; label: string; value: number }>
  >([]);
  const [SelectedJobNo, setSelectedJobNo] = useState<string | null>('');
  const [TypeOption, setTypeOption] = useState<
    Array<{ label: string; value: string }>
  >([]);

  const [HotelNameOption, setHotelNameOption] = useState<
    Array<{ label: string; value: number }>
  >([]);

  const [DestinationTypeOption, setDestinationTypeOption] = useState<
    Array<{ label: string; value: number }>
  >([]);
  const [selectedDestinationType, setSelectedDestinationType] = useState<
    string | null
  >('');

  const [DestinationTypeOption1, setDestinationTypeOption1] = useState<
    Array<{ label: string; value: number }>
  >([]);
  const [selectedDestinationType1, setSelectedDestinationType1] = useState<
    string | null
  >('');

  const [travelFromOptions1, setTravelFromOptions1] = useState<
    Array<{ label: string; value: string }>
  >([]);
  const [travelFromOptions, setTravelFromOptions] = useState<
    Array<{ label: string; value: string }>
  >([]);
  const [selectedTravelFrom, setSelectedTravelFrom] = useState<string | null>(
    ''
  );
  const [travelToOptions, setTravelToOptions] = useState<
    Array<{ label: string; value: string }>
  >([]);
  const [selectedTravelTo, setSelectedTravelTo] = useState<string | null>('');
  const [selectedTravelTo1, setSelectedTravelTo1] = useState<string | null>('');
  const [travelOptions, setTravelOptions] = useState<TypeOption[]>([]);
  const [travelOptions1, setTravelOptions1] = useState<TypeOption[]>([]);
  const [selectedtraveloptions, setSelectedtraveloptions] = useState<
    string | null
  >('');


  // fetch approvers
  const formatApproversList = (approvers: Approver[]) => {
    if (!approvers.length) return null;

    const approverNames = approvers.map(a => a.name).join(', ');
    return `${approvers.length} approver(s): ${approverNames}`;
  };


  const fetchApprovers = async () => {
    // Get employee ID from user context
    const employeeId = user?.employee?.employeeId;
    if (!employeeId) {
      console.error('Employee ID not available');
      snackbar.open({
        message: 'Employee information not available',
        variant: 'error',
      });
      return;
    }


    const requireCashAdvance = formState.RequireCashAdvance === true;





    try {
      // Always fetch normal workflow approvers
      const normalResponse = await axios.get(`${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/workflow`, {
        params: {
          ReferenceNo: referenceNo
        },
        withCredentials: true
      });

      // Process normal approvers with status
      const normalApprovers = normalResponse.data.status === 'success'
        ? normalResponse.data.data.map((item: any) => ({
          employeeId: item.Approver,
          name: item.ApproverName || item.RequestorName,
          email: item.ApproverEmail,
          approverType: item.ApproverType,
          department: item.Department,
          type: 'Approver',
          status: item.Status
        })) || []
        : [];

      setDynamicApprovers(normalApprovers);

      // Only fetch cash advance approvers if cash advance is required
      if (requireCashAdvance) {
        const cashAdvanceResponse = await axios.get(`${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/cash-advance/workflow`, {
          params: {
            ReferenceNo: referenceNo
          },
          withCredentials: true
        });

        // Process cash advance approvers with status
        const cashAdvanceApprovers = cashAdvanceResponse.data.status === 'success'
          ? cashAdvanceResponse.data.data.map((item: any) => ({
            employeeId: item.Approver,
            name: item.ApproverName || item.RequestorName,
            email: item.ApproverEmail,
            approverType: item.ApproverType,
            department: item.Department,
            type: 'Approver',
            role: item.Role,
            status: item.Status
          })) || []
          : [];

        setCashAdvanceApprovers(cashAdvanceApprovers);
      } else {
        // Clear cash advance approvers if not required
        setCashAdvanceApprovers([]);
      }
    } catch (error) {
      console.error('Error fetching approvers:', error);
      snackbar.open({
        message: 'Failed to load approvers',
        variant: 'error',
      });
      setDynamicApprovers([]);
      setCashAdvanceApprovers([]);
    } finally {
      setIsLoadingApprovers(false);
    }

  };
  // 

  const [travelToOptions1, setTravelToOptions1] = useState<
    Array<{ label: string; value: string }>
  >([]);

  const empitems: EmpItem[] = [
    {
      id: 1,
      empIdName: '260781-Sam',
      position: 'CEO',
      department: 'CS',
      costCenter: 'ABT',
    },
  ];
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const handleCheckboxChange = (rowId: number) => {
    setSelectedRows((prev: number[]) =>
      prev.includes(rowId) ? prev.filter(id => id !== rowId) : [...prev, rowId]
    );
  };

  // cost center fetch

  // Add this state inside your component
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoadingUserData, setIsLoadingUserData] = useState(false);

  const [submission, setSubmission] = useState<any>('');
  const [formState, setFormState] = useState<any>({
    selectedProject: '',
    TravelId: 0,
    Iscolleague: false,
    NoofPerson: 0,
    RequesterType: 0,
    ReferenceNo: '',
    EmployeeId: 0,
    EmployeeName: '',
    PurposeId: 0,
    CostAllocation: '',
    CostAllocationName: '',
    TravelTypeId: 0,
    TravelTypeDetailId: 0,
    Country: '',
    TravelFromCountry: '',
    TravelFrom: '',
    TravelTo: '',
    StartDate: '',
    EndDate: '',
    Numberofdays: 0,
    FlightEntitlementId: 0,
    RequireAccomodation: '',
    RequireCashAdvance: false,
    CAAmountRequired: 0,
    CADate: '',
    TravelRemarks: '',
    AttachmentId: 0,
    SubmissionType: '',
    SaveType: '',
  });

  const CostAllocationSelect = ({ form }: { form: any }) => {
    return (
      <Grid item xs={12} sm={3}>
        <TextField label="Cost Allocation" value={formState.CostAllocation} />
      </Grid>
    );
  };


  // workflow for approvers
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [workflowModalOpen, setWorkflowModalOpen] = useState(false);
  const [selectedWorkflowType, setSelectedWorkflowType] = useState<'normal' | 'cashAdvance' | null>(null);
  const [isLoadingApprovers, setIsLoadingApprovers] = useState(false);
  const [dynamicApprovers, setDynamicApprovers] = useState<Approver[]>([]);
  const [cashAdvanceApprovers, setCashAdvanceApprovers] = useState<Approver[]>([]);

  // Add these handler functions
  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleWorkflowSelection = async (workflowType: 'normal' | 'cashAdvance') => {
    try {
      setSelectedWorkflowType(workflowType);

      // Only fetch approvers if we haven't already
      if (dynamicApprovers.length === 0 && cashAdvanceApprovers.length === 0) {
        await fetchApprovers();
      }

      setWorkflowModalOpen(true);
      handleMenuClose();
    } catch (error) {
      console.error('Error handling workflow selection:', error);
    }
  };

  useEffect(() => {
    if (formState.EmployeeId && formState.TravelTypeId) {
      fetchApprovers();
    }
  }, [formState.EmployeeId, formState.TravelTypeId]);


  const handleWorkflowModalClose = () => {
    setWorkflowModalOpen(false);
    setSelectedWorkflowType(null);
  };

  // Add this helper function

  // 

  const {
    tableProps,
    renderExcelIcon,
    resetCondition,
    downloadCsv,
    exportData,
  } = useClientTable({
    rows: empitems,
    columns: [
      {
        headerName: '',
        id: 'actions',
        width: 50,
        renderCell: row => (
          <Box sx={{ display: 'flex' }}>
            <Checkbox
              checked={selectedRows.includes(row.id)}
              onChange={() => handleCheckboxChange(row.id)}
            />
          </Box>
        ),
      },

      {
        headerName: 'Employee ID - Staff Name',
        id: 'empIdName',
        width: 250,
        getFilterValue: row => row.empIdName,
        getSortValue: row => row.empIdName,
        getSearchValue: row => row.empIdName,
      },
      {
        headerName: 'Position',
        id: 'position',
        width: 250,
        getFilterValue: row => row.position,
        getSortValue: row => row.position,
        getSearchValue: row => row.position,
      },
      {
        headerName: 'Department',
        id: 'department',
        width: 250,
        getFilterValue: row => row.department,
        getSortValue: row => row.department,
        getSearchValue: row => row.department,
      },
      {
        headerName: 'Cost Center',
        id: 'costCenter',
        width: 250,
        getFilterValue: row => row.costCenter,
        getSortValue: row => row.costCenter,
        getSearchValue: row => row.costCenter,
      },
    ],
    tableProps: {},
  });

  const [itinearyForm, setItinearyForm] = useState<ItinearyItem[]>([]);

  const [addPeople, setAddPeople] = useState({
    selectedPersonCount: 0,
    selectedPersons: [''],
  });

  const [isModelOpen, setIsModelOpen] = useState({
    modelOpen: false,
    empOpen: true,
    itinearyOpen: true,
    itinearyPopup: false,
    itinearyContentOpen: true,
    estimatedCostOpen: true,
    cashAdvanceOpen: true,
    modeofPaymentOpen: true,
    isColequeModalOpen: false,
    draftOptionsOpen: false,
    submitOptionsOpen: false,
  });

  const handlePopup = (key: keyof typeof isModelOpen) => {
    setIsModelOpen(prevState => ({ ...prevState, [key]: !prevState[key] }));
  };

  const [travelTypeOptions, setTravelTypeOptions] = useState<CompanyOption[]>(
    []
  );

  // Define TypeOption interface to fix TypeScript errors
  interface TypeOption {
    label: string;
    value: number | string;
    [key: string]: any; // Allow other properties while maintaining type safety
  }

  // ... existing code ...
  interface ValidationErrors {
    // selectedRemarks?: boolean;
    [key: string]: boolean | undefined;
  }
  const [PurposeOptions, setPurposeOptions] = useState<PurOption[]>([]);

  useEffect(() => {
    const fetchPurposeData = async () => {
      try {
        const options = await getPurposeData();

        setPurposeOptions(options);
      } catch (error) {
        console.error('Error travel type detail options :', error);
        snackbar.open({
          message: 'Failed to load travel type detail',
          variant: 'error',
        });
      }
    };
    fetchPurposeData();
  }, []);
  const [TravelModeOptions, setTravelModeOptions] = useState<TrOption[]>([]);

  const { user } = useContext(UserContext);

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {}
  );

  // First, define proper TypeScript interfaces
  interface FormData {
    selectedColeque: string;
    Numberofdays: string;
    selectedPurpose: string;
    selectedProject: string;
    selectedCostCenter: string;
    SelectedJobNo: string;
    SelectedType: string;
    selectedTravelType: string;
    selectedTravelTypeDetails: string;
    selectedCountry: string;
    selectedTravelFromCountry: string;
    selectedTravelFrom: string;
    selectedTravelTo: string;
    selectedDateFromTo: Date[];
    selectedDays: string;
    selectedFlightEntitlement: string;
    selectedManagedBy: string;
    selectedRequireAccomodation: string;
    selectedCashAdvance: string;
    selectedAmoutRequired: string;
    selectedAproveDate: Date[]; // Allow both Date and null
    selectedRemarks: string;
  }

  interface TravelFormItem {
    id: number;
    isExpanded: boolean;
    formData: FormData;
  }

  // Update your state declaration with proper typing
  const [travelForm, setTravelForm] = useState<TravelFormItem[]>([
    {
      id: 1,
      isExpanded: true,
      formData: {
        selectedColeque: '',
        Numberofdays: '',
        selectedPurpose: '',
        selectedProject: '',
        selectedCostCenter: '',
        SelectedJobNo: '',
        SelectedType: '',
        selectedTravelType: '',
        selectedTravelTypeDetails: '',
        selectedCountry: '',
        selectedTravelFromCountry: '',
        selectedTravelFrom: '',
        selectedTravelTo: '',
        selectedDateFromTo: [new Date(), new Date()],
        selectedDays: '',
        selectedFlightEntitlement: '',
        selectedManagedBy: '',
        selectedRequireAccomodation: '',
        selectedCashAdvance: '',
        selectedAmoutRequired: '',
        selectedAproveDate: [new Date()], // This can now be Date | null
        selectedRemarks: '',
      },
    },
  ]);



  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const generatePDFReport = async () => {
    if (isExportingPdf) return;

    if (auditTrailData.length === 0 && cashAdvanceTrailData.length === 0) {
      await fetchAuditTrailData();
    }

    // Define PDF dimensions and margins (in mm)
    const pdfConfig = {
      pageWidth: 210, // A4 width
      pageHeight: 297, // A4 height
      margins: {
        top: 5,
        bottom: 15,
        left: 15,
        right: 15,
      },
      contentWidth: 180, // pageWidth - (margins.left + margins.right)
    };

    // Create styled container for consistent rendering
    const pdfContainer = document.createElement('div');
    pdfContainer.style.cssText = `
    width: 1500px;
    padding: 0;
    background-color: #ffffff;
    font-family: Arial, sans-serif;
    line-height: 1.5;
    display: flex;
    flex-direction: column;
  `;
    document.body.appendChild(pdfContainer);

    try {
      setIsExportingPdf(true);

      // Create styled PDF component
      const pdfComponent = (
        <div
          style={{
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px', // Consistent spacing between sections
          }}
        >
          <TravelReportPDF
            formState={formState}
            travelForm={travelForm}
            colequeItems={colequeItems}
            items={items}
            PurposeOptions={PurposeOptions}
            submission={submission}
            referenceNo={referenceNo as string}
            auditTrailData={auditTrailData}
            cashAdvanceTrailData={cashAdvanceTrailData}
          />
        </div>
      );

      // Use ReactDOM.render instead of createRoot
      // eslint-disable-next-line react/no-deprecated
      ReactDOM.render(pdfComponent, pdfContainer);
      await new Promise(resolve => setTimeout(resolve, 500)); // Wait for render

      snackbar.open({
        message: 'PDF report generated successfully',
        variant: 'success',
      });

      // Calculate dimensions
      const contentHeightPx = pdfContainer.scrollHeight;
      const pxToMm = pdfConfig.contentWidth / pdfContainer.offsetWidth;
      const contentHeightMm = contentHeightPx * pxToMm;
      const contentPerPage =
        pdfConfig.pageHeight -
        (pdfConfig.margins.top + pdfConfig.margins.bottom);
      const totalPages = Math.ceil(contentHeightMm / contentPerPage);

      // Initialize PDF
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      // Process content in page-sized chunks
      for (let pageNum = 0; pageNum < totalPages; pageNum++) {
        if (pageNum > 0) {
          pdf.addPage();
        }

        // Calculate position for current chunk
        const yStart = pageNum * (contentPerPage / pxToMm);
        const heightPx = Math.min(
          contentPerPage / pxToMm,
          contentHeightPx - yStart
        );

        // Render current page
        const canvas = await html2canvas(pdfContainer, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          windowWidth: 1500,
          height: heightPx,
          y: yStart,
          scrollY: -yStart,
        });

        try {
          // Convert to image with consistent dimensions
          const contentDataUrl = canvas.toDataURL('image/jpeg', 1.0);

          // Add image to PDF with consistent positioning
          pdf.addImage(
            contentDataUrl,
            'JPEG',
            pdfConfig.margins.left,
            pdfConfig.margins.top,
            pdfConfig.contentWidth,
            (canvas.height * pdfConfig.contentWidth) / canvas.width,
            undefined,
            'FAST'
          );

          // Optional: Add page numbers
          pdf.setFontSize(10);
          pdf.text(
            `Page ${pageNum + 1} of ${totalPages}`,
            pdfConfig.pageWidth / 2,
            pdfConfig.pageHeight - 10,
            { align: 'center' }
          );
        } catch (imgError) {
          console.error('Error adding page to PDF:', imgError);
          throw new Error(`Failed to add page ${pageNum + 1} to PDF`);
        }
      }



      // Generate and open PDF
      const pdfBlob = pdf.output('blob');
      const pdfURL = URL.createObjectURL(pdfBlob);
      window.open(pdfURL, '_blank');

      // Show success snackbar


    } catch (error) {
      console.error('Error generating PDF:', error);
      // Show error snackbar
      snackbar.open({
        message: 'Failed to generate PDF. Please try again.',
        variant: 'error',
      });
    } finally {
      setIsExportingPdf(false);

      // Clean up: remove the temporary container
      // eslint-disable-next-line react/no-deprecated
      ReactDOM.unmountComponentAtNode(pdfContainer);
      document.body.removeChild(pdfContainer);
    }
  };







  const handleCollapseToggle = (id: number) => {
    console.log('toggleid', id);
    console.log('travel form Expand', travelForm);
    setTravelForm(
      travelForm.map(form =>
        form.id === id ? { ...form, isExpanded: !form.isExpanded } : form
      )
    );
    console.log('travel form Expand', travelForm);
  };

  const handleResetToDraft = async () => {
    if (!referenceNo) {
      snackbar.open({
        message: 'Reference number not found',
        variant: 'error',
      });
      return;
    }

    // Convert referenceNo to string if it's an array
    const refNo = Array.isArray(referenceNo) ? referenceNo[0] : referenceNo;

    if (!refNo) {
      snackbar.open({
        message: 'Invalid reference number',
        variant: 'error',
      });
      return;
    }

    try {
      setIsRevertingToDraft(true);

      const response = await draftItem(refNo, {
        ReferenceNo: refNo,
      });

      if (response.status === 'success' || response.statusCode === 200) {
        snackbar.open({
          message: response.message || 'Successfully reverted to draft',
          variant: 'success',
        });

        // Redirect to submissions page with draft tab
        router.push({
          pathname: '/user/submissions',
          query: { tab: 'Draft' },
        });
      } else {
        snackbar.open({
          message: response.message || 'Failed to revert to draft',
          variant: 'error',
        });
      }
    } catch (error: any) {
      console.error('Error reverting to draft:', error);
      snackbar.open({
        message: error?.response?.data?.message || 'Failed to revert to draft',
        variant: 'error',
      });
    } finally {
      setIsRevertingToDraft(false);
    }
  };
  const [apiAttachments, setApiAttachments] = useState<any[]>([]);

  const fetchItems = async (): Promise<void> => {
    try {
      console.log('Fetching submission with referenceNo:', referenceNo);

      const response = await getSubmissionView(String(referenceNo));
      console.log('API response:', response);
      setPayloadForm(response.getWorkApproverDetails);

      const travelApiResponse = response.getTravelData;
      if (response.FileInfo) {
        setApiAttachments(response.FileInfo);
      }

      setFormState(response.getTravelData);
      setSubmission(response.getWorkApproverDetails);
      await fetchAuditTrailData();

      // Helper function to safely parse dates
      const parseDate = (
        dateString: string | null | undefined
      ): Date | null => {
        if (!dateString) return null;

        try {
          const date = new Date(dateString);
          // Check if the date is valid
          if (isNaN(date.getTime())) {
            console.warn('Invalid date string:', dateString);
            return null;
          }
          return date;
        } catch (error) {
          console.error('Error parsing date:', dateString, error);
          return null;
        }
      };

      // Helper function to safely convert to string
      const safeToString = (value: any): string => {
        return value?.toString() || '';
      };

      const mappedData: TravelFormItem = {
        id: 1,
        isExpanded: true,
        formData: {
          selectedColeque: safeToString(travelApiResponse.Iscolleague),
          Numberofdays: safeToString(travelApiResponse.Numberofdays),
          selectedPurpose: safeToString(travelApiResponse.PurposeId),
          selectedProject: safeToString(travelApiResponse.CostAllocation),
          selectedCostCenter: safeToString(travelApiResponse.CostCenter),
          SelectedJobNo: safeToString(travelApiResponse.JobNo),
          SelectedType: safeToString(travelApiResponse.WBS),
          selectedTravelType: safeToString(travelApiResponse.TravelType?.Type),
          selectedTravelTypeDetails: safeToString(
            travelApiResponse.TravelTypeDetail?.TravelTypeDetail
          ),
          selectedTravelFromCountry: safeToString(
            travelApiResponse.TravelFromCountry
          ),
          selectedCountry: safeToString(travelApiResponse.TravelToCountry),
          selectedTravelFrom: safeToString(travelApiResponse.TravelFrom),
          selectedTravelTo: safeToString(travelApiResponse.TravelTo),
          selectedDateFromTo: [
            parseDate(travelApiResponse.StartDate) || new Date(),
            parseDate(travelApiResponse.EndDate) || new Date(),
          ],
          selectedDays: safeToString(travelApiResponse.Numberofdays),
          selectedFlightEntitlement: safeToString(
            travelApiResponse.FlightEntitlement?.[0]?.Entitlement
          ),
          selectedManagedBy: '',
          selectedRequireAccomodation: safeToString(
            travelApiResponse.RequireAccomodation
          ),
          selectedCashAdvance: travelApiResponse.RequireCashAdvance
            ? 'Yes'
            : 'No',
          selectedAmoutRequired: safeToString(
            travelApiResponse.CAAmountRequired
          ),
          selectedAproveDate: [
            parseDate(travelApiResponse.CADate) || new Date(),
          ], // This   now properly returns Date | null
          selectedRemarks: safeToString(travelApiResponse.TravelRemarks),
        },
      };

      setTravelForm([mappedData]);
      console.log('Mapped SelectedType:', mappedData.formData.SelectedType); // Should log "test"
      console.log(
        'Mapped selectedAproveDate:',
        mappedData.formData.selectedAproveDate
      );
      const ColequeItem = response.TblColleague || [];
      const formattedColequeItems = ColequeItem.map(
        (item: any, index: number) => ({
          id: index + 1,
          empName: `${item.ColleagueID} - ${item.ColleagueName}` || '',
          department: item.Department || '',
        })
      );

      setColequeItems(formattedColequeItems);
      setItinearyForm(response.TravelItineary);

      const rawData = response.TravelItineary || [];
      console.log('Raw itinerary data:', rawData);
      // index.tsx
      const formattedItems: Item[] = rawData.map(
        (itinerary: any, index: number) => ({
          id: index + 1,
          hotelName: itinerary.Hotel?.HotelName || '',
          activity: itinerary.Activity || '', // Ensure this is included
          time: itinerary.Time || '', // Ensure this is included
          date: itinerary.Date || '',
          arrangement: itinerary.Arrangement || 0,
          datecheckin: itinerary.CheckInDate || '',
          datecheckout: itinerary.CheckOutDate || '',
          remarks: itinerary.Remarks || '',
          serviceProvider: itinerary.ServiceProviderDetail?.ProviderName || '',
          transport: itinerary.TravelMode?.TravelMode || '',
          TravelModeId: itinerary.TravelModeId, // Add this field
        })
      );
      console.log(
        'TravelFromCountry value:',
        travelApiResponse.TravelFromCountry
      );
      console.log('formattedItems', formattedItems);
      setItems(formattedItems);
      console.log('API response new:', items);
    } catch (error) {
      console.error('Error fetching submission:', error);
    }
  };


  const fetchAuditTrailData = async () => {
    if (!referenceNo) return;

    setIsLoadingAuditTrail(true);

    try {
      // Fetch regular audit trail
      const auditResponse = await axios.get(
        `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/workflow`,
        {
          params: { ReferenceNo: referenceNo },
          withCredentials: true,
        }
      );

      if (auditResponse.data.status === 'success') {
        setAuditTrailData(auditResponse.data.data || []);
      }

      // Fetch cash advance audit trail if CAStatus is Yes
      if (CAStatus === 'Yes') {
        const caResponse = await axios.get(
          `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/cash-advance/workflow`,
          {
            params: { ReferenceNo: referenceNo },
            withCredentials: true,
          }
        );

        if (caResponse.data.status === 'success') {
          setCashAdvanceTrailData(caResponse.data.data || []);
        }
      }
    } catch (error) {
      console.error('Error fetching audit trail:', error);
      snackbar.open({
        message: 'Failed to load audit trail',
        variant: 'error',
      });
    } finally {
      setIsLoadingAuditTrail(false);
    }
  };

  useEffect(() => {
    if (!router.isReady) return;
    fetchItems();
  }, [router.isReady, referenceNo]);

  const fetchTypeOptions = (jobNo: string | null) => {
    if (!jobNo) return [];
    const normalizeJobNo = (job: string) =>
      job.replace(/\s+/g, '').replace(/\./g, '');

    const matchingJobs = JobNoOption.filter(
      job => normalizeJobNo(String(job.value)) === normalizeJobNo(String(jobNo))
    );

    console.log('Matching Jobs:', matchingJobs);

    if (!matchingJobs.length) return [];

    // Extract unique types/WBS values
    const typeSet = new Set(
      matchingJobs
        .map(job => job.type)
        .filter((type): type is string => Boolean(type))
    );
    const uniqueTypes = Array.from(typeSet);

    return uniqueTypes;
  };

  // Get current type options for the selected job
  const currentTypeOptions = fetchTypeOptions(SelectedJobNo);
  const hasMultipleTypes = currentTypeOptions.length > 1;

  const [attachments, setAttachments] = useState<Attachments[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewDialog, setViewDialog] = useState<boolean>(false);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  // Your existing handleFileInput function


  //  const filterApproversWithType = (approvers: Approver[]) => {
  //   return approvers.filter(approver => 
  //     approver.hasOwnProperty('approverType') && 
  //     approver.hasOwnProperty('name') && 
  //     approver.hasOwnProperty('approverType')
  //   );
  // };

  const ApproversList = ({ approvers, title, color }: {
    approvers: Approver[],
    title: string,
    color: string
  }) => {
    // First filter out non-approver items (those without Approver and ApproverName)
    const filteredApprovers = approvers.filter(approver =>

      approver.hasOwnProperty('name') &&
      approver.hasOwnProperty('approverType')
    );

    console.log('Filtered Approvers:', filteredApprovers);

    // Group approvers by their type/role and maintain order
    const groupedApprovers = filteredApprovers.reduce((acc: Record<string, Approver[]>, approver) => {
      const key = approver.approverType || "Unknown";

      // Get the current array or create a new one
      const currentArray = acc[key] || [];
      currentArray.push(approver);
      acc[key] = currentArray;

      return acc;
    }, {});

    // Convert to array and sort by role to maintain consistent order
    const approverGroups = Object.entries(groupedApprovers);

    return (
      <Box sx={{ width: '100%' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '16px',
          }}
        >
          <Box
            sx={{
              backgroundColor: `${color}20`,
              color: color,
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            {title}
          </Box>
        </Box>

        <Box sx={{ maxHeight: '300px', overflowY: 'auto' }}>
          {approverGroups.map(([role, approvers], groupIndex) => (
            <Box key={role} sx={{ mb: 2 }}>




              {approvers.map((approver, index) => (
                <Box
                  key={`${title}-${approver.name}-${index}`}
                  sx={{
                    padding: '12px',
                    marginBottom: '8px',
                    backgroundColor: '#F9FAFB',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    marginLeft: '12px',
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#374151',
                      marginBottom: '8px',
                      paddingLeft: '12px',
                      borderLeft: `3px solid ${color}`,
                    }}
                  >

                    {approver.approverType ?? "Requestor"}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '2px',
                    }}
                  >
                    {approver.name}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '11px',
                      color: '#6B7280',
                      marginBottom: '4px',
                    }}
                  >
                    ID: {approver.employeeId} | {approver.department}
                  </Typography>

                  {/* Status display for approvers */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                      sx={{
                        fontSize: '11px',
                        fontWeight: 500,
                        color: '#6B7280',
                      }}
                    >
                      Status:
                    </Typography>
                    <StatusIndicator
                      type={getStatusType(approver.status)}
                      label={approver.status}
                      sx={{ fontSize: '10px' }}
                    />
                  </Box>
                </Box>
              ))}
            </Box>
          ))}

          {approverGroups.length === 0 && (
            <Typography
              sx={{
                textAlign: 'center',
                color: '#6B7280',
                fontStyle: 'italic',
                padding: '20px',
              }}
            >
              No approvers found
            </Typography>
          )}
        </Box>
      </Box>
    );
  };

  // Your existing handleAddButtonClick function
  const handleAddButtonClick = () => {
    fileInputRef.current?.click();
  };

  // Your existing handleDeleteAttachment function
  const handleDeleteAttachment = (index: number) => {
    setAttachments(prevAttachments =>
      prevAttachments.filter((_, i) => i !== index)
    );
  };

  // Your handleViewFile function
  const handleViewFile = (file: File) => {
    setCurrentFile(file);
    setViewDialog(true);
  };

  // Your handleCloseDialog function
  const handleCloseDialog = () => {
    setViewDialog(false);
    setCurrentFile(null);
  };

  // Your renderFilePreview function
  const renderFilePreview = () => {
    if (!currentFile) return null;

    const fileType = currentFile.type;
    const fileUrl = URL.createObjectURL(currentFile);

    if (fileType.startsWith('image/')) {
      return (
        <img
          src={fileUrl}
          alt={currentFile.name}
          style={{ maxWidth: '100%', maxHeight: '500px' }}
        />
      );
    } else if (fileType === 'application/pdf') {
      return (
        <iframe
          src={fileUrl}
          title={currentFile.name}
          width="100%"
          height="500px"
        />
      );
    } else if (
      fileType.includes('spreadsheet') ||
      fileType.includes('excel') ||
      fileType.includes('word') ||
      fileType.includes('powerpoint') ||
      currentFile.name.endsWith('.csv')
    ) {
      return (
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <Typography>Preview not available for {currentFile.name}</Typography>
          <Button
            variant="contained"
            color="primary"
            component="a"
            href={fileUrl}
            download={currentFile.name}
            sx={{ mt: 2 }}
            target="_blank"
            rel="noopener noreferrer"
            // Cast the props to the extended type
            {...({} as ButtonLinkProps)}
          >
            Download to View
          </Button>
        </Box>
      );
    }

    return <Typography>Unable to preview this file type</Typography>;
  };


  const parseDate = (dateString: string): Date | null => {
    if (!dateString) return null;

    const parts = dateString.split('/').map(Number);

    if (parts.length !== 3) return null; // Ensure exactly 3 elements

    const [day, month, year] = parts;

    // Validate that day, month, and year are valid numbers
    if (
      typeof day !== 'number' ||
      isNaN(day) ||
      typeof month !== 'number' ||
      isNaN(month) ||
      typeof year !== 'number' ||
      isNaN(year)
    ) {
      return null;
    }

    return new Date(year, month - 1, day); // Month is 0-indexed in JavaScript
  };


  const handleCancelClick = (item: any) => {
    setSelectedItem(item);
    setCustomApproveOpen(true);
  };

  const handleApproveSuccess = () => {
    router.push({
      pathname: '/user/submissions',
      query: { tab: 'Cancelled' },
    });
  };




  const handlePreviewInNewTab = async (fileInfoId: number) => {
    snackbar.open({
      message: 'Loading file preview...'
    });

    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/travel/file/${fileInfoId}`,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        }
      );

      if (response.data.status === 'success' && response.data.data?.[0]?.AttachementPath) {
        window.open(response.data.data[0].AttachementPath, '_blank');
      } else {
        snackbar.open({
          message: 'Failed to load file preview',
          variant: 'error'
        });
      }
    } catch (error) {
      console.error('Error fetching file info:', error);
      snackbar.open({
        message: 'Error fetching file info',
        variant: 'error'
      });
    }
  };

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
        return 'INACTIVE';
      default:
        return status as IndicatorStatusType;
    }
  };


  const handleViewAuditTrail = async () => {
    if (!referenceNo) return;

    setIsLoadingAuditTrail(true);
    setAuditTrailData([]);
    setCashAdvanceTrailData([]);

    try {
      // Fetch regular audit trail
      const auditResponse = await axios.get(
        `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/audit-workflow`,
        {
          params: { ReferenceNo: referenceNo },
          withCredentials: true,
        }
      );

      if (auditResponse.data.status === 'success') {
        setAuditTrailData(auditResponse.data.data || []);
      }

      // Fetch cash advance audit trail if CAStatus is Yes
      if (CAStatus === 'Yes') {
        const caResponse = await axios.get(
          `${process.env.NEXT_PUBLIC_ORIGIN}/mytravel/api/user/submissions/cash-advance/audit-workflow`,
          {
            params: { ReferenceNo: referenceNo },
            withCredentials: true,
          }
        );

        if (caResponse.data.status === 'success') {
          setCashAdvanceTrailData(caResponse.data.data || []);
        }
      }

      setIsAuditModalOpen(true);
    } catch (error) {
      console.error('Error fetching audit trail:', error);
      snackbar.open({
        message: 'Failed to load audit trail',
        variant: 'error',
      });
    } finally {
      setIsLoadingAuditTrail(false);
      handleMenuClose();
    }
  };



  return (
    <>
      <Box>
        <form>
          {isModelOpen.empOpen && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                mb: 1,
                justifyContent: 'end',
                position: 'sticky',
                top: 0,
                zIndex: 1000,
                padding: '10px',
                backgroundColor: 'white',
                borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
                width: '100%',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                '@media (max-width: 600px)': {
                  padding: '0.5rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                },
              }}
            >
              <Grid container spacing={1}>
                {/* Left side - Back button and status */}
                <Grid item xs={12} sm={6}>
                  <Box
                    sx={{
                      mb: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                    }}
                  >

                    <Typography
                      sx={{
                        fontWeight: 700,
                        color: 'rgb(0, 131, 194)',
                        fontSize: '0.875rem',
                      }}
                    >
                      View Details
                    </Typography>
                    <Box>
                      <StatusIndicator
                        sx={{ textTransform: 'capitalize' }}
                        type={mapStatusToIndicatorType(
                          submission?.SubmissionStatus
                        )}
                        label={capitalizedStatus(submission?.SubmissionStatus)}
                      />
                    </Box>
                    <Typography sx={{ fontSize: '.875rem', fontWeight: 600, color: 'rgb(0, 131, 194)' }}>( {referenceNo} )</Typography>
                  </Box>
                </Grid>

                {/* Colleague Table - Full width below */}
                <Grid item xs={12}>
                  {colequeItems?.length > 0 && (
                    <Grid container spacing={1} paddingY={'.5rem'}>
                      <Grid item xs={12}>
                        <ColequeTable items={colequeItems || []} />
                      </Grid>
                    </Grid>
                  )}
                </Grid>
              </Grid>
            </Box>
          )}
          {/* Travel Details */}
          {travelForm.map((form, index) => (
            <Card
              key={form.id}
              sx={{
                // marginTop: '1rem',
                padding: '1rem',
                boxShadow: 'none',
                border: '1px solid rgba(0,0,0,.1)',
              }}
            >
              <Grid container>
                <Grid item xs={12}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Typography
                      sx={{
                        fontWeight: '700',
                        fontSize: '0.875rem',
                        color: '#0083C2',
                      }}
                    >
                      Travel Details
                    </Typography>


                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                      }}
                    >
                      {/* Three Dots Menu Button */}
                      <MyIconButton
                        onClick={handleMenuClick}
                        sx={{ width: '24px' }}
                      >
                        <FontAwesomeIcon icon={faEllipsisVertical} />
                      </MyIconButton>

                      {/* Dropdown Menu */}
                      <Menu
                        anchorEl={anchorEl}
                        open={Boolean(anchorEl)}
                        onClose={handleMenuClose}
                        transformOrigin={{
                          horizontal: 'right',
                          vertical: 'top',
                        }}
                        anchorOrigin={{
                          horizontal: 'right',
                          vertical: 'bottom',
                        }}
                      >
                        <MenuItem
                          onClick={() => handleWorkflowSelection('normal')}
                        >
                          View Normal Workflow
                        </MenuItem>
                        {travelForm[0]?.formData.selectedCashAdvance === 'Yes' && (
                          <MenuItem
                            onClick={() => handleWorkflowSelection('cashAdvance')}
                          >
                            View Cash Advance Workflow
                          </MenuItem>
                        )}
                        <MenuItem onClick={() => handleViewAuditTrail()}>
                          View Audit Trail
                        </MenuItem>
                        <MenuItem onClick={() => generatePDFReport()}>
                          View Pdf Report
                        </MenuItem>
                      </Menu>

                      {/* Workflow Modal */}
                      {workflowModalOpen && (
                        <Box
                          sx={{
                            position: 'fixed',
                            zIndex: 1300,
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: 'rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onClick={handleWorkflowModalClose}
                        >
                          <Box
                            sx={{
                              backgroundColor: 'white',
                              borderRadius: '12px',
                              width: '500px',
                              maxWidth: '90vw',
                              maxHeight: '500px',
                              boxShadow: '0px 8px 32px rgba(0, 0, 0, 0.12)',
                              overflow: 'hidden',
                              position: 'relative',
                            }}
                            onClick={e => e.stopPropagation()}
                          >
                            {/* Header */}
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '16px 20px',
                                borderBottom: '1px solid #E5E7EB',
                                backgroundColor: '#FAFAFA',
                              }}
                            >
                              <Typography
                                sx={{
                                  fontWeight: 600,
                                  fontSize: '16px',
                                  color: '#374151',
                                }}
                              >
                                Approval Workflow
                              </Typography>
                              <MyIconButton
                                onClick={handleWorkflowModalClose}
                                sx={{
                                  padding: '4px',
                                  color: '#6B7280',
                                  '&:hover': {
                                    backgroundColor: '#F3F4F6',
                                  },
                                }}
                              >
                                <CloseIcon fontSize="small" />
                              </MyIconButton>
                            </Box>

                            {/* Content */}
                            <Box
                              sx={{
                                padding: '24px 20px',
                                minHeight: '200px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {isLoadingApprovers ? (
                                <Box
                                  sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 2,
                                  }}
                                >
                                  <CircularProgress
                                    size={40}
                                    thickness={4}
                                    sx={{
                                      color: '#3B82F6',
                                    }}
                                  />
                                  <Typography
                                    sx={{
                                      fontSize: '14px',
                                      color: '#6B7280',
                                      fontWeight: 400,
                                    }}
                                  >
                                    Loading approvers...
                                  </Typography>
                                </Box>
                              ) : (
                                <>
                                  {selectedWorkflowType === 'normal' && dynamicApprovers.length === 0 && (
                                    <Typography color="textSecondary">
                                      No normal workflow approvers found
                                    </Typography>
                                  )}

                                  {selectedWorkflowType === 'cashAdvance' && cashAdvanceApprovers.length === 0 && (
                                    <Typography color="textSecondary">
                                      No cash advance workflow approvers found
                                    </Typography>
                                  )}

                                  {(selectedWorkflowType === 'normal' && dynamicApprovers.length > 0) && (
                                    <ApproversList
                                      approvers={dynamicApprovers}
                                      title="Normal Workflow"
                                      color="#1976d2"
                                    />
                                  )}

                                  {(selectedWorkflowType === 'cashAdvance' && cashAdvanceApprovers.length > 0) && (
                                    <ApproversList
                                      approvers={cashAdvanceApprovers}
                                      title="Cash Advance Workflow"
                                      color="#d32f2f"
                                    />
                                  )}
                                </>
                              )}
                            </Box>
                          </Box>
                        </Box>
                      )}

                      <IconButton
                        label={''}
                        onClick={() => handleCollapseToggle(form.id)}
                        icon={<FontAwesomeIcon icon={faMinus} />}
                      />
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              {form.isExpanded && (
                <Box
                  sx={{ alignItems: 'center', paddingTop: '1rem', gap: '1rem' }}
                >
                  {/*   SELECT COLEQUE IN POP UP */}

                  <Grid
                    container
                    spacing={1}
                    sx={{
                      alignItems: 'center',
                      paddingY: '6px',
                      borderTop: '1px solid rgba(0,0,0,.1)',
                      paddingTop: '6px',
                    }}
                  >
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Purpose'}
                        value={
                          PurposeOptions.find(
                            purpose =>
                              purpose.value === form.formData.selectedPurpose
                          )?.label || ''
                        }
                      />
                    </Grid>
                  </Grid>
                  <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                    <CostAllocationSelect form={form} />
                    {form.formData?.selectedProject === 'Project' ? (
                      <>
                        <Grid item xs={12} sm={3}>
                          <TextField
                            InputProps={{ readOnly: true }}
                            label={'Job No'}
                            value={form.formData.SelectedJobNo || ''}
                          />
                        </Grid>
                        <Grid item xs={12} sm={3}>
                          {hasMultipleTypes ? (
                            // Render as Select when multiple options
                            <FormControl fullWidth>
                              <InputLabel>WBS</InputLabel>
                              <MySelect
                                value={form.formData.SelectedType || ''}
                                // onChange={e => handleTypeChange(e.target.value)}
                                label="WBS"
                              >
                                {currentTypeOptions.map((type, index) => (
                                  <MenuItem key={index} value={type}>
                                    {type}
                                  </MenuItem>
                                ))}
                              </MySelect>
                            </FormControl>
                          ) : (
                            // Render as TextField when single option or no selection
                            <TextField
                              fullWidth
                              label="WBS"
                              value={form.formData.SelectedType || ''}
                              InputProps={{
                                readOnly: currentTypeOptions.length === 1, // Make readonly if auto-filled
                              }}
                            />
                          )}
                        </Grid>
                      </>
                    ) : (
                      <>
                        <Grid item xs={12} sm={4}>
                          <TextField
                            label={'Cost Center'}
                            fullWidth
                            value={form.formData.selectedCostCenter || ''}
                            InputProps={{
                              readOnly: true,
                            }}
                          />
                        </Grid>
                      </>
                    )}
                  </Grid>
                  <Grid
                    container
                    spacing={1}
                    sx={{ alignItems: 'center', paddingY: '6px' }}
                  >
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Travel Type'}
                        value={form.formData.selectedTravelType || ''}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Travel Type Detail'}
                        value={form.formData.selectedTravelTypeDetails}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={
                          form.formData.selectedTravelType === 'Domestic'
                            ? 'Country From'
                            : 'Country From'
                        }
                        value={form.formData.selectedTravelFromCountry}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Travel From'}
                        value={form.formData.selectedTravelFrom || ''}
                      />
                    </Grid>
                  </Grid>

                  <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={
                          form.formData.selectedTravelType === 'Domestic'
                            ? 'Country To '
                            : 'Country To'
                        }
                        value={form.formData.selectedCountry}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Travel To'}
                        value={form.formData.selectedTravelTo || ''}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3} mb={'1rem'}>
                      <DateRangePicker
                        label="Start Date - End Date"
                        value={[
                          parseDate(formState.StartDate) || new Date(),
                          parseDate(formState.EndDate) || null,
                        ]}
                        readonly={true}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField
                        label="Number of days"
                        value={formState.Numberofdays || ''}
                        InputProps={{
                          readOnly: true, // Make it read-only since it's calculated
                        }}
                      />
                    </Grid>
                  </Grid>
                  <Grid
                    container
                    spacing={1}
                    sx={{ alignItems: 'center', paddingY: '6px' }}
                  >
                    <Grid item xs={12} sm={2.5}>
                      <TextField
                        label="Flight Entitlement"
                        value={form.formData?.selectedFlightEntitlement || ''}
                        fullWidth
                        variant="outlined"
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={2.5}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label={'Require Accomodation'}
                        value={form.formData.selectedRequireAccomodation}
                      />
                    </Grid>

                    <Grid item xs={12} sm={2}>
                      <Box sx={{ position: 'relative' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <TextField
                            InputProps={{ readOnly: true }}
                            label={'Require Cash Advance'}
                            value={form.formData.selectedCashAdvance}
                          />
                        </Box>
                      </Box>
                    </Grid>
                    <Grid item xs={12} sm={5}>
                      <Typography
                        sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
                      >
                        Eligibility:
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="flex-start"
                      >
                        <Typography
                          sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
                        >
                          Local:
                        </Typography>
                        <Typography sx={{ fontSize: '0.75rem' }}>
                          1. Executive - Travelling 3 or more working days, 2.
                          Non-Executive - No restrictions
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="flex-start"
                      >
                        <Typography
                          sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
                        >
                          Overseas:
                        </Typography>
                        <Typography sx={{ fontSize: '0.75rem' }}>
                          All staffs - No restrictions
                        </Typography>
                      </Stack>
                    </Grid>
                  </Grid>
                  <Grid
                    container
                    spacing={1}
                    sx={{ alignItems: 'center', paddingY: '6px' }}
                  >
                    {form.formData.selectedCashAdvance === 'Yes' && (
                      <>
                        <Grid item xs={12} sm={3}>
                          <TextField
                            label="Cash Amount Required"
                            value={form.formData?.selectedAmoutRequired || ''}
                            type="text"
                            inputProps={{
                              inputMode: 'numeric',
                              pattern: '[0-9]*',
                            }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={3}>
                          <DatePicker
                            label="Date"
                            value={parseDate(formState.CADate) || new Date()}
                            color="secondary"
                            readonly={true}
                          />
                        </Grid>
                      </>
                    )}
                  </Grid>
                  <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                    <Grid item xs={12}>
                      <TextField
                        InputProps={{ readOnly: true }}
                        label="Remarks"
                        value={form.formData?.selectedRemarks || ''}
                        error={validationErrors.selectedRemarks}
                        multiline
                        rows={3}
                        fullWidth
                      />
                    </Grid>
                  </Grid>
                </Box>
              )}
            </Card>
          ))}
          {/* popup */}

          {/* Itineary details */}
          {travelForm.map(
            (form, index) =>
              (form.formData?.selectedRequireAccomodation === 'Self' || form.formData?.selectedRequireAccomodation === 'Company')
              &&
              isModelOpen.itinearyOpen &&
              form.id === travelForm.length && (
                <Card
                  sx={{
                    marginTop: '1rem',
                    padding: '1rem',
                    boxShadow: 'none',
                    border: '1px solid rgba(0,0,0,.1)',
                  }}
                >
                  <Grid container spacing={1}>
                    <Grid item xs={12} sx={{ paddingBottom: '0rem' }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Typography
                          sx={{ fontWeight: '700', fontSize: '0.875rem' }}
                        >
                          Itineary Details
                        </Typography>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                          }}
                        >
                          <IconButton
                            label={''}
                            onClick={() => handlePopup('itinearyContentOpen')}
                            icon={<FontAwesomeIcon icon={faMinus} />}
                          />
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                  {isModelOpen.itinearyContentOpen && (
                    <Box
                      sx={{
                        alignItems: 'center',
                        paddingTop: '.5rem',
                        gap: '1rem',
                      }}
                    >
                      <Box
                        sx={{
                          borderTop: '1px solid #ccc',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'end',
                        }}
                      ></Box>
                      <Box mt={'1rem'}>
                        <ItinearyTable
                          items={items}
                          // handleRemoveItineraryForm={handleRemoveItineraryForm}
                          hotelNameOptions={HotelNameOption}
                          travelModeOptions={TravelModeOptions}
                        />
                      </Box>
                    </Box>
                  )}
                </Card>
              )
          )}
          <Card
            sx={{
              padding: '1rem',
              boxShadow: 'none',
              border: '1px solid rgba(0,0,0,.1)',
              marginTop: '1rem',
            }}
          >
            <Grid container>
              <Grid item sm={12} md={12} xs={12} lg={12}>
                <Box
                  sx={{
                    display: { xs: 'block', sm: 'flex' },
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    textAlign: { xs: 'center', sm: 'start' },
                  }}
                >
                  <Typography sx={{ fontSize: '.875rem' }}>
                    <span style={{ fontWeight: 700 }}>Attachment(s)</span>

                    <span style={{ fontWeight: 400 }}>
                      {' '}
                      File type: JPEG, JPG, PNG, GIF, PDF, Powerpoint, Word,
                      Excel, CSV (Max file size: 5MB)
                    </span>
                  </Typography>


                </Box>
                {attachments.length > 0 && (
                  <List sx={{ width: '100%', mt: 1 }}>
                    {attachments.map((attachment, index) => (
                      <ListItem
                        sx={{ border: '1px solid rgba(0,0,0,.1)', mt: 1 }}
                        key={index}
                        secondaryAction={
                          <Box>
                            <MyIconButton
                              edge="end"
                              aria-label="view"
                              onClick={() => handleViewFile(attachment.file)}
                              sx={{ width: '24px', mr: 1 }}
                            >
                              <FontAwesomeIcon icon={faEye} />
                            </MyIconButton>
                            <IconButton
                              edge="end"
                              label={`Delete`}
                              icon={<SvgDeleteIcon />}
                              aria-label="delete"
                              onClick={() => handleDeleteAttachment(index)}
                              sx={{ width: '24px' }}
                            >
                              <SvgDeleteIcon />
                            </IconButton>
                          </Box>
                        }
                      >
                        <ListItemText
                          primary={attachment.name}
                          secondary={`${(attachment.size / 1024).toFixed(2)} KB`}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
                {/* Display API attachments */}
                {apiAttachments.length > 0 && (
                  <List sx={{ width: '100%', mt: 1 }}>
                    {apiAttachments.map((file, index) => (
                      <ListItem
                        sx={{ border: '1px solid rgba(0,0,0,.1)', mt: 1 }}
                        key={`api-file-${index}`}
                        secondaryAction={
                          <Box>
                            <MyIconButton
                              edge="end"
                              aria-label="view"
                              onClick={() => handlePreviewInNewTab(file.FileInfoId)}
                              sx={{ width: '24px', mr: 1 }}
                            >
                              <FontAwesomeIcon icon={faEye} />
                            </MyIconButton>
                          </Box>
                        }
                      >
                        <ListItemText
                          primary={file.Filename}
                          secondary="From submission"
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </Grid>
            </Grid>
            {/* File Preview Dialog */}
            <Dialog
              open={viewDialog}
              onClose={handleCloseDialog}
              maxWidth="md"
              fullWidth
            >
              <DialogTitle>{currentFile?.name}</DialogTitle>
              <DialogContent>{renderFilePreview()}</DialogContent>
              <DialogActions>
                <Button onClick={handleCloseDialog}>Close</Button>
              </DialogActions>
            </Dialog>

            {/* Audit Trail Modal */}
            <Dialog
              open={isAuditModalOpen}
              onClose={() => setIsAuditModalOpen(false)}
              maxWidth="sm"
              fullWidth
              sx={{
                '& .MuiDialog-paper': {
                  borderRadius: '10px',
                }
              }}
            >
              <Box sx={{ p: 3 }}>
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 3
                }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Audit Trail
                  </Typography>
                  <MyIconButton onClick={() => setIsAuditModalOpen(false)}>
                    <CloseIcon />
                  </MyIconButton>
                </Box>

                {isLoadingAuditTrail ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Box sx={{
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #DDDDDD',
                    borderRadius: '10px',
                    p: 2,
                    position: 'relative'
                  }}>
                    {/* Vertical timeline line */}
                    {/* <Box sx={{
          position: 'absolute',
          left: '29px',
          top: '20px',
          bottom: '20px',
          width: '2px',
          backgroundColor: '#E0E0E0'
        }} /> */}

                    {/* Unified status color mapping */}
                    {auditTrailData.length > 0 && (
                      <>
                        <Typography sx={{
                          fontWeight: 600,
                          mb: 2,
                          color: '#0083C2'
                        }}>
                          Normal Workflow
                        </Typography>

                        {auditTrailData.map((entry, index) => {
                          const statusType = getStatusType(entry.Status || 'Pending');
                          const isApproverEntry = entry.ApproverName && entry.ApproverName !== entry.RequestorName;

                          // Unified status color mapping
                          const statusColors = {
                            'PENDING': '#FF9800',  // Orange for pending
                            'APPROVED': '#4CAF50',  // Green for approved
                            'ACTIVE': '#2196F3',    // Blue for active/submitted
                            'REJECTED': '#F44336',  // Red for rejected
                            'CANCELLED': '#9E9E9E', // Grey for cancelled
                            'VERIFIED': '#673AB7',  // Purple for verified
                            'DRAFT': '#607D8B'      // Blue-grey for draft
                          };

                          const dotColor = '#BDBDBD'; // Default grey

                          return (
                            <Box key={`normal-${index}`} sx={{ mb: 3 }}>
                              <Grid container spacing={2} alignItems="center">
                                <Grid item xs={1}>
                                  <Box sx={{
                                    width: '10px',
                                    height: '10px',
                                    borderRadius: '50%',
                                    backgroundColor: dotColor,
                                    mt: '4px',
                                    mr: 2,
                                  }} />
                                </Grid>
                                <Grid item xs={8}>
                                  <Typography variant="body2">
                                    {entry.Date} @ {entry.Time}
                                    {isApproverEntry ? (
                                      <>
                                        {entry.ApproverName} {entry.Status === 'Approved' ? 'approved' :
                                          entry.Status === 'Rejected' ? 'rejected' :
                                            entry.Status === 'Verified' ? 'verified' :
                                              entry.Status === 'Pending' ? 'is pending approval' :
                                                entry.Status || 'is assigned'}
                                      </>
                                    ) : (
                                      <>
                                        {entry.RequestorName} {entry.Status === 'Submitted' ? 'submitted this Submission' :
                                          entry.Status === 'Draft' ? 'saved as draft' :
                                            entry.Status === 'Cancelled' ? 'cancelled the Submission' :
                                              entry.Status || 'updated the Submission'}
                                      </>
                                    )}
                                  </Typography>
                                </Grid>
                                <Grid item xs={3} sx={{ textAlign: 'right' }}>
                                  <StatusIndicator
                                    type={statusType}
                                    label={entry.Status || 'Pending'}
                                  />
                                </Grid>
                              </Grid>
                            </Box>
                          );
                        })}
                      </>
                    )}

                    {/* Cash Advance Approval History */}
                    {CAStatus === 'Yes' && cashAdvanceTrailData.length > 0 && (
                      <>
                        <Typography sx={{
                          fontWeight: 600,
                          mt: 4,
                          mb: 2,
                          color: '#0083C2'
                        }}>
                          Cash Advance Approval
                        </Typography>

                        {cashAdvanceTrailData.map((entry, index) => {
                          const statusType = getStatusType(entry.Status || 'Pending');
                          const isApproverEntry = entry.ApproverName && entry.ApproverName !== entry.RequestorName;

                          // Reuse the same status color mapping
                          const statusColors = {
                            'PENDING': '#FF9800',
                            'APPROVED': '#4CAF50',
                            'ACTIVE': '#2196F3',
                            'REJECTED': '#F44336',
                            'CANCELLED': '#9E9E9E',
                            'VERIFIED': '#673AB7',
                            'DRAFT': '#607D8B'
                          };

                          const dotColor = '#BDBDBD';

                          return (
                            <Box key={`ca-${index}`} sx={{ mb: 3 }}>
                              <Grid container spacing={2} alignItems="center">
                                <Grid item xs={1}>
                                  <Box sx={{
                                    width: '10px',
                                    height: '10px',
                                    borderRadius: '50%',
                                    backgroundColor: dotColor,
                                    mt: '4px',
                                    mr: 2,
                                  }} />
                                </Grid>
                                <Grid item xs={8}>
                                  <Typography variant="body2">
                                    {entry.Date} @ {entry.Time}
                                    {isApproverEntry ? (
                                      <>
                                        {entry.ApproverName} {entry.Status === 'Verified' ? 'verified' :
                                          entry.Status === 'Approved' ? 'approved' :
                                            entry.Status === 'Rejected' ? 'rejected' :
                                              entry.Status === 'Pending' ? 'is pending approval' :
                                                entry.Status || 'is assigned'}
                                      </>
                                    ) : (
                                      <>
                                        {entry.RequestorName} {entry.Status === 'Submitted' ? 'submitted cash advance' :
                                          entry.Status === 'Draft' ? 'saved as draft' :
                                            entry.Status === 'Cancelled' ? 'cancelled cash advance' :
                                              entry.Status || 'updated cash advance'}
                                      </>
                                    )}
                                  </Typography>
                                </Grid>
                                <Grid item xs={3} sx={{ textAlign: 'right' }}>
                                  <StatusIndicator
                                    type={statusType}
                                    label={entry.Status || 'Pending'}
                                  />
                                </Grid>
                              </Grid>
                            </Box>
                          );
                        })}
                      </>
                    )}
                  </Box>
                )}
              </Box>
            </Dialog>

          </Card>
        </form>
      </Box>

      <CustomCancelModal
        open={customApproveOpen}
        onClose={() => setCustomApproveOpen(false)}
        item={selectedItem}
        onApproveSuccess={handleApproveSuccess}
      />
    </>
  );
};

export default Index;
