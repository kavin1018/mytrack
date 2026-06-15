import React from 'react';
import dynamic from 'next/dynamic';
import { styled } from '@mui/material/styles';
import { Theme } from '@mui/material/styles';

// Define the ReactQuill import with proper typing
const ReactQuill = dynamic(() => import('react-quill'), {
  ssr: false,
  loading: () => <p>Loading...</p>,
}) as any; // Using 'any' here to avoid type conflicts

import 'react-quill/dist/quill.snow.css';

// Create a wrapper component to handle the styling
const StyledWrapper = styled('div')(({ theme }) => ({
  '& .quill': {
    height: '300px',
  },
  '& .ql-container': {
    height: 'calc(100% - 42px)',
    borderRadius: '0px 0px 10px 10px !Important'
  },
  '& .ql-snow': {
    borderRadius: '10px 10px 0px 0px',
  },
  '& .ql-color-picker': {
    width: '100%',
  },
  '& .ql-picker-options': {
    padding: '5px',
    width: '152px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '2px',
  },
  '& .ql-picker-item': {
    width: '16px !important',
    height: '16px !important',
    margin: '2px',
    cursor: 'pointer',
    borderRadius: '3px',
    '&:hover': {
      border: '1px solid #000',
    }
  }
}));

interface QuillEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const QuillEditor: React.FC<QuillEditorProps> = ({
  value,
  onChange,
  placeholder,
}) => {
  const modules = {
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        [{ 'color': [] }, { 'background': [] }],
        ['link', 'clean']
      ],
    },
    history: {
      delay: 1000,
      maxStack: 500,
      userOnly: true
    }
  };

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'list', 'bullet',
    'color', 'background',
    'link'
  ];

  return (
    <StyledWrapper>
      <ReactQuill
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        modules={modules}
        formats={formats}
        theme="snow"
      />
    </StyledWrapper>
  );
};

export default QuillEditor;