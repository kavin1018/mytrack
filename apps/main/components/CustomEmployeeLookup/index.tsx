import React, { useState, useEffect } from 'react';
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
} from '@mui/material';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import CloseIcon from '@mui/icons-material/Close';
import type { CommonWebApi } from '@mmhe/core';
import Table, {
  Condition,
  Row as TableRow,
  Column as TableColumn,
} from '@mmhe/client/components/Table';
import { useMergedState } from '@mmhe/client';
import { TextField } from '@mmhe/client/components';
import { getEmployees } from '../../api/user/change-approver';
import { icon } from '@fortawesome/fontawesome-svg-core';

type StatusType = 'loading' | 'init';
type EmployeeFilter = NonNullable<
  CommonWebApi.GetEmployees['ReqQuery']['filter']
>;
type GetEmployeeSortByType = CommonWebApi.GetEmployeeSortByType;
type Employee = CommonWebApi.GetEmployees['ResBody']['employees'][number];
export type EmployeeValue = { employeeId: string; name: string };
type Props = {
  employee: EmployeeValue | null;
  onChange: (employee: EmployeeValue) => any;
  defaultKeyword?: string;
  filter?: EmployeeFilter;
  title?: React.ReactNode;
  searchButtonSize?: number;
  renderButton?: (options: {
    isDialogOpen: boolean;
    open: () => any;
    renderIcon: () => React.ReactNode;
  }) => React.ReactNode;
  disabled?: boolean;
  disabledEmployeeId?: string | string[];
  /** Default is false */
  showInactiveCheckbox?: boolean;
  /** Default is `true` */
  clearKeywordOnOpen?: boolean;
};

const BUTTON_SIZE = 30;

