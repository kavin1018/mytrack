import React, { useState, useContext, useEffect, useCallback } from 'react';
import {
  Box,
  Stack,
  Dialog,
  Button,
  IconButton,
  Typography,
  DialogTitle,
  FormControlLabel,
  Checkbox,
  DialogActions,
} from '@mui/material';
import axios from 'axios';
import { UserContext } from '@contexts/user/context';
import CloseIcon from '@mui/icons-material/Close';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import StaffTable from '@mmhe/client/components/Table';
import { useMergedState } from '@mmhe/client';
import { TextField } from '@mmhe/client/components';
import {
  getEmployees,
  AddStaff,
  MastersData,
  getMasters,
} from '@api/admin/staffs';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import { GetServerSideProps } from 'next';
import ssrModule from '@modules/ssr';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type Option = {
  label: string;
  value: string;
};

interface UserData {
  RoleandPermission?: Array<{
    Role?: Array<{
      Department?: string;
    }>;
  }>;
}

interface AddEmployeeModalProps {
  open: boolean;
  handleClose: () => void;
  LBVFProgramId: number | null;
  ProgramId: number | null;
  onApproverSelect: (
    formattedValue: string,
    additionalDetails?: { department: string; costCentreCode: string; displayValue?: string }
  ) => void;
}

