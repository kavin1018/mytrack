import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  Modal,
  Typography,
  Checkbox,
  CircularProgress,
  Autocomplete,
  Chip,
} from '@mui/material';
import TextField from '@mui/material/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { faClose } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import StaffTable from '@mmhe/client/components/Table';
import { useClientTable } from '@components/CustomTable/utils';
import Searchbar from '@mmhe/client/components/Searchbar';
import {
  getEmployees,
  AddStaff,
  MastersData,
  getMasters,
} from '@api/admin/staffs';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import { getDepartments } from '@api/admin/role';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  maxHeight: 'calc(100% - 65px)',
  maxWidth: '80%',
  width: 'calc(100% - 75px)',
  borderRadius: '8px',
  bgcolor: 'background.paper',
  boxShadow: 24,
  padding: '10px 15px',
  overflow: 'auto',
};

interface SelectedEmployee {
  id: string;
  name: string;
}

interface AddApproverModalProps {
  open: boolean;
  handleClose: () => void;
  LBVFProgramId: number | null;
  ProgramId: number | null;
  onApproverSelect: (employees: SelectedEmployee[]) => void;
  initialSelectedEmployees?: SelectedEmployee[];
}

const AddApproverModal: React.FC<AddApproverModalProps> = ({
  open,
  handleClose,
  LBVFProgramId,
  ProgramId,
  onApproverSelect,
  initialSelectedEmployees = [],
}) => {
  const [selectedEmployeesMap, setSelectedEmployeesMap] = useState<
    Map<string, SelectedEmployee>
  >(new Map(initialSelectedEmployees.map(emp => [emp.id, emp])));
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [items, setItems] = useState<any>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [departmentValue, setDepartmentValue] = useState<string | null>(null);
  const [costCentreInfos, setCostCentersOptions] = useState<
    Array<{ label: string; value: string }>
  >([]);
  const [shouldFetchItems, setShouldFetchItems] = useState(false);

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: [] as unknown as SortModel,
  });

  useEffect(() => {
    if (open) {
      setSelectedEmployeesMap(
        new Map(initialSelectedEmployees.map(emp => [emp.id, emp]))
      );
      setShouldFetchItems(true);
    }
  }, [open, initialSelectedEmployees]);

  // Add debounce effect for keyword
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
      setShouldFetchItems(true);
    }, 2000); // 2 second delay

    return () => clearTimeout(timer);
  }, [keyword]);

  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);
    if (changedProperties.includes('paginationModel')) {
      setShouldFetchItems(true);
    }
  };

  const fetchItems = useCallback(async () => {
    if (!shouldFetchItems) return;

    setLoading(true);
    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getEmployees(
        page,
        pageSize,
        departmentValue || undefined,
        debouncedKeyword
      );

      setItems(
        fetchedItems.map(item => ({
          ...item,
          isSelected: selectedEmployeesMap.has(item.EmployeeId.toString()),
        }))
      );
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
      snackbar.open({
        message: 'Error fetching employees',
        variant: 'error',
      });
    } finally {
      setLoading(false);
      setShouldFetchItems(false);
    }
  }, [
    condition.paginationModel,
    departmentValue,
    debouncedKeyword,
    selectedEmployeesMap,
    shouldFetchItems,
  ]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems, shouldFetchItems]);

  const handleCheckboxChange = useCallback((employee: AddStaff) => {
    const employeeId = employee.EmployeeId.toString();

    setSelectedEmployeesMap(prev => {
      const next = new Map(prev);
      if (next.has(employeeId)) {
        next.delete(employeeId);
      } else {
        next.set(employeeId, {
          id: employeeId,
          name: employee.Name,
        });
      }
      return next;
    });

    setItems((prevItems: any) =>
      prevItems.map((item: any) =>
        item.EmployeeId === employee.EmployeeId
          ? { ...item, isSelected: !item.isSelected }
          : item
      )
    );
  }, []);

  const handleChipDelete = useCallback((employeeId: string) => {
    setSelectedEmployeesMap(prev => {
      const next = new Map(prev);
      next.delete(employeeId);
      return next;
    });

    setItems((prevItems: any) =>
      prevItems.map((item: any) =>
        item.EmployeeId.toString() === employeeId
          ? { ...item, isSelected: false }
          : item
      )
    );
  }, []);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(event.target.value);
  };

  const handleDepartmentChange = (value: string | null) => {
    setDepartmentValue(value);
    setCondition(prev => ({
      ...prev,
      paginationModel: { ...prev.paginationModel, page: 1 },
    }));
    setShouldFetchItems(true);
  };

  const handleAddSelectedStaff = () => {
    const selectedEmployees = Array.from(selectedEmployeesMap.values());
    if (selectedEmployees.length === 0) {
      snackbar.open({
        message: 'Please select at least one employee',
        variant: 'error',
      });
      return;
    }

    onApproverSelect(selectedEmployees);
    handleClose();
  };

  const fetchMasters = async () => {
    try {
      const mastersData = (await getMasters()) as unknown as MastersData;
      // const { costCentres } = mastersData;

      const departments = await getDepartments();
      const formattedOptions = [
        { value: 'All', label: 'All' }, // Add All option at the beginning
        ...departments.map(dept => ({
          value: dept.CostCentreCode,
          label: dept.Department,
        })),
      ];

      setCostCentersOptions(formattedOptions)

    } catch (error) {
      console.error('Error fetching masters data', error);
    }
  };

  useEffect(() => {
    if (open) {
      fetchMasters();
      setShouldFetchItems(true);
    }
  }, [open]);

  const columns = useMemo(
    () => [
      {
        headerName: '',
        id: 'select',
        width: 50,
        renderCell: (row: AddStaff) => (
          <Checkbox
            checked={selectedEmployeesMap.has(row.EmployeeId.toString())}
            onChange={() => handleCheckboxChange(row)}
          />
        ),
      },
      {
        headerName: 'Employee ID - Staff Name',
        id: 'Name',
        width: 300,
        renderCell: (row: AddStaff) => `${row.EmployeeId} - ${row.Name}`,
      },
      {
        headerName: 'Position',
        id: 'Designation',
        width: 150,
      },
      {
        headerName: 'Department',
        id: 'Department',
        width: 360,
      },
    ],
    [selectedEmployeesMap, handleCheckboxChange]
  );

  const { tableProps } = useClientTable({
    keyword: debouncedKeyword,
    rows: items,
    columns,
  });

  return (
    <Modal open={open} onClose={handleClose}>
      <Box sx={style}>
        {/* <div
          style={{
            textAlign: 'end',
            padding: '0px',
            position: 'relative',
            left: '0px',
          }}
        >
          <IconButton
            sx={{ color: 'red', fontSize: '22px' }}
            icon={<FontAwesomeIcon icon={faClose} />}
            onClick={handleClose}
            label="Close"
          />
        </div> */}

        <div style={{ textAlign: 'center' }}>
          <Typography
            variant="h2"
            component="h2"
            sx={{
              color: 'rgb(0, 46, 72)',
              fontWeight: '700',
              fontSize: '1.25rem',
              lineHeight: '1.5',
            }}
          >
            Add Employee
          </Typography>
        </div>

        <Box
          sx={{
            display: { xs: 'none', sm: 'flex' },
            alignItems: 'center',
            mb: '3px',
            justifyContent: 'end',
          }}
        >

          <Box>
            <Searchbar onChange={handleSearchChange} />
          </Box>


          <Box sx={{ mx: 1 }}>
            <Autocomplete
              sx={{ width: 250 }}
              options={costCentreInfos}
              getOptionLabel={option => option.label}
              value={
                costCentreInfos.find(
                  option => option.value === departmentValue
                ) || null
              }
              onChange={(event, newValue) => {
                handleDepartmentChange(newValue ? newValue.value : null);
              }}
              renderInput={params => (
                <TextField {...params} label="Department" />
              )}
            />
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
            rows={items}
          />
        </Box>

        <Box sx={{ mt: 1, textAlign: 'end' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            {Array.from(selectedEmployeesMap.values()).map(employee => (
              <Chip
                key={employee.id}
                label={employee.name}
                onDelete={() => handleChipDelete(employee.id)}
                sx={{ margin: '2px' }}
                color="primary"
                variant="outlined"
              />
            ))}
          </Box>
          <Button
            color="error"
            variant="outlined"
            onClick={handleClose}
            sx={{ margin: '0 10px' }}
          >
            Cancel
          </Button>
          <Button
            color="secondary"
            variant="contained"
            onClick={handleAddSelectedStaff}
            disabled={selectedEmployeesMap.size === 0}
          >
            Add Employee{selectedEmployeesMap.size > 1 ? 's' : ''}
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default AddApproverModal;
