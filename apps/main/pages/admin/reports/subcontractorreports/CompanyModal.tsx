import React, { useEffect, useState } from 'react';
import {
  Box,
  Stack,
  Dialog,
  Button,
  IconButton,
  Typography,
  DialogTitle,
  Checkbox,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import StaffTable from '@mmhe/client/components/Table';
import { useMergedState } from '@mmhe/client';
import { TextField } from '@mmhe/client/components';
import { getCompanyNames, CompanyItem } from '@api/admin/subContractorCompany';
import snackbar from '@modules/snackbar';
import { SortModel, Condition } from '@mmhe/client/components/Table/types';

interface CompanyModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm?: (companies: CompanyItem[]) => void;
  defaultCompanyCode?: string;
  existingCompanyCodes?: string[]; // to disable already selected
}

const CompanyModal: React.FC<CompanyModalProps> = ({
  open,
  onClose,
  onConfirm,
  defaultCompanyCode = '',
  existingCompanyCodes = [],
}) => {
  const [companyCode, setCompanyCode] = useState<string>(defaultCompanyCode);
  const [items, setItems] = useState<CompanyItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedCompanies, setSelectedCompanies] = useState<CompanyItem[]>([]);

  const [condition, setCondition] = useMergedState<Condition>({
    filters: [],
    keyword: companyCode,
    sortModel: { orderBy: 'ASC', sortBy: 'COM_CODE' } as SortModel,
    paginationModel: { page: 1, pageSize: 10 },
  });

  useEffect(() => {
    if (open) {
      setCompanyCode(defaultCompanyCode || '');
      setSelectedCompanies([]);
      setCondition({ keyword: defaultCompanyCode || '' });
    }
  }, [open, defaultCompanyCode, setCondition]);

  const isDisabled = (empCode: string) => existingCompanyCodes.includes(empCode);

  const handleToggle = (row: CompanyItem) => {
    // Use Emp_code as unique identifier to avoid duplicate selection issues
    // Fallback to COM_CODE if Emp_code is not available
    const uniqueId = row.Emp_code || row.COM_CODE;
    if (isDisabled(uniqueId)) return;
    setSelectedCompanies(prev => {
      const exists = prev.find(c => (c.Emp_code || c.COM_CODE) === uniqueId);
      if (exists) return prev.filter(c => (c.Emp_code || c.COM_CODE) !== uniqueId);
      return [...prev, row];
    });
  };

  const isSelected = (empCode: string) =>
    selectedCompanies.some(c => (c.Emp_code || c.COM_CODE) === empCode);

  const handleConfirm = () => {
    onConfirm?.(selectedCompanies);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCondition({
      keyword: companyCode,
      paginationModel: { page: 1, pageSize: condition.paginationModel.pageSize },
    });
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const { page, pageSize } = condition.paginationModel;
      const { data, totalCount } = await getCompanyNames(
        condition.keyword || '',
        page,
        pageSize
      );
      setItems(data);
      setTotalCount(totalCount);
    } catch (e: any) {
      snackbar.open(e?.message || 'Failed to load companies', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, condition.keyword, condition.paginationModel.page, condition.paginationModel.pageSize]);

  const rows = items.map((item, idx) => {
    // Use Emp_code as unique identifier, fallback to COM_CODE + index if not available
    const uniqueId = item.Emp_code || `${item.COM_CODE}_${idx}`;
    return {
      id: uniqueId,
      Index: (condition.paginationModel.page - 1) * condition.paginationModel.pageSize + (idx + 1),
      Select: (
        <Checkbox
          checked={isSelected(uniqueId)}
          onChange={() => handleToggle(item)}
          disabled={isDisabled(uniqueId)}
          color="primary"
        />
      ),
      Emp_code: item.Emp_code || '',
      COM_CODE: item.COM_CODE,
      CompanyName: item.CompanyName,
      original: item,
    };
  });

  const columns = [
    // { id: 'Index', headerName: '#', width: 60, sortable: false },
    { id: 'Select', headerName: 'Select', width: 80, sortable: false },
    { id: 'Emp_code', headerName: 'Emp Code', width: 140, sortable: false },
    { id: 'COM_CODE', headerName: 'Company Code', width: 160, sortable: true },
    { id: 'CompanyName', headerName: 'Company Name', width: 320, sortable: true },
  ];

  return (
    <Dialog open={open} fullWidth maxWidth="md" onClose={onClose}>
      <IconButton
        aria-label="close"
        color="error"
        onClick={onClose}
        sx={{ position: 'absolute', right: '17px', top: '17px' }}
      >
        <CloseIcon />
      </IconButton>

      <Stack direction="column" alignItems="center" sx={{ m: 2 }}>
        <DialogTitle sx={{ fontWeight: 'bold', py: 1 }}>Company Name</DialogTitle>

        <Box sx={{ width: '100%', mb: 1 }} component="form" onSubmit={handleSubmit}>
          <TextField
            autoFocus
            placeholder="Search & press enter"
            value={companyCode}
            onChange={e => setCompanyCode(e.target.value)}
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

        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
          <Button variant="outlined" onClick={onClose}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirm} disabled={selectedCompanies.length === 0}>
            Confirm Selection ({selectedCompanies.length})
          </Button>
        </Box>
      </Stack>
    </Dialog>
  );
};

export default CompanyModal;


