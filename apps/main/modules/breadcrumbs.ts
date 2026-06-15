import { icon } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { BreadcrumbsModule } from '@mmhe/client';

// Helper function to check if a route is top-level
const isTopLevelRoute = (route: { label: string; pathname: string }) => {
  const topLevelPaths = [
    '/dashboard',
    '/user/submissions',
    '/user/todolist',
    '/user/update',
    '/admin/change-approver',
    '/admin/dashboard',
    '/user/dashboard',
    '/admin/settings/mastersetup',
    '/admin/settings/mastersetup/payroll',
    '/admin/reports',
    '/admin/hr/deduction',
    '/admin/hr/payback',
    '/admin/settings/deduction',
    '/admin/settings/payback',
    '/admin/settings/excludeStaff',
    '/admin/settings/notifications-center',
    '/user/change-approver',
    '/user/reports/dashboard',
    '/user/reports/timeandattendance',
    '/admin/reports/subcontractorreports',
    '/user/reports/deductionandpayback',
    '/admin/reports/attendancedetails',
    '/admin/reports/deductionandpaybacktemplate',
    '/admin/roles-and-permissions',
    '/admin/sap-template',
    '/admin/sap-template/deduction',
    '/admin/sap-template/payback',
    
  ];
  return topLevelPaths.includes(route.pathname);
};

const generateRoutes = (routes: { label: string; pathname: string }[]) => {
  return routes.map(route => {
    const label = isTopLevelRoute(route) ? `myTrack    > ${route.label}` : route.label;
    return {
      label,
      pathname: route.pathname,
    };
  });
};

const routes = [
  // {
  //   label: 'Dashboard',
  //   pathname: '/user/dashboard',
  // },
  {
    label: 'My Submissions',
    pathname: '/user/submissions',
  },{
    label: 'To Do List',
    pathname: '/user/todolist',
  },
  {
    label: 'Update T&A',
    pathname: '/user/update',
  },

  //  {
  //   label: 'Reports > Dashboard',
  //   pathname: '/user/reports/dashboard',
  // },

  {
    label: 'Reports > Time and Attendance',
    pathname: '/user/reports/timeandattendance',
  },
  {
    label: 'Reports > Deduction & Payback Status',
    pathname: '/user/reports/deductionandpayback',
  },



  {
    label: 'Change Approver',
    pathname: '/user/change-approver',
  },

  // Admin Routes
  {
    label: 'Dashboard',
    pathname: '/admin/dashboard',
  },
  {
    label: 'Reports > Attendance Details',
    pathname: '/admin/reports/attendancedetails',
  },
   {
    label: 'Reports > Deduction & Payback Status',
    pathname: '/admin/reports/deductionandpaybacktemplate',
  },

  {
    label: 'Reports > Subcontractor Reports',
    pathname: '/admin/reports/subcontractorreports',
  },
  {
    label: 'HR > Update Deduction',
    pathname: '/admin/hr/deduction',
  },
  {
    label: 'HR > Update Payback',
    pathname: '/admin/hr/payback',
  },
  {
    label: 'Settings > Exclude Staff',
    pathname: '/admin/settings/excludeStaff',
  },
  
  {
    label: 'Settings > Notifications Center',
    pathname: '/admin/settings/notifications-center',
  },
  {
    label: 'Settings > Master Setup',
    pathname: '/admin/settings/mastersetup',
  },
  
  {
    label: 'Settings > Payroll',
    pathname: '/admin/settings/payroll',
  },
  {
    label: 'Change Approver',
    pathname: '/admin/change-approver',
  },
   {
    label: 'Roles And Permissions',
    pathname: '/admin/roles-and-permissions',
  },
  {
    label: 'SAP Template > Deduction SAP Template',
    pathname: '/admin/sap-template/deduction',
  },
    {
    label: 'SAP Template > Payback SAP Template',
    pathname: '/admin/sap-template/payback',
  },
  {
    label: 'View Leave Details',
    pathname: '/admin/reports/attendancedetails/view-leave-details',
  },
  {
    label: 'View Travel Details',
    pathname: '/admin/reports/attendancedetails/view-travel-details',
  },
];

const breadcrumbsModule = BreadcrumbsModule.create({
  routes: generateRoutes(routes),
  BreadcrumbsProps: { separator: `>`,sx:{fontWeight:700,fontSize:"1.15rem",color:"#002e48"} },
});

export default breadcrumbsModule;
