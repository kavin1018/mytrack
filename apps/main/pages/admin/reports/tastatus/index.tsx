import React, { useState } from 'react';
import Table from '@mmhe/client/components/Table';
import {
  Box,
  Button,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  TextField,
  Typography
} from '@mui/material';
import { DatePicker, Searchbar } from '@mmhe/client';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import DownloadIcon from '@mui/icons-material/Download';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilePdf } from '@fortawesome/free-solid-svg-icons';

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;
type Item = {
  id: any;
  status: string;
  date: string;
  day: string;
  timein: string;
  timeout: string;
  totalhours: string;
  totalworkinghours: string;
  extraworkinghours: string;
  group: string;
  daystatus: string;
  estimateothours: string;
};

export default function Relationship() {
  const [keyword, setKeyword] = useState('');
  const [displayMode, setDisplayMode] = useState('byEmployee');
  const [items, setItems] = useState<Item[]>([
    {
      id: 1,
      status: 'Present',
      date: '01/09/2022',
      day: 'Thursday',
      timein: '7:36',
      timeout: '17:36',
      totalhours: '10:00',
      totalworkinghours: '8:50',
      extraworkinghours: '0.00',
      group: 'GROUP H',
      daystatus: 'Working Day',
      estimateothours: '0.00'
    },
    {
      id: 2,
      status: 'Public Holiday',
      date: '02/09/2022',
      day: 'Friday',
      timein: '00.00',
      timeout: '00.00',
      totalhours: '0.00',
      totalworkinghours: '0.00',
      extraworkinghours: '0.00',
      group: 'PH',
      daystatus: 'Public Holiday',
      estimateothours: '0.00'
    },
  ]);

  const ROW_HEIGHT = 30;
  const TABLE_MIN_HEIGHT = 330;

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Date',
        id: 'date',
        width: 100,
        getSearchValue: row => row.date,
        getFilterValue: row => row.date,
        getSortValue: row => row.date,
      },
      {
        headerName: 'Day',
        id: 'day',
        width: 100,
        getSearchValue: row => row.day,
        getFilterValue: row => row.day,
        getSortValue: row => row.day,
      },
      {
        headerName: 'Time In',
        id: 'timein',
        width: 100,
        getSearchValue: row => row.timein,
        getFilterValue: row => row.timein,
        getSortValue: row => row.timein,
      },
      {
        headerName: 'Time Out',
        id: 'timeout',
        width: 100,
        getSearchValue: row => row.timeout,
        getFilterValue: row => row.timeout,
        getSortValue: row => row.timeout,
      },
      {
        headerName: 'Total Hours',
        id: 'totalhours',
        width: 110,
        getSearchValue: row => row.totalhours,
        getFilterValue: row => row.totalhours,
        getSortValue: row => row.totalhours,
      },
      {
        headerName: 'Total Working Hours ',
        id: 'totalworkinghours',
        width: 150,
        getSearchValue: row => row.totalworkinghours,
        getFilterValue: row => row.totalworkinghours,
        getSortValue: row => row.totalworkinghours,
      },
      {
        headerName: 'Extra Working Hours',
        id: 'extraworkinghours',
        width: 150,
        getSearchValue: row => row.extraworkinghours,
        getFilterValue: row => row.extraworkinghours,
        getSortValue: row => row.extraworkinghours,
      },
      {
        headerName: 'Estimate Ot Hours',
        id: 'estimateothours',
        width: 150,
        getSearchValue: row => row.estimateothours,
        getFilterValue: row => row.estimateothours,
        getSortValue: row => row.estimateothours,
      },
      {
        headerName: 'Group',
        id: 'group',
        width: 120,
        getSearchValue: row => row.group,
        getFilterValue: row => row.group,
        getSortValue: row => row.group,
      },
      {
        headerName: 'Status',
        id: 'status',
        width: 120,
        getSearchValue: row => row.status,
        getFilterValue: row => row.status,
        getSortValue: row => row.status,
      },
      {
        headerName: 'Day Status',
        id: 'daystatus',
        width: 120,
        getSearchValue: row => row.daystatus,
        getFilterValue: row => row.daystatus,
        getSortValue: row => row.daystatus,
      },
    ],
    tableProps: {},
  });

  const handleDisplayModeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayMode(event.target.value);
  };

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item sm={12} md={12} xs={12} lg={12}>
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
              <Grid container columns={15} spacing={1} sx={{ alignItems: 'center' }}>
                {/* First row of filters */}
                <Grid item xs={15} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Division Group</InputLabel>
                    <Select label="All">
                      <MenuItem value="All">All</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={15} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Cost Centre</InputLabel>
                    <Select label="ABT">
                      <MenuItem value="ABT">All</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={15} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Employee Status</InputLabel>
                    <Select label="Active">
                      <MenuItem value="Active">Active</MenuItem>
                      <MenuItem value="Resigned">Resigned</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={15} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Employee Type</InputLabel>
                    <Select label="All">
                      <MenuItem value="All">All</MenuItem>
                      <MenuItem value="Permanent">Permanent</MenuItem>
                      <MenuItem value="Contract">Contract</MenuItem>
                      <MenuItem value="MSO">MSO</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={15} sm={3}>
                  <TextField label="Company Name" fullWidth />
                </Grid>

                {/* Second row of filters */}
                <Grid item xs={15} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Day Status</InputLabel>
                    <Select label="Late Comer">
                      <MenuItem value="Late Comer">Late Comer</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={15} sm={3}>
                  <DatePicker label=" From Date " />
                </Grid>
                <Grid item xs={15} sm={3}>
                  <DatePicker label="To Date" />
                </Grid>
                <Grid item xs={15} sm={3}>
                  {/* Radio buttons for display mode instead of TextField */}
                  <FormControl component="fieldset">
                    <Typography variant="caption" sx={{ mb: 0.5 }}>Display page as</Typography>
                    <RadioGroup
                      row
                      name="display-mode"
                      value={displayMode}
                      onChange={handleDisplayModeChange}
                    >
                      <FormControlLabel value="byEmployee" control={<Radio size="small" />} label="By Employee" />
                      <FormControlLabel value="continuously" control={<Radio size="small" />} label="Continuously" />
                    </RadioGroup>
                  </FormControl>
                </Grid>

                <Grid item xs={15} sm={3}>
                  {/* Container for buttons - aligned to the right */}
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <Button color="primary" variant="contained">
                      Generate
                    </Button>
                    <Button color="primary" variant="contained">
                      Clear
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Grid>
      </Grid>

      <Grid container spacing={1} >
        <Grid item xs={12}>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            mt: 1,
            mb: 1,
          }}>
            <Typography sx={{ fontWeight: 700, color: '#0083C2' }}>
              T&A Status Report
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <IconButton
                aria-label='Download PDF'>
                <FontAwesomeIcon icon={faFilePdf}
                  style={{ fontSize: '1.4rem', marginRight: '10px' }}
                />
              </IconButton>
              <IconButton aria-label="Download CSV">
                <DownloadIcon />
              </IconButton>
            </Box>
          </Box>
          <Table
            {...tableProps}
            minHeight={TABLE_MIN_HEIGHT}
            rowMinHeight={ROW_HEIGHT}
          />
        </Grid>
      </Grid>
    </Box>
  );
}