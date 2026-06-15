

import styled from '@emotion/styled';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import ssrModule from '@modules/ssr';


const StyledQuillWrapper = styled('div')(({ theme }) => ({
    '&:hover': {
      borderColor: '#002E48', // Change border color on hover
      borderWidth: 1, // Change border width on hover
      borderStyle: 'solid',
      borderRadius:'20px 20px 20px 20px'
    },  
    '.ql-container': {
      height: '200px',
      borderRadius:'0 0  20px 20px',
      borderColor: 'rgb(221, 221, 221)',
      borderWidth: 1,
      
    },
    '.ql-toolbar.ql-snow':{
       borderRadius:'20px 20px 0 0',
       borderColor: 'rgb(221, 221, 221)',
      borderWidth: 1,
    },
    '&:focus-within': {  
        borderWidth: '2px !important',
        borderColor: '#0083C2', // Change border color on hover
    },
  }));

  export default StyledQuillWrapper;
  