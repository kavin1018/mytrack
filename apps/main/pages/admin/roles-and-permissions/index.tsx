import React, { useEffect, useState, useCallback, useContext } from 'react';
import {
  Typography,
  Grid,
  SwitchProps,
  Box,
  CircularProgress,
  IconButton as MUIIconButton,
  SvgIcon,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Table as MUITable,
  TableContainer,
  TableBody,
  TableRow,
  TableCell,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import Toggle from '@mmhe/client/components/Toggles/index';
import TextField from '@mmhe/client/components/TextField';
import Button from '@mmhe/client/components/Button';
import Table from '@mmhe/client/components/Table';
import ConfirmationDialog from './confirmDialog';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import debounce from 'lodash/debounce';
import { getPermissions } from '@api/admin/role';
import { Tab, Tabs } from '@mui/material';
import axios from 'axios';

import { constants } from '@mmhe/core';
import { downloadCsv } from '@mmhe/client/components/Table/csv';

import { useClientTable } from '@mmhe/client/components/Table/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBan,
  faEdit,
  faPlus,
  faPlusCircle,
  faRefresh,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import IconButton from '@mmhe/client/components/IconButtons';
import AddApproverModal from './AddApproverModal';
import { Autocomplete, TextField as MuiTextField } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { InputAdornment } from '@mui/material';
import { IconButton as TestIcon } from '@mui/material';

import {
  getAllItems,
  createItem,
  updateItem,
  deleteItem,
  Item,
  getDepartments,
  updateStatusItem,
  updateRoleItem,
  createRoleItem,
  getAllRoles,
  updateRoleStatusItem,
  deleteRoleItem,
} from '@api/admin/role';
import { useRouter } from 'next/router';
import ssrModule from '@modules/ssr';
import snackbar from '@modules/snackbar';
import DeleteConfirmationModal from '@components/DeleteModal/index';
import SvgDeleteIcon from '../../admin/assets/actionIcons/delete.svg';
import { getMastersRoles } from '@api/admin/employee';
import { UserContext } from '@contexts/user/context';
import { getUserRoleItems } from '@api/admin/userType';
import { GetServerSideProps } from 'next';
import { getDecryptedItem } from '@utils/storageHelper';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

const ROW_HEIGHT = 30;
const TABLE_MIN_HEIGHT = 440;

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;

type LabeledToggleProp = {
  onChange: (
    event: React.ChangeEvent<HTMLInputElement>,
    checked: boolean
  ) => void;
  value?: boolean;
  label?: string;
  color?: SwitchProps['color'];
};

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

interface TypeOption {
  value: string;
  label: string;
  EmployeeIds?: string;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`roles-tabpanel-${index}`}
      aria-labelledby={`roles-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export default function SpouseRelationship(props: LabeledToggleProp) {
  const [tabValue, setTabValue] = useState(0);
  // ... (keep other existing state declarations)

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };
  const [toggleStates, setToggleStates] = useState<{ [key: number]: boolean }>(
    {}
  );
  const [permissionsList, setPermissionsList] = useState<any[]>([]);
  const [tempSelectedPermissions, setTempSelectedPermissions] = useState<
    number[]
  >([]);

  const [isTextFieldVisible, setIsTextFieldVisible] = useState(false);
  const [editLBVFopen, setEditLBVFOpen] = useState(false);
  const [roleOptions, setRoleOptions] = useState<TypeOption[] | any>([]);
  const [selectedRoleIsHR, setSelectedRoleIsHR] = useState<any>(null);
  const [selectedRoleIsApprover, setSelectedRoleIsApprover] =
    useState<any>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isRoleEditMode, setIsRoleEditMode] = useState(false);
  const [formState, setFormState] = useState<{
    RoleId: number | null;
    Name: string;
    Description: string;
    Department: string;
    Role?: any;
    CostCentreCodes: string;
    PermissionIds: number[];
    EmployeeIds: number[];
  }>({
    RoleId: 0,
    Name: '',
    Description: '',
    Department: '',
    CostCentreCodes: '',
    PermissionIds: [],
    EmployeeIds: [],
  });

  const resetForm = () => {
    setFormState({
      RoleId: 0,
      Name: '',
      Description: '',
      Department: '',
      CostCentreCodes: '',
      PermissionIds: [],
      EmployeeIds: [],
    });
    setSelectedDepartments([]);
    setSelectedPermissions([]);
    setSelectedApprover([]);
    setIsEditMode(false);
    // setIsTextFieldVisible(false);
  };
  const handlePermissionsChange = (permissions: number[]) => {
    setSelectedPermissions(permissions);
  };

  // fetch employee list
  // Employee
  const [selectedApprover, setSelectedApprover] = useState<
    { id: string; name: string }[]
  >([]);
  const [isAddApproverModalOpen, setIsAddApproverModalOpen] = useState(false);

  const handleOpenApproverModal = () => {
    setIsAddApproverModalOpen(true);
  };

  const handleCloseApproverModal = () => {
    setIsAddApproverModalOpen(false);
  };

  const handleApproverSelect = (employees: { id: string; name: string }[]) => {
    // If you want to just take the first employee or handle multiple
    setSelectedApprover(employees);
    handleCloseApproverModal();
  };
  //
  const [selectedRoleValue, setSelectedRoleValue] = useState<boolean>(false);

  const [departmentOptions, setDepartmentOptions] = useState<TypeOption[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<TypeOption[]>(
    []
  );
  const [selectedRoleDepartments, setSelectedRoleDepartments] = useState<
    TypeOption[]
  >([]);
  const [selectedRoleEmployeeIds, setSelectedRoleEmployeeIds] = useState<
    number[]
  >([]);

  useEffect(() => {
    const fetchAllPermissions = async () => {
      try {
        const allPermissions = await getPermissions();
        const transformedData = allPermissions.map(moduleItem => ({
          moduleId: moduleItem.ModuleId,
          moduleName: moduleItem.ModuleName,
          pages: moduleItem.page.map(page => ({
            id: page.id,
            name: page.Name,
          })),
        }));
        setPermissionsList(transformedData);
      } catch (error) {
        console.error('Error fetching permissions:', error);
      }
    };
    fetchAllPermissions();
  }, []);

  const handleInlinePermissionToggle = (id: number) => {
    const updated = selectedPermissions.includes(id)
      ? selectedPermissions.filter(p => p !== id)
      : [...selectedPermissions, id];
    setSelectedPermissions(updated);
    setFormState(prev => ({ ...prev, PermissionIds: updated }));
  };

  // Fetch departments on component mount
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const departments = await getDepartments();
        const formattedOptions = [
          { value: 'All', label: 'All' }, // Add All option at the beginning
          ...departments.map(dept => ({
            value: dept.CostCentreCode,
            label: dept.Department,
          })),
        ];
        setDepartmentOptions(formattedOptions);
      } catch (error) {
        console.error('Error fetching departments:', error);
        snackbar.open({
          message: 'Failed to fetch departments',
          variant: 'error',
        });
      }
    };

    fetchDepartments();
  }, []);

  const departmentHandleChange = (
    event: React.SyntheticEvent,
    newValue: TypeOption[]
  ) => {
    // If "All" is selected, only keep "All"
    if (newValue.some(option => option.value === 'All')) {
      setSelectedDepartments([{ value: 'All', label: 'All' }]);
      return;
    }

    // If any other option is selected while "All" was previously selected
    // Clear "All" and keep the new selections
    const filteredValues = newValue.filter(option => option.value !== 'All');
    setSelectedDepartments(filteredValues);
  };
  const roleDepartmentHandleChange = (
    event: React.SyntheticEvent,
    newValue: TypeOption[]
  ) => {
    // If "All" is selected, only keep "All"
    if (newValue.some(option => option.value === 'All')) {
      setSelectedRoleDepartments([{ value: 'All', label: 'All' }]);
      return;
    }

    // If any other option is selected while "All" was previously selected
    // Clear "All" and keep the new selections
    const filteredValues = newValue.filter(option => option.value !== 'All');
    setSelectedRoleDepartments(filteredValues);
  };

  const availableDepartmentOptions = departmentOptions.filter(
    option =>
      !selectedDepartments.some(selected => selected.value === option.value)
  );
  const availableRoleDepartmentOptions = departmentOptions.filter(
    option =>
      !selectedRoleDepartments.some(selected => selected.value === option.value)
  );
  //
  const [resetTrigger, setResetTrigger] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [items, setItems] = useState<any>([]);
  const [roleItems, setRoleItems] = useState<any>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const router = useRouter();
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [deleteRoleConfirmationOpen, setDeleteRoleConfirmationOpen] =
    useState(false);
  const [
    editEmployeeRoleConfirmationOpen,
    setEditEmployeeRoleConfirmationOpen,
  ] = useState(false);
  const [deleteDimesionId, setDeleteDimensionId] = useState<number | null>(
    null
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null
  );
  const [roleTotalCount, setRoleTotalCount] = useState(0);
  const [editDimesionId, setEditDimensionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<Item | null>(null);
  const { user } = useContext(UserContext);
  const [isRoleHR, setIsRoleHR] = useState<boolean>(false);
  const [isHR, setIsHR] = useState<boolean>(false);
  const [isApprover, setIsApprover] = useState<boolean>(false);
  const [createMode, setCreateMode] = useState<boolean>(false);

  const [totalCount, setTotalCount] = useState(0);
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  // Role simple edit modal state
  const [isRoleSimpleEditOpen, setIsRoleSimpleEditOpen] = useState(false);
  const [editRoleForm, setEditRoleForm] = useState<{
    RoleId: number | null;
    Name: string;
    Description: string;
  }>({ RoleId: null, Name: '', Description: '' });

  const openRoleSimpleEdit = (row: any) => {
    setEditRoleForm({
      RoleId: Number(row.RoleId),
      Name: row.Name || row.RoleName || '',
      Description: row.Description || '',
    });
    setIsRoleSimpleEditOpen(true);
  };

  const closeRoleSimpleEdit = () => {
    setIsRoleSimpleEditOpen(false);
    setEditRoleForm({ RoleId: null, Name: '', Description: '' });
  };

  // Submit updated role name/description
  const updateRole = async () => {
    if (!editRoleForm.RoleId) {
      snackbar.open({ message: 'Invalid RoleId', variant: 'error' });
      return;
    }
    if (!editRoleForm.Name.trim()) {
      snackbar.open({ message: 'Role Name is required', variant: 'error' });
      return;
    }
    try {
      setIsSubmitting(true);
      await (updateRoleItem as any)(editRoleForm.RoleId, {
        Name: editRoleForm.Name,
        Description: editRoleForm.Description,
      });
      snackbar.open('Role updated successfully');
      closeRoleSimpleEdit();
      // refresh roles table
      fetchRolesItems(
        roleCondition.paginationModel.page,
        roleCondition.paginationModel.pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to update role';
      snackbar.open({ message: msg, variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const [condition, setCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'EmployeeRoleId', // Set your default sort column
      orderBy: 'desc' as any, // Set your default sort direction
    } as SortModel, // Initialize as an empty array of SortModel type
  });

  const [roleCondition, setRoleCondition] = useState<Condition>({
    paginationModel: { page: 1, pageSize: 10 },
    filters: [],
    sortModel: {
      sortBy: 'RoleId', // Set your default sort column
      orderBy: 'desc' as any, // Set your default sort direction
    } as SortModel, // Initialize as an empty array of SortModel type
  });

  const fetchRoles = async () => {
    try {
      const response = await getMastersRoles(); // Assuming getMasters() returns the API response
      if (response && response.roles) {
        const formattedRoles = response.roles.map((role: any) => ({
          value: role.RoleId.toString(), // Ensure it's a string
          label: role.Name,
          EmployeeIds: role.EmployeeIds || '',
          IsHR: role.IsHR,
          IsApprover: role.IsApprover,
        }));
        setRoleOptions(formattedRoles);
      }
    } catch (error) {
      console.log('Error fetching roles:', error);
    }
  };
  useEffect(() => {
    fetchRoles();
  }, []);

  // function for list API
  const fetchItems = async (
    page: number,
    pageSize: number,
    keyword: string,
    sortModel: SortModel,
    roleId?: string
  ) => {
    setLoading(true);

    try {
      const { page, pageSize } = condition.paginationModel;
      const { data: fetchedItems, totalCount } = await getAllItems(
        page,
        pageSize,
        keyword,
        sortModel.sortBy,
        sortModel.orderBy.toLowerCase(),
        roleId
      );

      const roles = fetchedItems.map((item: any) => ({
        value: item.Role[0]?.RoleId,
        label: item.Role[0]?.Name,
      }));

      // Set unique roles to avoid duplicates
      const uniqueRoles = Array.from(
        new Map(roles.map((role: any) => [role.value, role])).values()
      );

      const finalItems = fetchedItems.map((item: any) => ({
        EmployeeRoleId: item.EmployeeRoleId,
        EmployeeId: item.EmployeeId,
        EmployeeName: item.EmployeeName,
        RoleId: item.RoleId,
        IsHR: item.IsHR,
        IsApprover: item.IsApprover,
        Status: item.Status || 'Inactive',
        CreatedBy: item.CreatedBy,
        ModifiedBy: item.ModifiedBy,
        CreatedDate: item.CreatedDate,
        ModifiedDate: item.ModifiedDate,
        ModifiedDateFormat: item.ModifiedDateFormat,
        // Extract role information
        RoleName: item.Role?.Name || item.RoleName || '',
        DepartmentName: item.Departments || '',
        CostCentreCodes: item.CostCentreCodes || '',
        // Description: item.Role[0]?.Description || '',
        Description: item.Role?.Description || '',
        PermissionIds:
          item.Role[0]?.RolePermission?.map((perm: any) => perm.PermissionId) ||
          [],
      }));

      setItems(finalItems);
      setTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
  }, [
    condition.paginationModel.page,
    condition.paginationModel.pageSize,
    condition.sortModel,
    debouncedKeyword,
  ]);

  const fetchUserData = async () => {
    try {
      const storedUserData = getDecryptedItem('userRoleData');
      if (!storedUserData) {
        console.error('No user data found in localStorage');
        return;
      }

      const parsedData = storedUserData;
      const employee = parsedData;
      console.log("Employee", employee);
      setIsHR(employee.EmployeeRole.IsHR === 1 ? true : false);
      setIsApprover(employee.EmployeeRole.IsApprover === 1 ? true : false);
      setIsRoleHR(employee.Role === 'HR' ? true : false);
    } catch (error) {
      console.log('Error fetching user data:', error);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchRolesItems = async (
    page: number,
    pageSize: number,
    sortBy: string,
    orderBy: string
  ) => {
    try {
      setLoading(true);
      const { data: fetchedRoles, totalCount } = await getAllRoles(
        page,
        pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
      setRoleItems(fetchedRoles);
      setRoleTotalCount(totalCount);
    } catch (error) {
      console.error('Error fetching roles:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRolesItems(
      roleCondition.paginationModel.page,
      roleCondition.paginationModel.pageSize,
      roleCondition.sortModel.sortBy,
      roleCondition.sortModel.orderBy.toLowerCase()
    );
  }, []);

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

  const handleRoleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setRoleCondition(newCondition);
    if (changedProperties.includes('paginationModel')) {
      fetchRolesItems(
        newCondition.paginationModel.page,
        newCondition.paginationModel.pageSize,
        newCondition.sortModel.sortBy,
        newCondition.sortModel.orderBy.toLowerCase()
      );
    }
  };
  const handleConditionChange = (
    newCondition: any,
    changedProperties: string[]
  ) => {
    setCondition(newCondition);
    if (changedProperties.includes('paginationModel')) {
      fetchItems(
        newCondition.paginationModel.page,
        newCondition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel
      );
    }
  };

  // Create a debounced function
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setDebouncedKeyword(value);
    }, 3000), // 300ms delay
    []
  );

  // Handle search input change
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setKeyword(value);
    debouncedSearch(value);
  };

  // function for create API
  const addForm = async (event: React.FormEvent) => {
    event.preventDefault();

    // Validate form fields
    if (!formState.Name.trim()) {
      snackbar.open('Role Name is required', { variant: 'error' });
      return;
    }

    if (selectedDepartments.length === 0) {
      snackbar.open('Department is required', { variant: 'error' });
      return;
    }

    if (selectedPermissions.length === 0) {
      snackbar.open('Please select at least one permission', {
        variant: 'error',
      });
      return;
    }

    if (selectedApprover.length === 0) {
      snackbar.open('Please select atleast one Employee', { variant: 'error' });
      return;
    }

    const employeeIds = selectedApprover.map(emp => parseInt(emp.id, 10));

    // Prepare the payload
    const itemData = {
      Name: formState.Name,
      DepartmentName: selectedDepartments.map(dept => dept.label).join(','),
      CostCentreCodes: selectedDepartments.map(dept => dept.value).join(','),
      PermissionIds: selectedPermissions,
      EmployeeIds: [],
    };

    try {
      const createdItem = await createItem(itemData);
      console.log('Item created successfully:', createdItem);

      snackbar.open('Role created successfully');

      // setTimeout(() => {
      //   router.reload();
      // }, 1000);

      setSelectedDepartments([]);
      setSelectedPermissions([]);

      // Refresh items list
      await fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel
      );
    } catch (error: any) {
      console.error('Error:', error);

      // Extract the message from the API response
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Failed to createdd rolkke';

      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });

      throw error;
    }
  };
  //

  // function for delete with confirmation dialog
  const handleDeleteClick = (EmployeeRoleId: number) => {
    setDeleteDimensionId(EmployeeRoleId);
    setDeleteConfirmationOpen(true);
  };
  const handleRoleDeleteClick = (RoleId: number) => {
    setDeleteDimensionId(RoleId);
    setDeleteRoleConfirmationOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        const response = await deleteItem(deleteDimesionId);
        const updatedItems = items.filter(
          (item: any) => item.EmployeeRoleId !== deleteDimesionId
        );
        setItems(updatedItems);
        fetchItems(
          condition.paginationModel.page,
          condition.paginationModel.pageSize,
          debouncedKeyword,
          condition.sortModel
        );
        fetchRolesItems(
          roleCondition.paginationModel.page,
          roleCondition.paginationModel.pageSize,
          roleCondition.sortModel.sortBy,
          roleCondition.sortModel.orderBy.toLowerCase()
        );
        setIsRoleEditMode(false);
        snackbar.open({
          message: `${response.message}`,
          variant: 'success',
        });
      } catch (error) {
        console.error('Error deleting question:', error);
        snackbar.open('Error deleting question');
      } finally {
        setDeleteConfirmationOpen(false);
        setDeleteDimensionId(null);
      }
    }
  };

  const handleRoleDeleteConfirm = async () => {
    if (deleteDimesionId !== null) {
      try {
        const response = await deleteRoleItem(deleteDimesionId);
        const updatedItems = items.filter(
          (item: any) => item.EmployeeRoleId !== deleteDimesionId
        );
        setItems(updatedItems);

        snackbar.open({
          message: `${response.message}`,
          variant: 'success',
        });
        setDeleteRoleConfirmationOpen(false);
        fetchRolesItems(
          roleCondition.paginationModel.page,
          roleCondition.paginationModel.pageSize,
          roleCondition.sortModel.sortBy,
          roleCondition.sortModel.orderBy.toLowerCase()
        );
        setIsRoleEditMode(false);
      } catch (error) {
        console.error('Error deleting question:', error);
        snackbar.open('Error deleting question');
      } finally {
        setDeleteConfirmationOpen(false);
        setDeleteDimensionId(null);
      }
    }
  };
  //

  const [roleEmployees, setRoleEmployees] = useState<
    { id: string; name: string }[]
  >([]);

  // Function to fetch employees by role ID
  const fetchEmployeesByRoleId = async (roleId: number) => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/employee-role?page=1&pageSize=10&roleId=${roleId}`, // Your API endpoint  // Data you're sending in the request body
        {
          headers: {
            'Content-Type': 'multipart/form-data', // The content type for form data
          },
          withCredentials: true, // Ensure cookies or session information are sent with the request
        }
      );
      const data = await response.data;

      // Transform the API response to match the expected format
      const employeeData = data.map((item: any) => ({
        id: item.EmployeeId.toString(),
        name: item.EmployeeName,
      }));

      setRoleEmployees(employeeData);
      setSelectedApprover(employeeData); // Update the selected approvers
    } catch (error) {
      console.error('Error fetching employees for role:', error);
      snackbar.open({
        message: 'Failed to fetch employees for this role',
        variant: 'error',
      });
    }
  };

  const handleEditRoleOpen = async (item: any) => {
    if (!givePermission()) {
      snackbar.open({
        message: 'You do not have permission to edit this role',
        variant: 'error',
      });
      return;
    }
    if (!item.RoleId) {
      snackbar.open({
        message: 'RoleId is not found',
        variant: 'error',
      });
    }
    try {
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel,
        String(item.RoleId || selectedRoleId)
      );

      setIsRoleEditMode(true);
      setSelectedRoleId(item.RoleId);
      // 🌟 Set selected permissions from RolePermission array
      const permissions = item.RolePermission
        ? item.RolePermission.map((perm: any) => perm.PermissionId)
        : [];
      setSelectedPermissions(permissions);
      setFormState(prev => ({
        ...prev,
        PermissionIds: permissions,
      }));

      setSelectedRoleValue(true);
      setIsTextFieldVisible(true);
      setFormState({
        ...formState,
        Name: item.Name, // Update name as user types
        Description: item.Description,
      });

      // Inside handleEditLBVFOpen:
      const departmentNames = item.DepartmentName?.split(',');
      const costCenterCodes = item.CostCentreCodes
        ? item.CostCentreCodes.split(',')
        : [];

      // Create the department array with proper mapping
      if (!departmentNames) {
        console.error('departmentNames or costCenterCodes is undefined');
        return;
      }

      const departmentArray = departmentNames.map((dept: any, index: any) => ({
        value: costCenterCodes?.[index]?.trim() || dept.trim(),
        label: dept.trim(),
      }));

      // setSelectedDepartments(departmentArray);
      setSelectedRoleDepartments(departmentArray);

      // 🔥 Fix: Ensure EmployeeIds is a string before splitting
      const employeeIdsArray = item.EmployeeIds
        ? String(item.EmployeeIds)
          .split(',')
          .map(id => parseInt(id.trim(), 10))
        : [];

      console.log('employeeIdsArray', item.IsHR); // ✅ Now should print correct IDs

      setSelectedRoleEmployeeIds(employeeIdsArray);
      setSelectedRoleIsHR(item.IsHR);
      setSelectedRoleIsApprover(item.IsApprover);
    } catch (error) {
      console.log('Unexcepted Error');
    } finally {
      setTimeout(() => {
        const element = document.getElementById('role-permissions');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  };
  // Modify handleEditLBVFOpen to use this function
  const handleEditLBVFOpen = async (item: Item, isEmployeeEdit?: boolean) => {
    setIsEditMode(true);
    setSelectedRoleValue(false);
    setEditDimensionId(item.EmployeeRoleId || item.RoleId);
    if (isEmployeeEdit) {
      setEditEmployeeRoleConfirmationOpen(true);
      setSelectedEmployeeId(item.EmployeeId);
    }

    if (isEmployeeEdit) {
      // Inside handleEditLBVFOpen:
      const departmentNames = item.DepartmentName.split(',');
      const costCenterCodes = item.CostCentreCodes
        ? item.CostCentreCodes.split(',')
        : [];

      // Create the department array with proper mapping
      if (!departmentNames || !costCenterCodes) {
        console.error('departmentNames or costCenterCodes is undefined');
        return;
      }

      const departmentArray = departmentNames.map((dept, index) => ({
        value: costCenterCodes?.[index]?.trim() || dept.trim(),
        label: dept.trim(),
      }));

      setSelectedDepartments(departmentArray);
    }

    // Transform EmployeeRole data to match the expected format
    const employeeData = [
      {
        id: item.EmployeeId,
        name: item.EmployeeName,
      },
    ];

    // const role = item.Role && item.Role.length > 0 ? item.Role[0] : null;

    const role = item.Role || null;

    setFormState({
      RoleId: item.RoleId,
      // Name: item.Role && item.Role.length > 0 ? item.Role[0].Name : '',
      Name: item.RoleName,
      Description: item.Description,
      Department: item.DepartmentName,
      CostCentreCodes: item.CostCentreCodes,
      PermissionIds: role
        ? role.RolePermission?.map((perm: any) => perm.PermissionId) || []
        : [],
      EmployeeIds: item.EmployeeRole?.map(emp => emp.EmployeeId) || [],
    });

    // setSelectedApprover(employeeData); // Set the selected employees
    setSelectedRow(item); // Set the selected row to access IsHR and IsApprover
    console.log('emp', employeeData);
  };

  // Combined submit handler for both create and update
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (selectedDepartments.length === 0) {
      snackbar.open('Department is required', { variant: 'error' });
      return;
    }
    const EmployeeRoleValue = formState.Name
      ? formState.Name
      : roleOptions.find((option: any) => option.value === formState.RoleId)
        ?.label;
    if (!EmployeeRoleValue) {
      snackbar.open({ message: 'Please select the role', variant: 'error' });
      return;
    }

    const updateData = {
      Name: formState.Name
        ? formState.Name
        : roleOptions.find((option: any) => option.value === formState.RoleId)
          ?.label,
      DepartmentName: selectedDepartments.map(dept => dept.label).join(','),
      // Ensure we're getting the proper CostCentreCodes
      CostCentreCodes: selectedDepartments.map(dept => dept.value).join(','),
      PermissionIds: selectedPermissions,
      RoleId: Number(formState.RoleId),
      EmployeeId:
        selectedApprover.length === 1 && selectedApprover[0]
          ? parseInt(selectedApprover[0].id, 10)
          : Number(selectedEmployeeId),
      IsHR: selectedRow?.IsHR,
      IsApprover: selectedRow?.IsApprover,
    };

    try {
      setIsSubmitting(true);
      if (editDimesionId) {
        await updateItem(Number(editDimesionId), updateData);
        snackbar.open('Role updated successfully');
        setEditEmployeeRoleConfirmationOpen(false);
        setSelectedRoleValue(true);
        setIsEditMode(false);
        // setIsRoleEditMode(false);
        // resetForm();
      }
      setSelectedRoleValue(true);
      // setIsTextFieldVisible(false);
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel,
        String(formState.RoleId)
      );

      fetchRolesItems(
        roleCondition.paginationModel.page,
        roleCondition.paginationModel.pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
      // resetForm();
      // setIsEditMode(false);
    } catch (error: any) {
      console.error('Error saving item:', error);

      // Extract API response message
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        `Failed to ${isEditMode ? 'update' : 'create'} role`;

      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateRoleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    // if (selectedDepartments.length === 0) {
    //   snackbar.open('Department is required', { variant: 'error' });
    //   return;
    // }

    const itemData = {
      Name: formState.Name
        ? formState.Name
        : roleOptions.find((option: any) => option.value === formState.RoleId)
          ?.label,
      // DepartmentName: selectedDepartments.map(dept => dept.label).join(','),
      DepartmentName: 'All',
      Description: formState.Description,
      CostCentreCodes:
        selectedDepartments.map(dept => dept.value).join(',') || 'All',
      PermissionIds: selectedPermissions,
      // EmployeeIds: selectedApprover.map(emp => parseInt(emp.id, 10)),
      // EmployeeIds: [260781],

      EmployeeIds:
        selectedApprover.length > 1
          ? selectedApprover.map(emp => parseInt(emp.id, 10)) // Include all selected employee IDs
          : selectedApprover.length === 1 && selectedApprover[0]?.id
            ? [parseInt(selectedApprover[0].id, 10)] // Include the existing employee ID if only one selected
            : [],
    };

    try {
      const createdItem = await createItem(itemData);
      snackbar.open({
        message: 'Role created successfully',
        variant: 'success',
      });
      handleExitCreateMode();

      resetForm();

      fetchRolesItems(
        roleCondition.paginationModel.page,
        roleCondition.paginationModel.pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
    } catch (error: any) {
      console.error('Error saving item:', error);

      // Extract API response message
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        `Failed to ${isEditMode ? 'update' : 'create'} role`;

      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });
      fetchRolesItems(
        roleCondition.paginationModel.page,
        roleCondition.paginationModel.pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
    }
  };

  const handleUpdateSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (selectedRoleDepartments.length === 0) {
      snackbar.open('Department is required', { variant: 'error' });
      return;
    }
    // if (selectedApprover.length === 0) {
    //   snackbar.open('Please select at least one Employee', {
    //     variant: 'error',
    //   });
    //   return;
    // }
    if (selectedPermissions.length === 0) {
      snackbar.open('Please select at least one permission', {
        variant: 'error',
      });
      return;
    }

    try {
      setIsSubmitting(true);

      // Send ONLY newly selected EmployeeIds; do not include existing ones
      const newEmployeeIds = Array.from(
        new Set(selectedApprover.map((emp: any) => parseInt(emp.id, 10)))
      );

      const updateData = {
        Name: formState.Name
          ? formState.Name
          : roleOptions.find((option: any) => option.value === selectedRoleId)
            ?.label,
        DepartmentName: selectedRoleDepartments
          .map(dept => dept.label)
          .join(','),
        // Make sure this consistently extracts the CostCentreCodes
        CostCentreCodes: selectedRoleDepartments
          .map(dept => dept.value)
          .join(','),
        Description: formState.Description || '',
        PermissionIds: selectedPermissions,
        EmployeeIds: newEmployeeIds,
        RoleId: Number(selectedRoleId),
        // IsHR: selectedRoleIsHR || 0,
        // IsApprover: selectedRoleIsApprover || 0,
      };

      // await updateRoleItem(Number(selectedRoleId), updateData);
      await createRoleItem(updateData);
      snackbar.open('Role updated successfully');
      resetForm();
      handleResetRole();

      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel
      );

      resetForm();
      handleResetRole();
      setSelectedRoleId(undefined);
      setTimeout(() => {
        router.reload();
      }, 1000);
    } catch (error: any) {
      console.error('Error saving item:', error);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        `Failed to ${isEditMode ? 'update' : 'create'} role`;

      snackbar.open({
        message: errorMessage,
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
      // setIsEditMode(false);
    }
  };

  // Toggle status
  const handleToggleChange = async (id: number, checked: boolean) => {
    try {
      await updateStatusItem(id, {
        Status: checked ? 'Active' : 'Inactive',
      });
      snackbar.open(`Status updated successfully`);
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel,
        String(selectedRoleId)
      );
      // resetForm();
    } catch (error) {
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    }
  };

  const handleToggleRoleChange = async (id: number, checked: boolean) => {
    try {
      await updateRoleStatusItem(id, {
        // id: id,
        Status: checked ? 'Active' : 'InActive',
      });
      snackbar.open(`Status updated successfully`);
      fetchItems(
        condition.paginationModel.page,
        condition.paginationModel.pageSize,
        debouncedKeyword,
        condition.sortModel
      );
      fetchRolesItems(
        roleCondition.paginationModel.page,
        roleCondition.paginationModel.pageSize,
        roleCondition.sortModel.sortBy,
        roleCondition.sortModel.orderBy.toLowerCase()
      );
      setIsRoleEditMode(false);
      resetForm();
    } catch (error) {
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    }
  };

  const handleIsHRChange = (row: Item) => {
    setEditDimensionId(row.EmployeeRoleId); // Set the ID for the row being edited
    setIsEditMode(true); // Set edit mode
    setConfirmationDialogOpen(true); // Open confirmation dialog
    setSelectedRow(row); // Store the selected row for later use
    const departmentNames = row.DepartmentName.split(',');
    const costCenterCodes = row.CostCentreCodes
      ? row.CostCentreCodes.split(',')
      : [];
    const departmentArray = departmentNames.map((dept: any, index: any) => ({
      value: costCenterCodes?.[index]?.trim() || dept.trim(),
      label: dept.trim(),
    }));
    setSelectedRoleId(row.RoleId);

    setSelectedDepartments(departmentArray);
    setTempSelectedPermissions([...selectedPermissions]);
  };

  const handleConfirmation = async (confirm: boolean) => {
    try {
      if (confirm && selectedRow) {
        const updatedData = {
          Name: formState.Name,
          DepartmentName: selectedDepartments.map(dept => dept.label).join(','),
          CostCentreCodes: selectedDepartments
            .map(dept => dept.value)
            .join(','),
          PermissionIds: [...selectedPermissions],
          // EmployeeIds: selectedApprover.map(emp => parseInt(emp.id, 10)),
          // EmployeeIds: [260781],
          RoleId: Number(selectedRow.RoleId),
          EmployeeId: selectedRow.EmployeeId,
          IsHR: selectedRow.IsHR === 1 ? 0 : 1, // Toggle the IsHR value
        };
        await updateItem(Number(editDimesionId), updatedData); // Call the update API
        snackbar.open('Employee status updated successfully');

        fetchItems(
          condition.paginationModel.page,
          condition.paginationModel.pageSize,
          debouncedKeyword,
          condition.sortModel,
          String(selectedRoleId)
        );
        // resetForm();
        // setIsEditMode(false);
      }
      setConfirmationDialogOpen(false); // Close the dialog
      // setSelectedRow(null); // Clear selected row
      setSelectedPermissions([...tempSelectedPermissions]);
      setIsEditMode(true);
      // handleEditRoleOpen(selectedRow);
      // setSelectedRoleValue(true);
      // fetchRolesItems();
    } catch (error) {
      console.error('Error updating HR status:', error);
      snackbar.open({
        message: 'Failed to update HR status',
        variant: 'error',
      });
    }
  };

  const [isApproverConfirmationOpen, setIsApproverConfirmationOpen] =
    useState(false);

  // Modify handleIsApproverChange to open the new confirmation dialog
  const handleIsApproverChange = (row: Item) => {
    setEditDimensionId(row.EmployeeRoleId); // Set the ID for the row being edited
    setIsEditMode(true); // Set edit mode
    setSelectedRow(row); // Store the selected row for later use
    setIsApproverConfirmationOpen(true); // Open the new confirmation dialog
    const departmentNames = row.DepartmentName.split(',');
    const costCenterCodes = row.CostCentreCodes
      ? row.CostCentreCodes.split(',')
      : [];
    const departmentArray = departmentNames.map((dept: any, index: any) => ({
      value: costCenterCodes?.[index]?.trim() || dept.trim(),
      label: dept.trim(),
    }));
    setSelectedRoleId(row.RoleId);

    setSelectedDepartments(departmentArray);
    setTempSelectedPermissions([...selectedPermissions]);
  };

  // New confirmation handler for isApprover
  const handleIsApproverConfirmation = async (confirm: boolean) => {
    try {
      if (confirm && selectedRow) {
        const updatedData = {
          Name: formState.Name,
          DepartmentName: selectedDepartments.map(dept => dept.label).join(','),
          CostCentreCodes: selectedDepartments
            .map(dept => dept.value)
            .join(','),
          PermissionIds: [...selectedPermissions],
          RoleId: Number(selectedRow.RoleId),
          EmployeeId: selectedRow.EmployeeId,
          IsHR: selectedRow.IsHR, // Keep existing logic for IsHR
          IsApprover: selectedRow.IsApprover === 1 ? 0 : 1, // Toggle the IsApprover value
        };
        await updateItem(Number(editDimesionId), updatedData); // Call the update API
        snackbar.open('Employee status updated successfully');

        fetchItems(
          condition.paginationModel.page,
          condition.paginationModel.pageSize,
          debouncedKeyword,
          condition.sortModel,
          String(selectedRoleId)
        );
        // resetForm();
        // // setIsEditMode(false);
      }
      setIsApproverConfirmationOpen(false); // Close the dialog
      // setSelectedRow(null); // Clear selected row
      setIsEditMode(true);
      // Restore backup
      setSelectedPermissions([...tempSelectedPermissions]);
    } catch (error) {
      console.error('Error updating HR status:', error);
      snackbar.open({
        message: 'Failed to update HR status',
        variant: 'error',
      });
    } finally {
      setIsEditMode(false);
    }
  };

  const { tableProps, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Status',
        id: 'Status',
        width: 65,
        renderCell: (row: Item) => (
          <Box sx={{ padding: '8px' }}>
            <Toggle
              onChange={
                (event, checked) =>
                  handleToggleChange(Number(row.EmployeeRoleId), checked) // Use row.RoleId to identify the item
              }
              value={row.Status === 'Active'}
            />
          </Box>
        ),
      },
      {
        headerName: 'Role Name',
        id: 'RoleName',
        width: 140,
        // getFilterValue: row => row.Name ?? '',
        getSortValue: row => row.RoleName ?? '',
        getSearchValue: row => row.RoleName ?? '',
      },
      {
        headerName: 'Is HR',
        id: 'IsHR',
        width: 60,
        renderCell: (row: Item) => (
          <Box sx={{ padding: '0px' }}>
            {row.IsApprover === 1 ? (
              <Tooltip title="Employee is already Department Admin">
                <FontAwesomeIcon
                  icon={faBan}
                  color="red"
                  style={{ marginLeft: 12 }}
                />
              </Tooltip>
            ) : (
              <Checkbox
                checked={row.IsHR === 1}
                onChange={() => handleIsHRChange(row)}
                disabled={
                  !givePermission() ||
                  row.RoleName === 'Super Admin' ||
                  String(user?.employee?.employeeId) === String(row.EmployeeId)
                }
              />
            )}
          </Box>
        ),
      },
      {
        headerName: 'Is Department Admin',
        id: 'IsApprover',
        width: 170,
        renderCell: (row: Item) => (
          <Box sx={{ padding: '0px', pl: 5 }}>
            {row.IsHR === 1 ? (
              <Tooltip title="Employee is already HR Admin">
                <FontAwesomeIcon
                  icon={faBan}
                  color="red"
                  style={{ marginLeft: 12 }}
                />
              </Tooltip>
            ) : (
              <Checkbox
                checked={row.IsApprover === 1}
                onChange={() => handleIsApproverChange(row)}
                disabled={!givePermission()}
              />
            )}
          </Box>
        ),
      },

      {
        headerName: 'Department',
        id: 'DepartmentName',
        width: 300,
        // getFilterValue: row => row.DepartmentName ?? '',
        getSortValue: row => row.DepartmentName ?? '',
        getSearchValue: row => row.DepartmentName ?? '',
      },
      {
        headerName: 'Employee Name',
        id: 'EmployeeName',
        width: 300,
        // getFilterValue: row =>
        //   row.EmployeeRole?.map(emp => emp.EmployeeName).join(', ') || '',
        getSortValue: row =>
          row.EmployeeRole?.map(emp => emp.EmployeeName).join(', ') || '',
        getSearchValue: row =>
          row.EmployeeRole?.map(emp => emp.EmployeeName).join(', ') || '',
        // renderCell: row => {
        //   const employeeNames =
        //     row.EmployeeRole?.map(emp => emp.EmployeeName).join(', ') || '';
        //   return <div>{employeeNames}</div>;
        // },
      },
      {
        headerName: 'Modified By',
        id: 'ModifiedBy',
        width: 180,
        // getFilterValue: row => row.ModifiedBy ?? '',
        getSortValue: row => row.ModifiedBy ?? '',
        getSearchValue: row => row.ModifiedBy ?? '',
      },
      {
        headerName: 'Updated On',
        id: 'ModifiedDateFormat',
        width: 180,
        getSortValue: row => row.ModifiedDateFormat ?? '',
        getSearchValue: row => row.ModifiedDateFormat ?? '',
      },
    ],
    initialCondition: condition,
  });

  const { tableProps: dataTableProps, exportData: roleExportData } =
    useClientTable({
      keyword,
      rows: roleItems,
      columns: [
        {
          headerName: 'Status',
          id: 'Status',
          width: 65,
          renderCell: (row: Item) => (
            <Box sx={{ padding: '8px' }}>
              <Toggle
                onChange={
                  (event, checked) =>
                    handleToggleRoleChange(Number(row.RoleId), checked) // Use row.RoleId to identify the item
                }
                value={row.Status === 'Active'}
              />
            </Box>
          ),
        },
        {
          headerName: 'Role Name',
          id: 'Name',
          width: 250,
          // getFilterValue: row => row.Name ?? '',
          getSortValue: row => row.Name ?? '',
          getSearchValue: row => row.Name ?? '',
        },

        // {
        //   headerName: 'Department',
        //   id: 'DepartmentName',
        //   width: 350,
        //   // getFilterValue: row => row.DepartmentName ?? '',
        //   getSortValue: row => row.DepartmentName ?? '',
        //   getSearchValue: row => row.DepartmentName ?? '',
        // },
        {
          headerName: 'Role Description',
          id: 'Description',
          width: 350,
          // getFilterValue: row => row.DepartmentName ?? '',
          getSortValue: row => row.Description ?? '',
          getSearchValue: row => row.Description ?? '',
        },
        {
          headerName: 'Users',
          id: 'EmployeeCounts',
          width: 100,
          getSortValue: row => row.EmployeeCounts ?? '',
          getSearchValue: row => row.EmployeeCounts ?? '',
        },
        {
          headerName: 'Permissions',
          id: 'PermissionCounts',
          width: 130,
          getSortValue: row => row.PermissionCounts ?? '',
          getSearchValue: row => row.PermissionCounts ?? '',
        },
        {
          headerName: 'Modified By',
          id: 'ModifiedBy',
          width: 250,
          // getFilterValue: row => row.ModifiedBy ?? '',
          getSortValue: row => row.ModifiedBy ?? '',
          getSearchValue: row => row.ModifiedBy ?? '',
        },
        {
          headerName: 'Updated On',
          id: 'ModifiedDateFormat',
          width: 180,
          getSortValue: row => row.ModifiedDateFormat ?? '',
          getSearchValue: row => row.ModifiedDateFormat ?? '',
        },
      ],
      initialCondition: roleCondition,
    });

  // Hovering icons
  const smallIconStyle = { fontSize: '0.9rem' };

  const getRoleActions = (row: any) => {
    const actions: any[] = [
      {
        icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
        label: 'Edit',
        onClick: () => openRoleSimpleEdit(row),
        visiblity: 'visible',
        disabled: !givePermission() || row.RoleName === 'Super Admin',
      },
    ];
    if (row.EmployeeCounts === 0) {
      actions.push({
        icon: <SvgDeleteIcon width={16} height={16} />,
        label: 'Delete',
        onClick: () => {
          handleRoleDeleteClick(row.RoleId);
        },
        visiblity: 'visible',
        disabled:
          !givePermission() ||
          row.RoleName === 'Super Admin' ||
          String(user?.employee?.employeeId) === String(row.EmployeeId),
      });
    }
    return actions;
  };

  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
      label: 'Edit',
      onClick: () => {
        handleEditLBVFOpen(row, true);
      },
      disabled: !givePermission(),
    },
    {
      icon: <SvgDeleteIcon width={16} height={16} />,
      label: 'Delete',
      onClick: () => {
        handleDeleteClick(row.EmployeeRoleId);
      },
      disabled:
        !givePermission() ||
        row.RoleName === 'Super Admin' ||
        String(user?.employee?.employeeId) === String(row.EmployeeId),
    },
  ];

  const handleCancel = () => {
    setIsEditMode(false);
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel,
      String(selectedRoleId)
    );
    // resetForm();
  };

  const handleCloseEmployeeEditModal = () => {
    setEditEmployeeRoleConfirmationOpen(false);
    // setIsRoleEditMode(false)
  };
  const handleRoleCancel = () => {
    setIsRoleEditMode(false);
    setFormState({
      RoleId: 0,
      Name: '',
      Description: '',
      Department: '',
      CostCentreCodes: '',
      PermissionIds: [],
      EmployeeIds: [],
    });
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel,
      String(selectedRoleId)
    );
 setSelectedApprover([]);
    // resetForm();
  };

  const handleResetRole = async () => {
    setIsEditMode(false);
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel
    );
    resetForm();
  };

  const handleConfirmCancel = () => {
    handleConfirmation(false);
    setIsEditMode(true);
    fetchItems(
      condition.paginationModel.page,
      condition.paginationModel.pageSize,
      debouncedKeyword,
      condition.sortModel,
      String(selectedRoleId)
    );
    // resetForm();
  };

  const handleCreateRole = () => {
    setCreateMode(true);
    setIsTextFieldVisible(true);
  };
  const handleExitCreateMode = () => {
    setCreateMode(false);
    setIsTextFieldVisible(false);
    setFormState({
      RoleId: 0,
      Name: '',
      Description: '',
      Department: '',
      CostCentreCodes: '',
      PermissionIds: [],
      EmployeeIds: [],
    });
  };

  return (
    <Box>
      <Grid container spacing={0}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'end',
            }}
          >
            {/* {isEditMode && (
              <Button
                color="error"
                variant="outlined"
                onClick={handleCancel}
                disabled={!givePermission()}
                sx={{
                  mr: 1,
                }}
              >
                Cancel
              </Button>
            )} */}

            {!isRoleEditMode && (
              <Button
                color={createMode ? 'error' : 'primary'}
                variant={createMode ? 'outlined' : 'contained'}
                onClick={createMode ? handleExitCreateMode : handleCreateRole}
                sx={{
                  mr: 1,
                }}
                disabled={!givePermission()}
              >
                {createMode ? 'Cancel' : 'Create Role'}
              </Button>
            )}

            {createMode && (
              <Button
                color="primary"
                variant="contained"
                onClick={handleCreateRoleSubmit}
                disabled={!givePermission()}
              >
                Create Role{' '}
              </Button>
            )}
            {/* <Button
              color="primary"
              variant="contained"
              onClick={handleSubmit}
              sx={{
                mb: 1,
              }}
              disabled={!givePermission()}
            >
              {isEditMode
                ? 'Update Role'
                : isTextFieldVisible
                ? 'Create Role'
                : 'Save'}
            </Button> */}
          </Box>

          {createMode && (
            <Box>
              <Typography
                sx={{
                  fontWeight: 700,
                  color: '#0083C2',
                  marginRight: 'auto',
                  mb: 1,
                }}
              >
                Add Roles and Permissions
              </Typography>
              <Box
                sx={{
                  padding: 2,
                  borderRadius: '10px',
                  border: '1px solid rgb(221, 221, 221)',
                  backgroundColor: 'rgb(255, 255, 255)',
                  minHeight: 'auto',
                }}
              >
                <Box>
                  <form onSubmit={addForm}>
                    <Box>
                      <Grid container spacing={2}>
                        <Grid
                          item
                          sm={12}
                          md={12}
                          xs={12}
                          lg={6}
                          display={'flex'}
                          gap={1}
                          alignItems={'center'}
                        >
                          {isTextFieldVisible && ( // Conditional rendering based on state
                            <TextField
                              fullWidth
                              label="Enter Role Name"
                              variant="outlined"
                              value={formState.Name} // Bind to formState.Name
                              onChange={e => {
                                setFormState({
                                  ...formState,
                                  Name: e.target.value, // Update name as user types
                                });
                              }}
                              disabled={!givePermission()}
                            />
                          )}
                        </Grid>

                        {/* <Grid item sm={12} md={12} xs={12} lg={4}>
                          <Autocomplete
                            multiple
                            options={availableDepartmentOptions}
                            value={selectedDepartments}
                            onChange={departmentHandleChange}
                            getOptionLabel={option => option.label}
                            isOptionEqualToValue={(option, value) =>
                              option.value === value.value
                            }
                            disabled={!givePermission()}
                            renderInput={params => (
                              <MuiTextField
                                {...params}
                                label="Select Department"
                                required
                              />
                            )}
                          />
                        </Grid> */}

                        <Grid item sm={12} md={12} xs={12} lg={6}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              marginRight: '10px',
                            }}
                          >
                            <TextField
                              label="Description"
                              value={formState.Description}
                              onChange={e => {
                                setFormState({
                                  ...formState,
                                  Description: e.target.value, // Update name as user types
                                });
                              }}
                            />
                          </Box>
                        </Grid>
                      </Grid>
                    </Box>
                  </form>
                </Box>
              </Box>
            </Box>
          )}
        </Grid>
        <Grid item sm={12} md={12} xs={12} lg={12}>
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
            <Box display={'flex'} alignItems={'center'} justifyContent={'end'}>
              <Typography
                sx={{
                  marginBottom: '5px',
                  fontWeight: 700,
                  color: '#0083C2',
                  marginRight: 'auto',
                }}
              >
                Roles List
              </Typography>
              <IconButton
                label="Download"
                icon={<DownloadIcon />}
                onClick={() => roleExportData('excel', 'Roles List')}
              />
            </Box>
            <Table
              {...dataTableProps}
              getActions={getRoleActions}
              // rows={roleItems}
              // rowCount={roleTotalCount}
              // condition={roleCondition}
              onRowClick={(row: Item) => handleEditRoleOpen(row)}
              // onConditionChange={handleRoleConditionChange}
              minHeight={TABLE_MIN_HEIGHT}
              rowMinHeight={ROW_HEIGHT}
            // hideFooter={true}
            />
          </Box>
        </Grid>
      </Grid>

      {isRoleEditMode && (
        <div
          id="role-permissions"
          style={{ height: 'auto', marginBottom: '10%' }}
        >
          <Box mt={1}>
            <Box>
              <Box>
                <Box
                  display={'flex'}
                  justifyContent={'end'}
                  alignItems={'center'}
                  my={1}
                >
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: '#0083C2',
                      marginRight: 'auto',
                    }}
                  >
                    Edit Role and Permissions
                  </Typography>
                  {isRoleEditMode && (
                    <Box display={'flex'} alignItems={'center'}>
                      <Button
                        color="error"
                        variant="outlined"
                        onClick={handleRoleCancel}
                        disabled={!givePermission()}
                        sx={{
                          mr: 1,
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        color="success"
                        variant="contained"
                        onClick={handleUpdateSubmit}
                        disabled={!givePermission()}
                        sx={{
                          mr: 1,
                        }}
                      >
                        Save
                      </Button>
                    </Box>
                  )}
                </Box>
                <Box
                  sx={{
                    padding: 2,
                    borderRadius: '10px',
                    border: '1px solid rgb(221, 221, 221)',
                    backgroundColor: 'rgb(255, 255, 255)',
                    minHeight: 'auto',
                  }}
                >
                  <Box>
                    <form onSubmit={addForm}>
                      <Box>
                        <Grid container spacing={2}>
                          <Grid
                            item
                            sm={12}
                            md={12}
                            xs={12}
                            lg={4}
                            display={'flex'}
                            gap={1}
                            alignItems={'center'}
                          >
                            {isTextFieldVisible && ( // Conditional rendering based on state
                              <TextField
                                fullWidth
                                label="Enter Role Name"
                                variant="outlined"
                                value={formState.Name} // Bind to formState.Name
                                onChange={e => {
                                  setFormState({
                                    ...formState,
                                    Name: e.target.value, // Update name as user types
                                  });
                                }}
                                InputProps={{ readOnly: true }}
                                disabled={!givePermission()}
                              />
                            )}
                          </Grid>

                          <Grid item sm={12} md={12} xs={12} lg={4}>
                            <TextField
                              fullWidth
                              label="Description"
                              variant="outlined"
                              value={formState.Description} // Bind to formState.Name
                              onChange={e => {
                                setFormState({
                                  ...formState,
                                  Description: e.target.value, // Update name as user types
                                });
                              }}
                              InputProps={{ readOnly: true }}
                              disabled={!givePermission()}
                            />
                          </Grid>

                          <Grid item sm={12} md={12} xs={12} lg={4}>
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                marginRight: '10px',
                              }}
                            >
                              <TextField
                                fullWidth
                                label="Select Employee"
                                variant="outlined"
                                value={selectedApprover
                                  .map(emp => `${emp.id}-${emp.name}`)
                                  .join(', ')} // Display selected approvers
                                onChange={e => {
                                  // Keeping this for manual entry if needed, though it won't affect the pre-selected employees
                                  setSelectedApprover(
                                    e.target.value
                                      ? [{ id: e.target.value, name: '' }]
                                      : []
                                  );
                                }}
                                disabled={!givePermission()}
                                placeholder="Enter Employee ID or name"
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      <TestIcon
                                        edge="end"
                                        onClick={handleOpenApproverModal}
                                        disabled={!givePermission()}
                                        aria-label="add approver"
                                        sx={{
                                          color: '#0083C2',
                                          '&:hover': {
                                            backgroundColor:
                                              'rgba(0, 131, 194, 0.1)',
                                          },
                                        }}
                                      >
                                        <PersonAddIcon />
                                      </TestIcon>
                                    </InputAdornment>
                                  ),
                                  readOnly: isEditMode,
                                }}
                              />
                            </Box>
                          </Grid>
                          <Grid item sm={12} md={12} xs={12} lg={12}>
                            <Autocomplete
                              multiple
                              options={availableRoleDepartmentOptions}
                              value={selectedRoleDepartments}
                              onChange={roleDepartmentHandleChange}
                              getOptionLabel={option => option.label}
                              isOptionEqualToValue={(option, value) =>
                                option.value === value.value
                              }
                              disabled={!givePermission()}
                              renderInput={params => (
                                <MuiTextField
                                  {...params}
                                  label="Select Department"
                                  required
                                />
                              )}
                            />
                          </Grid>
                        </Grid>
                      </Box>
                    </form>
                  </Box>
                </Box>
              </Box>
            </Box>
            <Box>
              <Grid container spacing={1} alignItems={'center'} mt={1}>
                <Grid item xs={12} sm={12}>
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
                    <Box
                      display={'flex'}
                      alignItems={'center'}
                      justifyContent={'end'}
                    >
                      <Typography
                        sx={{
                          marginBottom: '2px',
                          fontWeight: 700,
                          color: '#0083C2',
                          marginRight: 'auto',
                        }}
                      >
                        Employee Roles List
                      </Typography>
                      <IconButton
                        label="Download"
                        icon={<DownloadIcon />}
                        onClick={() =>
                          exportData('excel', 'Employee Roles List')
                        }
                      />
                    </Box>
                    <Table
                      {...tableProps}
                      getActions={getActions}
                      // rows={items}
                      // rowCount={totalCount}
                      // condition={condition}
                      // onConditionChange={handleConditionChange}
                      minHeight={450}
                      rowMinHeight={ROW_HEIGHT}
                    />
                  </Box>
                </Grid>
                <Grid item xs={12} sm={5}>
                  <Box sx={{ mb: 1 }}>
                    <Box sx={{ width: '100%' }}>
                      <Typography
                        sx={{
                          marginBottom: '2px',
                          fontWeight: 700,
                          color: '#0083C2',
                        }}
                      >
                        Permissions Management
                      </Typography>
                      <Box
                        sx={{
                          width: '100%',
                          border: '1px solid rgb(221, 221, 221)',
                        }}
                      >
                        <TableContainer
                          style={{
                            height: 'auto',
                            overflowY: 'auto',
                            position: 'relative',
                            padding: 0,
                          }}
                        >
                          <MUITable
                            sx={{
                              borderCollapse: 'separate',
                              borderSpacing: 0,
                            }}
                          >
                            <TableBody>
                              {permissionsList.map(row => (
                                <TableRow
                                  key={row.moduleId}
                                  sx={{ borderBottom: '1px solid #DDDDDD' }}
                                >
                                  <TableCell
                                    sx={{
                                      padding: '0px !important',
                                      borderBottom: '1px solid #DDDDDD',
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        marginLeft: '20px',
                                      }}
                                    >
                                      <Typography>{row.moduleName}</Typography>
                                    </Box>
                                  </TableCell>
                                  <TableCell
                                    sx={{
                                      padding: '0px !important',
                                      borderBottom: '1px solid #DDDDDD',
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: 1,
                                      }}
                                    >
                                      {row.pages.map((page: any) => (
                                        <Box
                                          key={page.id}
                                          sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                          }}
                                        >
                                          <Checkbox
                                            checked={selectedPermissions.includes(
                                              page.id
                                            )}
                                            onChange={() =>
                                              handleInlinePermissionToggle(
                                                page.id
                                              )
                                            }
                                            disabled={!givePermission()}
                                            color="primary"
                                            size="small"
                                          />
                                        </Box>
                                      ))}
                                    </Box>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </MUITable>
                        </TableContainer>
                      </Box>
                    </Box>
                  </Box>

                  <AddApproverModal
                    open={isAddApproverModalOpen}
                    handleClose={handleCloseApproverModal}
                    LBVFProgramId={null}
                    ProgramId={null}
                    onApproverSelect={handleApproverSelect}
                    initialSelectedEmployees={selectedApprover} // Pass the selected employees
                  />
                  <DeleteConfirmationModal
                    open={deleteConfirmationOpen}
                    onConfirm={handleDeleteConfirm}
                    onClose={() => setDeleteConfirmationOpen(false)}
                  />
                </Grid>
              </Grid>
            </Box>
          </Box>
        </div>
      )}

      <ConfirmationDialog
        open={confirmationDialogOpen}
        onConfirm={() => handleConfirmation(true)}
        onCancel={handleConfirmCancel}
        message="Do you want to update this employee from isHR?"
      />

      <ConfirmationDialog
        open={isApproverConfirmationOpen}
        onConfirm={() => handleIsApproverConfirmation(true)}
        onCancel={() => setIsApproverConfirmationOpen(false)}
        message="Do you want to update this employee from Department Admin?"
      />
      {/* Delete ROle DIalog */}
      <Dialog
        open={deleteRoleConfirmationOpen}
        onClose={() => setDeleteRoleConfirmationOpen(false)}
      >
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent>
          Are you sure you want to delete this role?
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteRoleConfirmationOpen(false)}
            color="error"
            variant="outlined"
          >
            No
          </Button>
          <Button
            onClick={handleRoleDeleteConfirm}
            color="success"
            variant="contained"
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Simple Role Edit Dialog */}
      <Dialog
        open={isRoleSimpleEditOpen}
        onClose={closeRoleSimpleEdit}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit Role</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Role Name"
                  value={editRoleForm.Name}
                  onChange={e =>
                    setEditRoleForm(prev => ({ ...prev, Name: e.target.value }))
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Role Description"
                  value={editRoleForm.Description}
                  onChange={e =>
                    setEditRoleForm(prev => ({
                      ...prev,
                      Description: e.target.value,
                    }))
                  }
                  multiline
                  rows={3}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={closeRoleSimpleEdit}
            color="error"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button onClick={updateRole} color="success" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Employee Role Dialog */}
      <Dialog
        open={editEmployeeRoleConfirmationOpen}
        onClose={handleCloseEmployeeEditModal}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit Employee Role</DialogTitle>
        <DialogContent>
          <Box>


            <Grid item sm={12} md={12} xs={12} lg={4}>
              <Autocomplete
                multiple
                options={availableDepartmentOptions}
                value={selectedDepartments}
                onChange={departmentHandleChange}
                getOptionLabel={option => option.label}
                isOptionEqualToValue={(option, value) =>
                  option.value === value.value
                }
                disabled={!givePermission()}
                renderInput={params => (
                  <MuiTextField
                    {...params}
                    label="Select Department"
                    required
                  />
                )}
              />
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCloseEmployeeEditModal}
            color="error"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} color="success" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