export default function EmployeeLookup(props: Props) {
  const {
    employee,
    onChange,
    title = 'Search Employee',
    defaultKeyword,
    renderButton,
    searchButtonSize = BUTTON_SIZE,
    disabledEmployeeId = [],
    disabled = false,
    clearKeywordOnOpen = true,
    showInactiveCheckbox = false,
  } = props;

  const disabledEmployeeIds = Array.isArray(disabledEmployeeId)
    ? disabledEmployeeId
    : [disabledEmployeeId];

  const [status, setStatus] = useState<StatusType>('init');
  const [isOpen, setIsOpen] = useState(false);
  const [keyword, setKeyword] = useState(
    clearKeywordOnOpen ? '' : defaultKeyword || employee?.name || ''
  );
  const [count, setCount] = useState(0);
  const [employees, setEmployees] = useState<any>([]);
  const [errorMessage, setErrorMessage] = useState('');

  const [condition, setCondition] = useMergedState<Condition>({
    filters: [],
    keyword: keyword,
    sortModel: { orderBy: 'ASC', sortBy: 'name' },
    paginationModel: { page: 1, pageSize: 10 },
  });
  const [includeInactive, setIncludeInactive] = useState(false);

  const handleSelect = (employee: Employee | any) => {
    if (disabledEmployeeIds.includes(employee.EmployeeId)) {
      window.alert(`Employee cannot be selected`);
      return null;
    }
    onChange({ employeeId: employee.EmployeeId, name: employee.Name });
    setIsOpen(false);
    if (clearKeywordOnOpen) {
      setCondition({ keyword: '' });
    }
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

  // useEffect(() => {
  //   let didCancel = false;

  //   async function main() {
  //     setStatus('loading');
  //     setErrorMessage('');
  //     const limit = condition.paginationModel.pageSize;
  //     const page = condition.paginationModel.page;
  //     const offset = (page - 1) * limit;

  //     const { data: fetchedItems, totalCount } = await getEmployees(
  //       page,
  //       limit,
  //       undefined,
  //       condition.keyword,
  //       // sort_by: condition.sortModel.sortBy as GetEmployeeSortByType,
  //       // order_by: condition.sortModel.orderBy,
  //       // filter: props.filter,
  //       // include_inactive: includeInactive ? 'true' : undefined,
  //     );

  //     if (didCancel) return;

  //     if (fetchedItems) {
  //       const formattedItems = fetchedItems.map((item: any) => ({
  //           ...item,
  //         }));
  //       setEmployees(formattedItems);
  //       setCount(totalCount);
  //     } else {
  //       setErrorMessage('Unexcpected error occurred');
  //     }

  //     setStatus('init');
  //   }

  //   main();
  //   return () => {
  //     didCancel = true;
  //   };
  // }, [
  //   condition.keyword,
  //   condition.sortModel.sortBy,
  //   condition.sortModel.orderBy,
  //   condition.paginationModel.page,
  //   condition.paginationModel.pageSize,
  //   includeInactive,
  // ]);

  useEffect(() => {
    if (!isOpen) return; // ✅ Only run API call when modal is open

    let didCancel = false;

    async function main() {
      setStatus('loading');
      setErrorMessage('');

      const limit = condition.paginationModel.pageSize;
      const page = condition.paginationModel.page;
      const offset = (page - 1) * limit;

      const { data: fetchedItems, totalCount } = await getEmployees(
        page,
        limit,
        undefined,
        condition.keyword
      );

      if (didCancel) return;

      if (fetchedItems) {
        const formattedItems = fetchedItems.map((item: any) => ({
          ...item,
        }));
        setEmployees(formattedItems);
        setCount(totalCount);
      } else {
        setErrorMessage('Unexpected error occurred');
      }

      setStatus('init');
    }

    main();

    return () => {
      didCancel = true;
    };
  }, [
    isOpen,
    condition.keyword,
    condition.paginationModel.page,
    condition.paginationModel.pageSize,
  ]);

  const rows = employees.map((employee: any) => ({
    id: employee.EmployeeId,
    disabled: disabledEmployeeIds.includes(employee.EmployeeId),
    ...employee,
  })) satisfies TableRow[];

  type Row = (typeof rows)[number];

  const columns: TableColumn<Row>[] = [
    {
      id: 'EmployeeId',
      headerName: 'Employee ID',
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
      // sortable: true,
      width: 200,
    },
    {
      id: 'CostCentreCode',
      headerName: 'Cost Centre',
      sortable: true,
      width: 120,
    },
    {
      id: 'Email',
      headerName: 'Email',
      sortable: false,
      width: 220,
    },
  ];

  const renderIcon = () => <FontAwesomeIcon icon={faMagnifyingGlass} />;

  return (
    <>
      {renderButton ? (
        renderButton({
          isDialogOpen: isOpen,
          open: disabled ? () => {} : () => setIsOpen(true),
          renderIcon,
        })
      ) : (
        <>
          <Button
            variant="contained"
            color="primary"
            sx={{
              width: `${searchButtonSize}px`,
              minWidth: `${searchButtonSize}px`,
              height: `${searchButtonSize}px`,
              borderRadius: `50%`,
              p: 0,
            }}
            onClick={() => setIsOpen(true)}
            disabled={disabled}
          >
            {renderIcon()}
          </Button>
        </>
      )}

      <Dialog
        open={isOpen}
        fullWidth
        maxWidth="md"
        onClose={() => setIsOpen(false)}
      >
        <IconButton
          aria-label="delete"
          color="error"
          onClick={() => setIsOpen(false)}
          sx={{ position: 'absolute', right: '17px', top: '17px' }}
        >
          <CloseIcon />
        </IconButton>

        <Stack direction="column" alignItems="center" sx={{ m: 2 }}>
          <DialogTitle sx={{ fontWeight: 'bold', py: 1 }}>{title}</DialogTitle>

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
            {errorMessage && (
              <Typography color="error.main">{`Error: ${errorMessage}`}</Typography>
            )}

            <Table
              rows={rows}
              columns={columns}
              condition={condition}
              onConditionChange={setCondition}
              rowCount={count}
              loading={status === 'loading'}
              onRowClick={handleSelect}
              noTopBar
              getSelectedRow={(row: any) =>
                row.EmployeeId === employee?.employeeId
              }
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
      </Dialog>
    </>
  );
}
