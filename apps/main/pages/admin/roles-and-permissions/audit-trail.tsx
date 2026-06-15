import React from 'react';
import { Box, Typography, Card } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilePdf } from '@fortawesome/free-solid-svg-icons';

interface AuditEntry {
  timestamp: string;
  user: string;
  action: string;
  isLatest?: boolean;
  isOldest?: boolean;
}

interface AuditTrailProps {
  entries?: AuditEntry[];
}

const AuditTrail: React.FC<AuditTrailProps> = ({
  entries = defaultEntries,
}) => {
  return (
    <Box sx={{ mt: 2 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1,
        }}
      >
        <Typography
          sx={{
            color: '#0083C2',
            fontSize: '0.875rem',
            fontWeight: '600',
          }}
        >
          Audit Trail
        </Typography>
        <Box>
          <IconButton label="Download" icon={<DownloadIcon />} sx={{ mr: 1 }} />
          <IconButton
            label="Download PDF"
            icon={<FontAwesomeIcon icon={faFilePdf} />}
          />
        </Box>
      </Box>

      <Card
        sx={{ p: 2, border: '1px solid rgba(0,0,0,.1)', boxShadow: 'none' }}
      >
        <Box sx={{ position: 'relative' }}>
          {entries.map((entry, index) => (
            <Box
              key={index}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                position: 'relative',
                mb: index === entries.length - 1 ? 0 : 3,
                pl: 3,
              }}
            >
              {/* Timeline dot */}
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  bgcolor: '#00A3E0',
                  position: 'absolute',
                  left: 0,
                  top: 3,
                  transform: 'translateX(-50%)',
                }}
              />

              {/* Vertical line */}
              {index !== entries.length - 1 && (
                <Box
                  sx={{
                    position: 'absolute',
                    left: 0,
                    top: 18,
                    bottom: -24,
                    width: 2,
                    bgcolor: '#00A3E0',
                    transform: 'translateX(-50%)',
                  }}
                />
              )}

              {/* Content */}
              <Box sx={{ ml: 2, flex: 1 }}>
                <Typography
                  sx={{
                    fontSize: '0.875rem',
                    color: 'text.primary',
                    mb: 0.5,
                  }}
                >
                  {entry.action}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.75rem',
                    color: 'text.secondary',
                  }}
                >
                  {entry.timestamp} {entry.user}
                </Typography>

                {/* Latest/Oldest tags */}
                {(entry.isLatest || entry.isOldest) && (
                  <Box
                    sx={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      bgcolor: entry.isLatest ? '#E3F2FD' : '#F5F5F5',
                      color: entry.isLatest ? '#0083C2' : '#757575',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      fontSize: '0.75rem',
                    }}
                  >
                    {entry.isLatest ? 'Latest' : 'Oldest'}
                  </Box>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      </Card>
    </Box>
  );
};

const defaultEntries: AuditEntry[] = [
  {
    timestamp: '02-09-2024 @ 12:12 PM',
    user: 'Althaf',
    action:
      'gave create, read update and delete access to HR Admin for the modules IPC and MYR',
    isLatest: true,
  },
  {
    timestamp: '01-09-2024 @ 10:33 AM',
    user: 'Althaf',
    action:
      'gave create, read, update and delete access to HR Admin for the module Dashboard',
  },
  {
    timestamp: '31-08-2024 @ 11:44 AM',
    user: 'Althaf',
    action:
      'gave create, read, update and delete access to HR Admin for the module To Do List and My Submissions',
  },
  {
    timestamp: '31-08-2024 @ 10:24 AM',
    user: 'Althaf',
    action: 'created HR Admin',
    isOldest: true,
  },
];

export default AuditTrail;
