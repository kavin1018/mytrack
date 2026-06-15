import React, { useState } from 'react';
import { useClientTable } from '@components/CustomTable/utils';
import { Table } from '@mmhe/client';
import { Box } from '@mui/material';
// import EditApproverModal from './EditApproverModal';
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

type Item = {
  id: any,
  empName: string,
  department: string,
};

type TableProps = {
  items: Item[];
  //   handleRemoveColeque: (id: number) => void;
  //   onUpdateColeques?: (updatedColeques: Item[]) => void;
};

const ColequeTable: React.FC<TableProps> = ({
  items,
  //   handleRemoveColeque, 
  //   onUpdateColeques 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentEditItem, setCurrentEditItem] = useState<Item | null>(null);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setCurrentEditItem(null);
  };

  //   const handleApproverSelect = (selectedEmployees: { id: string; name: string }[]) => {
  //     if (selectedEmployees.length > 0) {
  //       const updatedColeques = selectedEmployees.map(emp => ({
  //         id: emp.id,
  //         empName: emp.name,
  //         department: currentEditItem?.department || ''
  //       }));

  //       console.log('Preparing to update:', {
  //         currentEditItem,
  //         selectedEmployees,
  //         updatedColeques
  //       });
  //     //   onUpdateColeques(updatedColeques);
  //     }
  //   };

  // Configure table with client's table component approach
  const { tableProps } = useClientTable({
    rows: items,
    columns: [
      {
        headerName: 'Employee ID - Staff Name',
        id: 'empName',
        width: 450,
        getSortValue: row => row.empName,
      },
      {
        headerName: 'Department',
        id: 'department',
        width: 550,
        getSortValue: row => row.department,
      },
    ],
    tableProps: {},
  });

  //   const getActions = (row: any) => [
  //     {
  //       icon: <SvgDeleteIcon width={16} height={16} />,
  //       label: 'Delete',
  //       onClick: () => handleRemoveColeque(row.id),
  //     },
  //   ];

  // Pass the necessary props to disable pagination and "show entries"
  const customTableProps = {
    ...tableProps,
    hideFooter: true, // Hide the pagination and "show entries" footer
    hideEntries: true, // Ensure "show entries" is hidden
    pagination: false, // Disable pagination functionality
    paginationModel: { page: 1, pageSize: 1000 }, // Set a large page size to show all items
    condition: {
      ...tableProps.condition,
      paginationModel: { page: 1, pageSize: 1000 }, // Update condition paginationModel as well
    },
    minHeight: TABLEHEIGHT,
    rowMinHeight: ROWHEIGHT,
    // getActions: getActions,
  };

  return (
    <Box>
      <Table {...customTableProps} />
    </Box>
  );
};

export default ColequeTable;