const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  open,
  handleClose,
  LBVFProgramId,
  ProgramId,
  onApproverSelect,
}) => {
  const { user } = useContext(UserContext);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<AddStaff[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  const [costCentreInfos, setCostCentersOptions] = useState<Option[]>([]);
  const [departmentValue, setDepartmentValue] = useState<string | null>(null);
  const [showInactiveCheckbox] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [condition, setCondition] = useMergedState<Condition>({
    filters: [],
    keyword: keyword,
    sortModel: { orderBy: 'ASC', sortBy: 'Name' },
    paginationModel: { page: 1, pageSize: 10 },
  });

  // Handle checkbox toggle for individual rows
  const handleCheckboxToggle = (employeeId: string) => {
    setSelectedEmployees(prev => {
      const newSet = new Set(prev);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      return newSet;
    });
  };

  // Handle select all checkbox
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = new Set(items.map(item => item.EmployeeId.toString()));
      setSelectedEmployees(allIds);
    } else {
      setSelectedEmployees(new Set());
    }
  };

  // Handle submit with multiple employees
  const handleMultiSelect = () => {
    if (selectedEmployees.size === 0) {
      snackbar.open({
        message: 'Please select at least one employee',
        variant: 'error',
      });
      return;
    }

    // Create comma-separated employee IDs
    const employeeIds = Array.from(selectedEmployees).join(',');

    // Create display string (EmployeeId - Name) for all selected employees
    const selectedItems = items.filter(item => selectedEmployees.has(item.EmployeeId.toString()));
    const displayValue = selectedItems
      .map(item => `${item.EmployeeId} - ${item.Name}`)
      .join(', ');

    // Get the first selected employee's details for additional info
    const firstEmployee = selectedItems[0];

    onApproverSelect(employeeIds, {
      department: firstEmployee?.Department || '',
      costCentreCode: firstEmployee?.CostCentreCode || '',
      displayValue: displayValue,
    });

    // Clear selection and close
    setSelectedEmployees(new Set());
    handleClose();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();

    setCondition({
      ...condition,
      keyword,
      paginationModel: {
        page: 1,
        pageSize: condition.paginationModel.pageSize,
      },
    });
  };

  const fetchMasters = async () => {
    try {
      const mastersData = (await getMasters()) as unknown as MastersData;
      const { costCentreInfos } = mastersData;

      const formattedOptions = costCentreInfos.map((d: any) => ({
        label: `${d.CostCentreCode} - ${d.Description}`,
        value: d.CostCentreCode,
      }));

      setCostCentersOptions(formattedOptions);
      await fetchUserData(formattedOptions);
    } catch (error) {
      console.error('Error fetching masters data', error);
    }
  };

  const fetchUserData = async (options: Option[] = []) => {
    try {
      const employeeId = user?.employee.employeeId;
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/users/${employeeId}`,
        { withCredentials: true }
      );

      const userData = response.data.data;
      setUserData(userData);

      const currentOptions = options.length > 0 ? options : costCentreInfos;

      if (
        userData.RoleandPermission &&
        userData.RoleandPermission.length > 0 &&
        userData.RoleandPermission[0].Role &&
        userData.RoleandPermission[0].Role.length > 0
      ) {
        const roleDepartment = userData.RoleandPermission[0].Role[0].Department;

        if (roleDepartment === 'All') {
          return;
        }

        const deptCode = roleDepartment.split(' - ')[0];
        const mainCode = deptCode.split('-')[0];

        let matchingDept = currentOptions.find(
          option => option.value === mainCode
        );

        if (!matchingDept) {
          matchingDept = currentOptions.find(
            option =>
              option.label.includes(mainCode) ||
              roleDepartment.includes(option.value)
          );
        }

        if (matchingDept) {
          setDepartmentValue(matchingDept.value);
        }
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      snackbar.open({
        message: 'Error fetching user data',
        variant: 'error',
      });
    }
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getEmployees(
        page,
        pageSize,
        departmentValue || undefined,
        condition.keyword
      );

      setItems(
        fetchedItems.map(item => ({
          ...item,
          id: item.EmployeeId,
        }))
      );

      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  }, [condition.paginationModel, condition.keyword, departmentValue]);

  useEffect(() => {
    let didCancel = false;

    async function main() {
      if (!open) return;

      await fetchItems();

      if (didCancel) return;
    }

    main();
    return () => {
      didCancel = true;
    };
  }, [
    condition.keyword,
    condition.sortModel.sortBy,
    condition.sortModel.orderBy,
    condition.paginationModel.page,
    condition.paginationModel.pageSize,
    includeInactive,
    fetchItems,
    open,
  ]);

  useEffect(() => {
    if (open) {
      fetchMasters();
    }
  }, [open]);

  const rows = items.map(employee => ({
    id: employee.EmployeeId,
    EmployeeId: employee.EmployeeId,
    Name: employee.Name,
    Designation: employee.Designation,
    Department: employee.Department,
    CostCentreCode: employee.CostCentreCode,
    disabled: false,
    // Keep reference to original employee data
    originalEmployee: employee,
  }));

  type Row = (typeof rows)[number];

  const columns = [
    {
      id: 'checkbox',
      headerName: '',
      renderHeader: () => (
        <Checkbox
          checked={selectedEmployees.size === items.length && items.length > 0}
          indeterminate={selectedEmployees.size > 0 && selectedEmployees.size < items.length}
          onChange={(e) => handleSelectAll(e.target.checked)}
        />
      ),
      width: 60,
      sortable: false,
      renderCell: (row: Row) => (
        <Checkbox
          checked={selectedEmployees.has(row.EmployeeId.toString())}
          onChange={() => handleCheckboxToggle(row.EmployeeId.toString())}
          onClick={(e) => e.stopPropagation()}
        />
      ),
    },
    {
      id: 'EmployeeId',
      headerName: 'Employee ID',
      width: 140,
      sortable: true,
    },
    {
      id: 'Name',
      headerName: 'Name',
      sortable: true,
      width: 200,
    },
    {
      id: 'Designation',
      headerName: 'Designation',
      width: 200,
    },
    {
      id: 'Department',
      headerName: 'Department',
      sortable: true,
      width: 250,
    },
    {
      id: 'CostCentreCode',
      headerName: 'Cost Centre',
      sortable: true,
      width: 120,
    },
  ];

  const closeModal = () => {
    setSelectedEmployees(new Set());
    setKeyword('');
    setCondition({ keyword: '' });
    handleClose();
  };

  return (
    <Dialog open={open} fullWidth maxWidth="md" onClose={closeModal}>
      <IconButton
        aria-label="close"
        color="error"
        onClick={closeModal}
        sx={{ position: 'absolute', right: '17px', top: '17px' }}
      >
        <CloseIcon />
      </IconButton>

      <Stack direction="column" alignItems="center" sx={{ m: 2 }}>
        <DialogTitle sx={{ fontWeight: 'bold', py: 1 }}>
          Select Employees ({selectedEmployees.size} selected)
        </DialogTitle>

        <Box
          sx={{ width: `100%`, mb: 1 }}
          component="form"
          onSubmit={handleSubmit}
        >
          <TextField
            autoFocus
            placeholder="Search & press enter"
            value={keyword}
            onChange={event => setKeyword(event.target.value)}
            icon={
              <IconButton type="submit">
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </IconButton>
            }
            fullWidth
          />
        </Box>

        <Box sx={{ width: '100%' }}>
          <StaffTable
            rows={rows}
            columns={columns}
            condition={condition}
            onConditionChange={setCondition}
            rowCount={totalCount}
            loading={loading}
            noTopBar
          />
        </Box>

        {showInactiveCheckbox && (
          <FormControlLabel
            label="Show inactive employee"
            control={
              <Checkbox
                checked={includeInactive}
                onClick={() => setIncludeInactive(!includeInactive)}
              />
            }
          />
        )}
      </Stack>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={closeModal} variant="outlined" color="secondary">
          Cancel
        </Button>
        <Button
          onClick={handleMultiSelect}
          variant="contained"
          color="primary"
          disabled={selectedEmployees.size === 0}
        >
          Add Selected ({selectedEmployees.size})
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddEmployeeModal;
