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
  Checkbox,
  TextField,
  Typography
} from '@mui/material';
import { DatePicker, Searchbar } from '@mmhe/client';
import { constants } from '@mmhe/core';
import { useClientTable } from '@components/CustomTable/utils';
import DownloadIcon from '@mui/icons-material/Download';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilePdf } from '@fortawesome/free-solid-svg-icons';
import { GetServerSideProps } from 'next';
import UserContext from '@contexts/user/context';
import ssrModule from '@modules/ssr';

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });

type SubmissionStatusType = keyof typeof constants.SubmissionStatus;
type Item = {
  id: any;
  title: string;
  download: string;
  status: string;
  error_msg: string;
  createdAt: string;

};

export default function Relationship() {
  const [keyword, setKeyword] = useState('');
  const [displayMode, setDisplayMode] = useState('byEmployee');
  const [items, setItems] = useState<Item[]>([
    {
      id: 1,
      title: '20250211_SAP_TO_DATE_RAW_DATA_Xlsx',
      download: '20250211_SAP_TO_DATE_RAW_DATA.xlsx',
      status: 'Completed',
      error_msg: '-',
      createdAt: '10/02/2025 17:32:32',

    },
    {
      id: 2,
      title: '20250208_SAP_TO_DATE_RAW_DATA_Xlsx',
      download: '20250208_SAP_TO_DATE_RAW_DATA.xlsx',
      status: 'Completed',
      error_msg: '-',
      createdAt: '12/02/2025 17:32:32',

    },
    {
      id: 3,
      title: '20250207_SAP_TO_DATE_RAW_DATA_Xlsx',
      download: '20250207_SAP_TO_DATE_RAW_DATA.xlsx',
      status: 'Completed',
      error_msg: '-',
      createdAt: '15/02/2025 17:32:32',

    },
  ]);

  const ROW_HEIGHT = 30;
  const TABLE_MIN_HEIGHT = 330;

  const { tableProps, downloadCsv, exportData } = useClientTable({
    keyword,
    rows: items,
    columns: [
      {
        headerName: 'Title',
        id: 'title',
        width: 350,
        getSortValue: row => row.title,
      },
      {
        headerName: 'Download',
        id: 'download',
        width: 350,
        getSortValue: row => row.download,
      },
      {
        headerName: 'Status',
        id: 'status',
        width: 150,
        getSortValue: row => row.status,
      },
      {
        headerName: 'Error message',
        id: 'error_msg',
        width: 150,

        getSortValue: row => row.error_msg,
      },

      {
        headerName: 'Created At',
        id: 'createdAt',
        width: 180,
        getSearchValue: row => row.createdAt,
        getFilterValue: row => row.createdAt,
        getSortValue: row => row.createdAt,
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



                <Grid item xs={15} sm={8}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Payroll Period</InputLabel>
                    <Select label="All">
                      <MenuItem value="All">MARCH TEST[15/03/2025 - 20/03/2025]</MenuItem>
                      <MenuItem value="Permanent">APRIL TEST[01/04/2025 - 28/04/2025]</MenuItem>
                      <MenuItem value="Contract">MAY TEST[01/05/2025 - 28/05/2025]</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>




                <Grid item xs={15} sm={4} sx={{ textAlign: 'end' }}>
                  {/* Container for buttons - aligned to the right */}
                  <Button color="primary" variant="contained">
                    Create
                  </Button>

                </Grid>

              </Grid>
              <Grid container columns={15} spacing={1} sx={{ alignItems: 'center' }}>
                <Grid item xs={12} sm={3}>
                  <FormControlLabel
                    control={<Checkbox checked />}
                    label="View Final Data (already paid)"
                  />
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
              SAP Template
            </Typography>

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