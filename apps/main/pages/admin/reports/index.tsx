import React, { useState, useEffect, ReactNode } from 'react';
import { Box } from '@mui/material';
import { useRouter } from 'next/router';

import Tabs from '@mmhe/client/components/Tabs';
// import ManageApprover from './manageApprover';
import ssrModule from '@modules/ssr';

// Define types for the event emitter
type CallbackFunction = () => void;

interface EventEmitter {
  subscribe: (callback: CallbackFunction) => () => void;
  emit: () => void;
}

// Event emitter for tab changes
const createEventEmitter = (): EventEmitter => {
  const listeners = new Set<CallbackFunction>();
  
  return {
    subscribe: (callback: CallbackFunction) => {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    },
    emit: () => {
      listeners.forEach(callback => callback());
    }
  };
};

export const tabRefreshEmitter = createEventEmitter();

import { GetServerSideProps } from 'next';
import Staffattendance from './staffattendance';
import Attendancedetails from './attendancedetails';
import Tastatus from './tastatus';
import Deductionandpaybacktemplate from './deductionandpaybacktemplate';

export const getServerSideProps : GetServerSideProps = ssrModule.getServerSideProps(
  async (context, user) => {
    return {
      props: {
        user,
      },
    };
  }
);

interface TabType {
  label: string;
  value: string;
}

interface TabPanelProps {
  isActive: boolean;
  children: ReactNode;
}

const tabs: TabType[] = [
    { label: 'Time and Attendance', value: 'timeandattendance' },
    { label: 'Attendance Details', value: 'attendancedetails' },
    { label: 'Deduction & Payback Template ', value: 'deductionandpaybacktemplate' },
    { label: 'Deduction & Payback Status ', value: 'deductionandpayback' },
    { label: 'Staff Attendance ', value: 'staffattendance' },
    { label: 'T&A Status ', value: 'tastatus' },
];

const defaultTab = tabs[0] as TabType;

const TabPanel: React.FC<TabPanelProps> = ({ isActive, children }) => {
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (isActive) {
      setKey(prev => prev + 1);
    }
  }, [isActive]);

  return (
    <Box p={2} hidden={!isActive}>
      <div key={key}>
        {children}
      </div>
    </Box>
  );
};

interface RenderTabPanelProps {
  activeTabId: string;
  tab: TabType;
}

export default function PerformancePerspectives() {
  const router = useRouter();
  
  // Initialize activeTab based on URL query parameter or default
  const [activeTab, setActiveTab] = useState<TabType['value']>(() => {
    // If there's a tab query parameter, use it
    if (router.query.tab && typeof router.query.tab === 'string') {
      // Make sure the tab value is valid
      const isValidTab = tabs.some(tab => tab.value === router.query.tab);
      if (isValidTab) {
        return router.query.tab;
      }
    }
    return defaultTab.value;
  });

  // Update the URL when tab changes
  const handleTabChange = (newValue: string) => {
    setActiveTab(newValue);
    
    // Update URL without triggering navigation
    router.push(
      {
        pathname: router.pathname,
        query: { ...router.query, tab: newValue },
      },
      undefined,
      { shallow: true }
    );
    
    tabRefreshEmitter.emit();
  };

  // Update active tab if URL changes
  useEffect(() => {
    if (router.query.tab && typeof router.query.tab === 'string') {
      const isValidTab = tabs.some(tab => tab.value === router.query.tab);
      if (isValidTab && router.query.tab !== activeTab) {
        setActiveTab(router.query.tab);
      }
    }
  }, [router.query.tab]); 

  const renderTabPanel = ({ activeTabId, tab }: RenderTabPanelProps) => {
    const isActive = activeTabId === tab.value;

    switch (tab.value) {
      
        case 'attendancedetails':
          return (
            <TabPanel isActive={isActive}>
              <Attendancedetails />
            </TabPanel>
          );
        case 'staffattendance':
        return (
          <TabPanel isActive={isActive}>
            <Staffattendance />
          </TabPanel>
        );
        case 'tastatus':
        return (
          <TabPanel isActive={isActive}>
            <Tastatus />
          </TabPanel>
        );case 'deductionandpaybacktemplate':
        return (
          <TabPanel isActive={isActive}>
            <Deductionandpaybacktemplate />
          </TabPanel>
        );
      
        
      default:
        return null;
    }
  };

  return (
    <Box>
      <Tabs
        tabs={tabs}
        value={activeTab}
        onChange={handleTabChange}
        renderTabPanel={renderTabPanel}
      />
    </Box>
  );
}