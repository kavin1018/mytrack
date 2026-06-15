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
    Chip,
    Paper,
    Divider,
    Tooltip,
} from '@mui/material';
import axios from "axios";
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
import { getAllItems as getExcludedStaff } from '@api/admin/excludeStaff';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';
import { GetServerSideProps } from 'next';
import ssrModule from '@modules/ssr';

export const getServerSideProps: GetServerSideProps = ssrModule.getServerSideProps(
    async (context, user) => {
        return {
            props: {
                user,
            },
        };
    }
);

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

interface SelectedEmployee {
    EmployeeId: string;
    Name: string;
    Department: string;
    CostCentreCode: string;
}

interface AddEmployeeModalProps {
    open: boolean;
    handleClose: () => void;
    filterParams: any;
    onApproverSelect: (
        selectedEmployees: SelectedEmployee[]
    ) => void;
    existingEmployeeIds?: string[];
}


const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
    open,
    handleClose,
    filterParams,
    onApproverSelect,
    existingEmployeeIds = []
}) => {
    const { user } = useContext(UserContext);
    const [userData, setUserData] = useState<UserData | null>(null);
    const [keyword, setKeyword] = useState('');
    const [items, setItems] = useState<AddStaff[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [selectedEmployees, setSelectedEmployees] = useState<SelectedEmployee[]>([]);
    const [costCentreInfos, setCostCentersOptions] = useState<Option[]>([]);
    const [departmentValue, setDepartmentValue] = useState<string | null>(null);
    const [showInactiveCheckbox] = useState(false);
    const [includeInactive, setIncludeInactive] = useState(false);
    const [excludedEmployeeIds, setExcludedEmployeeIds] = useState<Set<number>>(new Set());

    const [condition, setCondition] = useMergedState<Condition>({
        filters: [],
        keyword: keyword,
        sortModel: { orderBy: 'ASC', sortBy: 'Name' },
        paginationModel: { page: 1, pageSize: 10 },
    });
 const isEmployeeDisabled = (
        employeeId: string | number,
        isExcluded: boolean = false
    ) => {
        const empId = typeof employeeId === 'string' ? parseInt(employeeId) : employeeId;
        return (
            existingEmployeeIds.includes(employeeId.toString()) ||
            isExcluded ||
            excludedEmployeeIds.has(empId)
        );
    };

    const isEmployeeExcluded = (employee: any) => {
        // Check both the IsExcluded property from API response and the excludedEmployeeIds set
        if (employee.IsExcluded === true) {
            return true;
        }
        const empId = typeof employee.EmployeeId === 'string' ? parseInt(employee.EmployeeId) : employee.EmployeeId;
        return excludedEmployeeIds.has(empId);
    };

    const handleEmployeeToggle = (employee: AddStaff) => {
        // Prevent toggling if employee is disabled
        const isExcluded = isEmployeeExcluded(employee);
        if (isEmployeeDisabled(employee.EmployeeId, isExcluded)) {
            return;
        }

        const selectedEmployee: SelectedEmployee = {
            EmployeeId: employee.EmployeeId,
            Name: employee.Name,
            Department: employee.Department,
            CostCentreCode: employee.CostCentreCode,
        };

        setSelectedEmployees(prev => {
            const exists = prev.find(emp => emp.EmployeeId === employee.EmployeeId);
            if (exists) {
                return prev.filter(emp => emp.EmployeeId !== employee.EmployeeId);
            } else {
                return [...prev, selectedEmployee];
            }
        });
    };



    const handleRemoveEmployee = (employeeId: string) => {
        setSelectedEmployees(prev => prev.filter(emp => emp.EmployeeId !== employeeId));
    };

    const handleConfirmSelection = () => {
        onApproverSelect(selectedEmployees);
        handleClose();
    };

    const isEmployeeSelected = (employeeId: string) => {
        return selectedEmployees.some(emp => emp.EmployeeId === employeeId);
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

    const fetchExcludedStaff = async () => {
        try {
            // Fetch all excluded staff - start with first page
            let allExcludedStaff: any[] = [];
            let currentPage = 1;
            const pageSize = 1000; // Fetch 1000 records per page
            let hasMore = true;

            // Fetch all pages of excluded staff
            while (hasMore) {
                const { data: excludedStaff, totalCount } = await getExcludedStaff(
                    currentPage,
                    pageSize,
                    ''
                );
                
                allExcludedStaff = [...allExcludedStaff, ...excludedStaff];
                
                // Check if there are more pages
                if (allExcludedStaff.length >= totalCount || excludedStaff.length < pageSize) {
                    hasMore = false;
                } else {
                    currentPage++;
                }
            }
            
            // Create a Set of excluded employee IDs for quick lookup
            const excludedIds = new Set<number>();
            allExcludedStaff.forEach((staff: any) => {
                if (staff.EmployeeId) {
                    excludedIds.add(Number(staff.EmployeeId));
                }
            });
            
            setExcludedEmployeeIds(excludedIds);
        } catch (error) {
            console.error('Error fetching excluded staff:', error);
            // If error occurs, continue without excluding any staff
            setExcludedEmployeeIds(new Set());
        }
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

            if (userData.RoleandPermission &&
                userData.RoleandPermission.length > 0 &&
                userData.RoleandPermission[0].Role &&
                userData.RoleandPermission[0].Role.length > 0) {

                const roleDepartment = userData.RoleandPermission[0].Role[0].Department;
                
                if (roleDepartment === "All") {
                    return;
                }

                const deptCode = roleDepartment.split(" - ")[0];
                const mainCode = deptCode.split("-")[0];

                let matchingDept = currentOptions.find(option => option.value === mainCode);

                if (!matchingDept) {
                    matchingDept = currentOptions.find(option =>
                        option.label.includes(mainCode) ||
                        roleDepartment.includes(option.value)
                    );
                }

                if (matchingDept) {
                    setDepartmentValue(matchingDept.value);
                }
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            snackbar.open({
                message: "Error fetching user data",
                variant: "error",
            });
        }
    };

    const fetchItems = useCallback(async () => {
        setLoading(true);
        try {

            const { page, pageSize } = condition.paginationModel;

            const sapdName = filterParams?.sapdName === 'All' ? undefined : filterParams?.sapdName;
            // Only pass costCentreCode if sapdName is not provided
            const oldCostCentreCode = sapdName ? undefined : (
                filterParams?.oldCostCentreCode === "All" ? undefined : filterParams?.oldCostCentreCode
            );
            const eTypes =
            Array.isArray(filterParams?.eTypes) && filterParams?.eTypes.length > 0
                ? filterParams.eTypes.join(',')
                : filterParams?.eTypes || undefined;

            const finalETypes = eTypes === 'All' ? undefined : eTypes;
                      
            const { data: fetchedItems, totalCount } = await getEmployees(
                page,
                pageSize,
                oldCostCentreCode,
                condition.keyword,
                sapdName,
                finalETypes,
                           
            );

            setItems(
                fetchedItems.map((item: any) => {
                    const employeeId = Number(item.EmployeeId);
                    const isExcluded = excludedEmployeeIds.has(employeeId);
                    
                    return {
                        ...item,
                        id: item.EmployeeId,
                        IsExcluded: isExcluded || item.IsExcluded,
                    };
                })
            );

            setTotalCount(totalCount);
        } catch (error) {
            console.error('Error fetching items:', error);
        } finally {
            setLoading(false);
        }
    }, [condition.paginationModel, condition.keyword, departmentValue, filterParams?.eTypes, filterParams?.oldCostCentreCode, filterParams?.sapdName, excludedEmployeeIds]);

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
        open
    ]);

    useEffect(() => {
        if (open) {
            fetchMasters();
            fetchExcludedStaff();
        }
    }, [open]);

    const rows = items.map((employee: any) => {
        const isExcluded = isEmployeeExcluded(employee);
        const disabled = isEmployeeDisabled(
            employee.EmployeeId,
            isExcluded
        );

        const checkbox = (
            <Checkbox
                checked={isEmployeeSelected(employee.EmployeeId)}
                onChange={() => handleEmployeeToggle(employee)}
                disabled={disabled}
                color="primary"
            />
        );

        return {
            id: employee.EmployeeId,
            EmployeeId: employee.EmployeeId,
            Name: employee.Name,
            Designation: employee.Designation,
            Department: employee.Department,
            CostCentreCode: employee.CostCentreCode,
            disabled: disabled,
            originalEmployee: employee,
            isExcluded: isExcluded,
            tooltipMessage: isExcluded ? "Staff are already Excluded" : undefined,
            select: isExcluded ? (
                <Tooltip title="Staff are already Excluded" arrow>
                    <span>{checkbox}</span>
                </Tooltip>
            ) : (
                checkbox
            ),
        };
    });

    type Row = (typeof rows)[number];

    const columns = [
        {
            id: 'select',
            headerName: 'Select',
            width: 80,
            sortable: false,
        },
        {
            id: 'EmployeeId',
            headerName: 'Employee Id',
            width: 120,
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
        setSelectedEmployees([]);
        setKeyword('');
        setCondition({ keyword: '' });
        handleClose();
    };

    return (
        <Dialog
            open={open}
            fullWidth
            maxWidth="md"
            onClose={closeModal}
        >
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
                    Add Employee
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

                {/* Selected Employees Section */}
                {selectedEmployees.length > 0 && (
                    <>
                        <Divider sx={{ width: '100%', my: 2 }} />
                        <Paper elevation={2} sx={{ width: '100%', p: 1, overflow: 'auto' }}>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                {selectedEmployees.map((employee) => (
                                    <Chip
                                        key={employee.EmployeeId}
                                        label={`${employee.EmployeeId} - ${employee.Name}`}
                                        onDelete={() => handleRemoveEmployee(employee.EmployeeId)}
                                        color="primary"
                                        variant="outlined"
                                        size="small"
                                    />
                                ))}
                            </Stack>
                        </Paper>
                    </>
                )}

                {/* Action Buttons */}
                <Box sx={{ width: '100%', display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
                    <Button
                        variant="outlined"
                        onClick={closeModal}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmSelection}
                        disabled={selectedEmployees.length === 0}
                    >
                        Confirm Selection ({selectedEmployees.length})
                    </Button>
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
        </Dialog>
    );
};

export default AddEmployeeModal;