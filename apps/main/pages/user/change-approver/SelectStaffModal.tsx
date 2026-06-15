import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import {
  Box,
  Modal,
  Typography,
  CircularProgress,
  Autocomplete,
} from '@mui/material';
import TextField from '@mui/material/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faClose,
  faUserPlus,
  faSyncAlt,
} from '@fortawesome/free-solid-svg-icons';
import StaffTable from '@mmhe/client/components/Table';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import SvgCancelIcon from '../../assets/actionIcons/delete.svg';
import {
  AddStaff,
  MastersData,
  getMasters,
} from '@api/admin/staffs';
import { getEmployees } from '@api/user/change-approver';
import axios from 'axios';
import debounce from 'lodash/debounce';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  maxHeight: 'calc(100% - 65px)',
  maxWidth: '80%',
  width: 'calc(100% - 75px)',
  bgcolor: 'background.paper',
  boxShadow: 24,
  padding: '10px 15px',
  borderRadius: '10px',
  overflow: 'auto',
};

type Option = {
  label: string;
  value: string;
};

interface SelectStaffModalProps {
  open: boolean;
  handleClose: () => void;
  LBVFProgramId: number | null;
  ProgramId: number | null;
  existingEmployees: AddStaff[];
  onSelectStaff: (staff: AddStaff) => void;
  selectedStaff:
  | {
    reviewer: string;
    verifier: string;
    approver: string;
  }
  | any;
  loggedInEmployeeId: string | any;
  selectedEmployees: string[];
  selectedApprovers: Array<{ ApproverEmployeeId: number; Name: string }>;
}

type CombinedAddStaff = AddStaff & {
  isExisting?: boolean;
  GroupId?: string | number;
  GroupName?: string;
};

