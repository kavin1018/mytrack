import React, { useState, useEffect } from 'react';
import { useClientTable } from '@components/CustomTable/utils';
import { Table } from '@mmhe/client';
import { Box } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEdit } from '@fortawesome/free-solid-svg-icons';
import SvgDeleteIcon from '../../../assets/actionIcons/delete.svg';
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

const TABLEHEIGHT = 140;
const ROWHEIGHT = 35;

// ItinearyTable.tsx
type Item = {
  id: any;
  hotelName: string;
  hotelId?: string | number;
  ServiceProvider?: any;
  arrangement: number;
  datecheckin: Date | string;
  datecheckout: Date | string;
  remarks: string;
  transport: string;
  transportId?: string | number;
  TravelModeId?: string | number;
  activity: string;
  date: Date | string;
  time: any;
};

// Updated option type that accepts either string or number as value
type OptionType = {
  label: string;
  value: string | number;
};

type Table1Props = {
  items: Item[];
  hotelNameOptions?: OptionType[];
  travelModeOptions?: OptionType[];
};

const ItinearyTable: React.FC<Table1Props> = ({
  items,
  hotelNameOptions = [],
  travelModeOptions = []
}) => {
  console.log('ItinearyTable items:', items);

  // Helper functions to get names from IDs
  const getHotelNameFromId = (hotelId: string | number): string => {
    const hotel = hotelNameOptions.find(option => option.value === hotelId);
    return hotel ? hotel.label : String(hotelId);
  };

  const getTravelModeFromId = (transportId: string | number): string => {
    const travelMode = travelModeOptions.find(option => option.value === transportId);
    return travelMode ? travelMode.label : `Transport ID: ${transportId}`;
  };

  // Function to parse malformed date strings
  const parseMalformedDate = (dateString: string | Date): string => {
    if (!dateString) return '';

    // If it's already a Date object, format it
    if (dateString instanceof Date) {
      return dateString.toLocaleDateString();
    }

    // If it's a string with "undefined" values, extract the valid date part
    if (typeof dateString === 'string' && dateString.includes('undefined')) {
      // Extract the YYYY-MM-DD part using regex
      const dateMatch = dateString.match(/(\d{4}-\d{2}-\d{2})/);
      if (dateMatch && dateMatch[1]) {
        const date = new Date(dateMatch[1]);
        return isNaN(date.getTime()) ? '' : date.toLocaleDateString();
      }
      return '';
    }

    // For normal date strings, try to parse them
    try {
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? '' : date.toLocaleDateString();
    } catch (e) {
      return '';
    }
  };

  // Process items to ensure names are displayed instead of IDs
  // Process items to ensure names are displayed instead of IDs
  const processedItems = items.map(item => {
    let processedItem = { ...item };

    // Process hotel name if it's an ID
    if (typeof item.hotelName !== 'undefined' &&
      (typeof item.hotelName === 'number' ||
        (typeof item.hotelName === 'string' && !isNaN(Number(item.hotelName))))) {
      processedItem = {
        ...processedItem,
        hotelId: item.hotelName,
        hotelName: getHotelNameFromId(item.hotelName)
      };
    }

    // Process transport - check multiple possible sources
    let transportValue = item.transport;

    // If transport is empty but TravelModeId exists, use that
    if ((!transportValue || transportValue === '') && item.TravelModeId) {
      transportValue = getTravelModeFromId(item.TravelModeId);
    }
    // If transport appears to be an ID (numeric string or number), look it up
    else if (transportValue &&
      (typeof transportValue === 'number' ||
        (typeof transportValue === 'string' && !isNaN(Number(transportValue))))) {
      transportValue = getTravelModeFromId(transportValue);
    }

    // Parse dates to handle malformed formats
    processedItem = {
      ...processedItem,
      transport: transportValue || 'Not specified',
      datecheckin: parseMalformedDate(item.datecheckin),
      datecheckout: parseMalformedDate(item.datecheckout),
      date: parseMalformedDate(item.date)
    };

    return processedItem;
  });


  const { tableProps } = useClientTable({
    rows: processedItems,
    columns: [
      {
        headerName: 'Hotel Name',
        id: 'hotelName',
        width: 200,
        getSortValue: row => row.hotelName,
      },
      {
        headerName: 'Date Check In',
        id: 'datecheckin',
        width: 180,
        getSortValue: row => row.datecheckin,
      },
      {
        headerName: 'Date Check Out',
        id: 'datecheckout',
        width: 180,
        getSortValue: row => row.datecheckout,
      },
      {
        headerName: 'Transport',
        id: 'transport',
        width: 150,
        getSortValue: row => row.transport,
      },
      {
        headerName: 'Arrangement',
        id: 'arrangement',
        width: 150,
        getSortValue: row => row.arrangement,
      },
      {
        headerName: 'Activity',
        id: 'activity',
        width: 150,
        getSortValue: row => row.activity,
      },
      {
        headerName: 'Date',
        id: 'date',
        width: 150,
        getSortValue: row => row.date,
      },
      {
        headerName: 'Time',
        id: 'time',
        width: 150,
        getSortValue: row => row.time,
      },

      {
        headerName: 'Service Provider',
        id: 'serviceProvider',
        width: 180,
        getSortValue: row => row.ServiceProvider,
      },
      {
        headerName: 'Remarks',
        id: 'remarks',
        width: 150,
        getSortValue: row => row.remarks,
      },
    ],
    tableProps: {},
  });

  const smallIconStyle = { fontSize: '0.9rem' };
  const getActions = (row: any) => [
    {
      icon: <FontAwesomeIcon icon={faEdit} style={smallIconStyle} />,
      label: 'Edit',
    },
  ];

  return (
    <Box>
      <Table {...tableProps} minHeight={TABLEHEIGHT} rowMinHeight={ROWHEIGHT} />
    </Box>
  );
};

export default ItinearyTable;





