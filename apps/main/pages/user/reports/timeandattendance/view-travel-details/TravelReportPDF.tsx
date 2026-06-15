/* eslint-disable @next/next/no-img-element */
import { Box, Typography, Grid, styled, Paper, Table, TableBody, TableCell, TableContainer, TableRow, TableHead } from '@mui/material';
import Image from 'next/image';
import logoImage from './images/logo_pdf_resize.png';
/* eslint-disable @next/next/no-img-element */
import React, { useRef, useEffect, useState } from 'react';
// Styled components for the new design
const HeaderContainer = styled(Box)({
  marginBottom: '30px',
  padding: '10px 0',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

const LogoContainer = styled(Box)({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  width: '100%',
  marginBottom: '15px',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});


const TitleContainer = styled(Box)({
  textAlign: 'center',
  width: '100%',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const MainTitle = styled(Typography)({
  fontSize: '32px',
  fontWeight: 'bold',
  color: '#333',
  margin: 0,
  lineHeight: '1.3',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const SubTitle = styled(Typography)({
  fontSize: '28px',
  fontWeight: 'bold',
  color: '#333',
  margin: '5px 0 0 0',
  lineHeight: '1.3',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const ReferenceSection = styled(Box)({
  backgroundColor: '#f5f5f5',
  padding: '15px 20px',
  borderLeft: '4px solid #0083C2',
  marginBottom: '25px',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const ReferenceText = styled(Typography)({
  color: '#333',
  margin: 0,
  fontSize: '26px',
  fontWeight: 600,
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const SectionTitle = styled(Box)({
  backgroundColor: '#e6e6e6',
  color: '#333',
  padding: '12px 20px',
  marginBottom: '20px',
  borderLeft: '4px solid #0083C2',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const SectionTitleText = styled(Typography)({
  color: '#333',
  margin: 0,
  fontSize: '26px',
  fontWeight: 600,
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const DetailGrid = styled(Grid)({
  marginBottom: '20px',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const DetailItem = styled(Box)({
  display: 'flex',
  alignItems: 'flex-start',
  marginBottom: '12px',
  minHeight: '32px',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const DetailLabel = styled(Typography)({
  fontSize: '26px',
  fontWeight: 'bold',
  color: '#333',
  width: '45%',
  flexShrink: 0,
  paddingRight: '15px',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const DetailValue = styled(Typography)({
  fontSize: '26px',
  color: '#333',
  flex: 1,
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
});

const StyledTable = styled(Table)({
  borderCollapse: 'collapse',
  width: '100%',
  border: '2px solid #000',
  fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
  '& .MuiTableCell-root': {
    padding: '12px',
    border: '1px solid #000',
    fontSize: '26px',
    lineHeight: 1.4,
    fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
  },
  '& .MuiTableHead-root .MuiTableCell-root': {
    backgroundColor: '#e6e6e6',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: '26px',
    fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
  },
  '& .MuiTableBody-root .MuiTableCell-root': {
    textAlign: 'center',
    fontSize: '26px',
    fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
  },
});

const StatusBadge = styled('span')<{ status: string }>(({ status }) => {
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved': return '#4CAF50';
      case 'pending': return '#FF9800';
      case 'submitted': return '#2196F3';
      case 'rejected': return '#F44336';
      case 'cancelled': return '#9E9E9E';
      case 'draft': return '#607D8B';
      default: return '#666';
    }
  };

  return {
    padding: '4px 8px',
    backgroundColor: getStatusColor(status),
    color: 'white',
    borderRadius: '4px',
    fontSize: '16px',
    display: 'inline-block',
  };
});

interface TravelReportPDFProps {
  formState: any;
  travelForm: any[];
  colequeItems: any[];
  items: any[];
  PurposeOptions: any[];
  submission: any;
  referenceNo: string;
  auditTrailData: any[];
  cashAdvanceTrailData: any[];
}

const TravelReportPDF: React.FC<TravelReportPDFProps> = ({
  formState = {},
  travelForm = [],
  colequeItems = [],
  items = [],
  submission = '',
  PurposeOptions = [],
  referenceNo = '',
  auditTrailData = [],
  cashAdvanceTrailData = []
}) => {



  // Function to format the action text
  const formatActionText = (entry: any) => {
    const isApproverEntry = entry.ApproverName && entry.ApproverName !== entry.RequestorName;
    
    if (isApproverEntry) {
      return `${entry.ApproverName} ${entry.Status === 'Approved' ? 'approved' : 
        entry.Status === 'Rejected' ? 'rejected' : 
        entry.Status === 'Verified' ? 'verified' :
        entry.Status === 'Pending' ? 'is pending approval' : 
        entry.Status || 'is assigned'}`;
    } else {
      return `${entry.RequestorName} ${entry.Status === 'Submitted' ? 'submitted this Submission' : 
        entry.Status === 'Draft' ? 'saved as draft' : 
        entry.Status === 'Cancelled' ? 'cancelled the Submission' : 
        entry.Status || 'updated the Submission'}`;
    }
  };

  // Function to format cash advance action text
  const formatCashAdvanceActionText = (entry: any) => {
    const isApproverEntry = entry.ApproverName && entry.ApproverName !== entry.RequestorName;
    
    if (isApproverEntry) {
      return `${entry.ApproverName} ${entry.Status === 'Verified' ? 'verified' : 
        entry.Status === 'Approved' ? 'approved' : 
        entry.Status === 'Rejected' ? 'rejected' : 
        entry.Status === 'Pending' ? 'is pending approval' : 
        entry.Status || 'is assigned'} cash advance`;
    } else {
      return `${entry.RequestorName} ${entry.Status === 'Submitted' ? 'submitted cash advance' : 
        entry.Status === 'Draft' ? 'saved as draft' : 
        entry.Status === 'Cancelled' ? 'cancelled cash advance' : 
        entry.Status || 'updated cash advance'}`;
    }
  };

  return (
      <Paper sx={{ 
      padding: '30px', 
      fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'", 
      color: '#333', 
      fontSize: '26px',
      '& *': {
        fontFamily: "'__quicksandFont_56495f','__quicksandFont_Fallback_56495f'",
      }
    }}>
      {/* Header Section */}
      <HeaderContainer>
        <LogoContainer>
          {/* Replace Image component with canvas-based approach */}
          <canvas
            id="logo-canvas"
           
            style={{
              display: 'block',
              backgroundImage: `url(${logoImage.src})`,
              backgroundSize: 'contain',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat'
            }}
          />
        </LogoContainer>
        <TitleContainer>
          <MainTitle>
            Malaysia Marine and Heavy Engineering
          </MainTitle>
          <SubTitle>
            My Travel
          </SubTitle>
        </TitleContainer>
        <Box sx={{ width: '200px' }}></Box> {/* Spacer for balance */}
      </HeaderContainer>

      {/* Reference Section */}
      <ReferenceSection>
        <ReferenceText>
          Reference No &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {formState?.ReferenceNo || referenceNo}
        </ReferenceText>
      </ReferenceSection>

      {/* Requestor Information Section */}
      <Box sx={{ marginBottom: '25px' }}>
        <SectionTitle>
          <SectionTitleText>
            Requestor Information
          </SectionTitleText>
        </SectionTitle>
        
        <Grid container spacing={3}>
          <Grid item xs={6}>
            <DetailItem>
              <DetailLabel>Requestor Name</DetailLabel>
              <DetailValue>{formState.EmployeeName} ({formState.EmployeeId})</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Cost Allocation</DetailLabel>
              <DetailValue>{formState.CostAllocationName || formState.CostAllocation}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>JobNo / Cost Centre</DetailLabel>
              <DetailValue>{formState.JobNo || formState.CostCenter}</DetailValue>
            </DetailItem>
          </Grid>
          <Grid item xs={6}>
             <DetailItem>
              <DetailLabel></DetailLabel>
              <DetailValue></DetailValue>
            </DetailItem>
             <DetailItem>
              <DetailLabel></DetailLabel>
              <DetailValue></DetailValue>
            </DetailItem>
            
            <DetailItem>
              <DetailLabel>WBS Element</DetailLabel>
              <DetailValue>{travelForm[0]?.formData.SelectedType || '-'}</DetailValue>
            </DetailItem>
          </Grid>
        </Grid>
      </Box>

      {/* Requisition Details Section */}
      <Box sx={{ marginBottom: '25px' }}>
        <SectionTitle>
          <SectionTitleText>
            Requisition Details
          </SectionTitleText>
        </SectionTitle>
        
        <Grid container spacing={3}>
          <Grid item xs={6}>
            <DetailItem>
              <DetailLabel>Travel Type</DetailLabel>
              <DetailValue>{ formState.TravelType?.Type || '-'}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Purpose</DetailLabel>
              <DetailValue>{PurposeOptions.find(p => p.value === travelForm[0]?.formData.selectedPurpose)?.label || ''}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Duration of Stay</DetailLabel>
              <DetailValue>{formState.Numberofdays} days</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Country</DetailLabel>
              <DetailValue>{formState.TravelToCountry}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Accommodation Required</DetailLabel>
              <DetailValue>{formState.RequireAccomodation}</DetailValue>
            </DetailItem>
            {formState.RequireCashAdvance && (
              <>
                <DetailItem>
                  <DetailLabel>Cash Advance Amount</DetailLabel>
                  <DetailValue>{formState.CAAmountRequired}</DetailValue>
                </DetailItem>
              </>
            )}
             {formState.TravelRemarks && (
          <DetailItem sx={{ marginTop: '15px' }}>
            <DetailLabel>Remarks</DetailLabel>
            <DetailValue>{formState.TravelRemarks}</DetailValue>
          </DetailItem>
        )}
          </Grid>
          <Grid item xs={6}>
            <DetailItem>
              <DetailLabel>Travel Type Details</DetailLabel>
              <DetailValue>{formState.TravelTypeDetail?.TravelTypeDetail || ''}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Travel Date</DetailLabel>
              <DetailValue>{formState.StartDate} to {formState.EndDate}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Travel Location</DetailLabel>
              <DetailValue>{formState.TravelFrom} to {formState.TravelTo}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Flight Entitlement</DetailLabel>
              <DetailValue>{formState.FlightEntitlement?.[0]?.Entitlement || ''}</DetailValue>
            </DetailItem>
            <DetailItem>
              <DetailLabel>Cash Advance Required</DetailLabel>
              <DetailValue>{formState.RequireCashAdvance ? 'Yes' : 'No'}</DetailValue>
            </DetailItem>
            {formState.RequireCashAdvance && (
              <DetailItem>
                <DetailLabel>Cash Advance Date</DetailLabel>
                <DetailValue>{formState.CADate}</DetailValue>
              </DetailItem>
            )}
            
          </Grid>
        </Grid>
        
       
      </Box>

      

      {/* Workflow History Section */}
      <Box sx={{ marginBottom: '25px' }}>
        <SectionTitle>
          <SectionTitleText>
            Workflow History: {formState?.ReferenceNo || referenceNo}
          </SectionTitleText>
        </SectionTitle>
        <TableContainer>
          <StyledTable>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Workflow</TableCell>
                <TableCell>Comments</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* Default entry if no audit trail data */}
              {auditTrailData.length === 0 && cashAdvanceTrailData.length === 0 ? (
                <TableRow>
                  <TableCell>04/07/2025 4:17:39 PM</TableCell>
                  <TableCell>Maizatul Naziha binti Nor Hamidi created this submission</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ) : (
                <>
                  {/* Normal Workflow Entries */}
                  {auditTrailData.map((entry, index) => (
                    <TableRow key={`normal-${index}`}>
                      <TableCell>{entry.Date} {entry.Time}</TableCell>
                      <TableCell>{formatActionText(entry)}</TableCell>
                      <TableCell>{entry.ApprovalStatusReason || '-'}</TableCell>
                    </TableRow>
                  ))}
                  
                  {/* Cash Advance Workflow Entries */}
                  {cashAdvanceTrailData.map((entry, index) => (
                    <TableRow key={`ca-${index}`}>
                      <TableCell>{entry.Date} {entry.Time}</TableCell>
                      <TableCell>{formatCashAdvanceActionText(entry)}</TableCell>
                      <TableCell>{entry.ApprovalStatusReason || '-'}</TableCell>
                    </TableRow>
                  ))}
                </>
              )}
            </TableBody>
          </StyledTable>
        </TableContainer>
      </Box>

      {/* Itinerary Details Section */}
      {items.length > 0 && (
        <Box sx={{ marginBottom: '25px' }}>
          <SectionTitle>
            <SectionTitleText>
              Itinerary Details
            </SectionTitleText>
          </SectionTitle>
          <TableContainer>
            <StyledTable>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Transport</TableCell>
                  <TableCell>Hotel</TableCell>
                  <TableCell>Check-in</TableCell>
                  <TableCell>Check-out</TableCell>
                  <TableCell>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.date}</TableCell>
                    <TableCell>{item.transport}</TableCell>
                    <TableCell>{item.hotelName}</TableCell>
                    <TableCell>{item.datecheckin}</TableCell>
                    <TableCell>{item.datecheckout}</TableCell>
                    <TableCell>{item.remarks}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </StyledTable>
          </TableContainer>
        </Box>
      )}

      {/* Footer */}
      <Box sx={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid #e0e0e0', textAlign: 'center', color: '#777', fontSize: '14px' }}>
        <Typography sx={{ fontSize: '14px' }}>
          Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
        </Typography>
      </Box>
    </Paper>
  );
};

export default TravelReportPDF;