const SelectStaffModal: React.FC<SelectStaffModalProps> = ({
  open,
  handleClose,
  LBVFProgramId,
  ProgramId,
  existingEmployees,
  onSelectStaff,
  selectedStaff,
  loggedInEmployeeId,
  selectedEmployees,
  selectedApprovers,
}) => {
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<CombinedAddStaff[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [costCentres, setCostCentersOptions] = useState<Option[]>([]);
  const [departmentValue, setDepartmentValue] = useState<string | any>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const initialLoadDone = useRef(false);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel,
  });

  const fetchEmployeesList = async (
    page: number,
    pageSize: number,
    departmentValue: string,
    keyword: string
  ) => {
    setLoading(true);
    try {
      const { data: fetchedItems, totalCount } = await getEmployees(
        page,
        pageSize,
        departmentValue,
        keyword
      );
      const formattedItems = fetchedItems.map((item: any) => ({
        ...item,
      }));
      setItems(formattedItems);
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeesList(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      departmentValue,
      debouncedKeyword
    );
  }, [condition.paginationModel, debouncedKeyword]);

  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 1200),
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  const handleDepartmentChange = (value: string | null) => {
    setDepartmentValue(value);
    setCondition(prev => ({
      ...prev,
      paginationModel: { ...prev.paginationModel, page: 1 },
    }));
  };

  const handleResetDepartment = () => {
    setDepartmentValue(null);
    setCondition(prev => ({
      ...prev,
      paginationModel: { ...prev.paginationModel, page: 1 },
    }));
    fetchEmployeesList(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      departmentValue,
      debouncedKeyword
    );
  };



  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(event.target.value);
  };

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);
    if (changedProperties.includes('paginationModel')) {
    }
  };

  const getSelectedRole = (staffId: string) => {
    if (selectedStaff.reviewer === staffId) return 'Reviewer';
    if (selectedStaff.verifier === staffId) return 'Verifier';
    if (selectedStaff.approver === staffId) return 'Approver';
    return null;
  };

  const handleSelectStaff = (staff: AddStaff) => {
    const selectedRole = getSelectedRole(staff.EmployeeId.toString());
    if (selectedRole) {
      setErrorMessage(`This staff is already chosen as ${selectedRole}`);
      snackbar.open({
        message: `This staff is already chosen as ${selectedRole}`,
        variant: 'error',
      });
      return;
    }
    setErrorMessage('');
    onSelectStaff(staff);
  };

  const columns = useMemo(
    () => [
      {
        headerName: 'Employee Id - Staff Name',
        id: 'Name',
        width: 300,
        getSortValue: (row: AddStaff) => row.Name,
        getFilterValue: (row: AddStaff) => row.Name,
        getSearchValue: (row: AddStaff) => `${row.EmployeeId} ${row.Name}`,
        renderCell: (row: AddStaff) => {
          const selectedRole = getSelectedRole(row.EmployeeId.toString());
          return (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                color: selectedRole ? 'primary.main' : 'inherit',
                fontWeight: selectedRole ? 'bold' : 'normal',
              }}
            >
              {row.EmployeeId} - {row.Name}
              {selectedRole && (
                <Typography variant="caption" sx={{ ml: 1, color: 'green' }}>
                  ({selectedRole})
                </Typography>
              )}
            </Box>
          );
        },
      },
      {
        headerName: 'Position',
        id: 'Designation',
        width: 200,
        getSortValue: (row: AddStaff) => row.Designation,
      },
      {
        headerName: 'Department',
        id: 'Department',
        width: 350,
        getSortValue: (row: AddStaff) => row.Department,
      },
      {
        headerName: 'Email Id',
        id: 'Email',
        width: 250,
        getSortValue: (row: AddStaff) => row.Email,
      },
    ],
    [selectedStaff]
  );

  const isStaffSelected = (staffId: string) => {
    return selectedApprovers.some(
      approver => approver.ApproverEmployeeId.toString() === staffId
    );
  };
  // Hovering icons
  const smallIconStyle = { fontSize: '0.9rem' };

  const getActions = (row: AddStaff) => {
    const isSelected = isStaffSelected(row.EmployeeId.toString());
    const isLoggedInUser = row.EmployeeId.toString() === loggedInEmployeeId;

    return [
      {
        icon: <FontAwesomeIcon icon={faUserPlus} style={smallIconStyle} />,
        label: isSelected ? 'Deselect' : 'Select',
        onClick: () => {
          handleSelectStaff(row);
        },
        disabled: isSelected || isLoggedInUser,
      },
    ];
  };

  const { tableProps } = useClientTable({
    keyword,
    rows: items,
    columns,
  });

  const closeModalAndReload = () => {
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={closeModalAndReload}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <div
          style={{
            textAlign: 'center',
            padding: '0px',
            position: 'relative',
            left: '10px',
          }}
        >
          <SvgCancelIcon
            label=""
            color="error"
            icon={<FontAwesomeIcon icon={faClose} color="error" />}
            onClick={closeModalAndReload}
            sx={{ cursor: 'pointer' }}
          />
        </div>
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <Typography
            id="modal-modal-title"
            variant="h2"
            component="h2"
            sx={{
              color: 'rgb(0, 46, 72)',
              fontWeight: '700',
              fontSize: '1.25rem',
              lineHeight: '1.5',
            }}
          >
            Select Staff
          </Typography>
        </div>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            mb: '3px',
            justifyContent: 'end',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Searchbar onChange={handleSearchChange} value={keyword} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Autocomplete
              sx={{
                width: 250,
              }}
              options={costCentres}
              getOptionLabel={option => option.label}
              value={
                costCentres.find(option => option.value === departmentValue) ||
                null
              }
              onChange={(event, newValue) => {
                handleDepartmentChange(newValue ? newValue.value : null);
              }}
              renderInput={params => (
                <TextField {...params} label="Department" />
              )}
            />
            {departmentValue && (
              <IconButton
                icon={<FontAwesomeIcon icon={faSyncAlt} />}
                onClick={handleResetDepartment}
                sx={{ ml: 1 }}
                aria-label="Reset department filter"
                label={''}
              />
            )}
          </Box>
        </Box>
        <Box>
          <Box sx={{ minHeight: '100px', position: 'relative' }}>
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
                  zIndex: 2,
                  backgroundColor: 'rgba(255, 255, 255, 0.6)',
                }}
              >
                <CircularProgress />
              </Box>
            )}
            <StaffTable
              {...tableProps}
              rowCount={totalCount}
              condition={condition}
              onConditionChange={handleConditionChange}
              // getActions={getActions}
              rows={items}
              onRowClick={row => {
                handleSelectStaff(row);
                handleClose();
              }}
            />
          </Box>
        </Box>
      </Box>
    </Modal>
  );
};

export default React.memo(SelectStaffModal);
