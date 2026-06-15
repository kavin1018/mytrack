import React, { useEffect, useMemo, useState } from 'react';
import { SidebarContentType } from '@mmhe/client/modules/sidebar';
import { getWithLayoutFunction } from '@mmhe/client/utils/layout';
import { Layout as MmheLayout } from '@mmhe/client';
import useUserContext from '@hooks/useUserContext';
import type { Route } from '@mmhe/client/modules/sidebar/types';
import Sidebar from '@mmhe/client/components/Sidebar';
import breadcrumbsModule from '@modules/breadcrumbs';
import { useRouter } from 'next/router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  getNotifications,
  Notification,
  notificationRead,
} from '@api/admin/notifications';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';

import {
  Menu,
  MenuItem,
  Box,
  Popover,
  List,
  ListItem,
  ListItemText,
  Modal,
  Paper,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  Divider,
  Badge,
} from '@mui/material';
import IconButton from '@mmhe/client/components/IconButtons';
import MarkChatReadIcon from '@mui/icons-material/MarkChatRead';
import {
  faDashboard,
  faUser,
  faUsers,
  faFileCircleQuestion,
  faFileText,
  faFileClipboard,
  faGear,
  faChartColumn,
  faEye,
  faListAlt,
  faTasks,
  faCodePullRequest,
  faExchangeAlt,
  faUserTie,
  faUserCircle,
  faUserLock,
  faUsersRectangle,
  faClose,
  faPersonThroughWindow,
  faBookReader,
} from '@fortawesome/free-solid-svg-icons';
import {
  Dashboard,
  PermContactCalendar,
  Groups,
  ManageAccounts,
  LowPrioritySharp,
  LoyaltyRounded,
} from '@mui/icons-material';

import NotificationsIcon from '@mui/icons-material/Notifications';
import ChecklistIcon from '@mui/icons-material/Checklist';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import BarChartIcon from '@mui/icons-material/BarChart';
import { getLoginUserRoleItems, getUserRoleItems } from '@api/admin/userType';
import Button from '@mmhe/client/components/Button';
import { getDecryptedItem, setEncryptedItem } from '@utils/storageHelper';

type Props = {
  children: React.ReactNode;
  SidebarProps?: Omit<React.ComponentProps<typeof Sidebar>, 'contents'> & {
    isVisible?: boolean;
  };
};

type ActionButton = {
  label: string;
  icon: React.ReactNode;
  onClick: (event?: React.MouseEvent<HTMLButtonElement>) => void;
};

type ExtendedRoute = {
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  hidden?: boolean;
  selected?: RegExp | ((route: ExtendedRoute, href?: string) => boolean);
  target?: React.HTMLAttributeAnchorTarget;
  onClick?: () => any;
};

type ExtendedSidebarContent = {
  id: string;
  titleLabel?: string;
  titleIcon?: React.ReactNode;
  routes: (ExtendedRoute | ExtendedSidebarContent)[];
  isExpandable?: boolean;
};

type Status = 'init' | 'requesting';

interface ExtendedUserContext {
  user?: {
    employee: {
      employeeId: string;
      name: string;
    };
    login?: {
      EmployeeId: string;
      Role: string;
      EmployeeRole: {
        Role: {
          RolePermission: {
            Permission: {
              Name: string;
              Module: {
                Name: string;
              };
            };
          }[];
        };
      };
    };
  };
}
function getRoutes(
  isAdmin: boolean,
  isHR: boolean,
  rolePermissions: any[]
): (ExtendedRoute | ExtendedSidebarContent)[] {

  const hasPermission = (
    moduleName: string,
    permissionName: string = 'Access'
  ) => {
    if (isHR) return true;

    if (!rolePermissions || rolePermissions.length === 0) return false;

    return rolePermissions.some(
      rolePerm =>
        rolePerm.Permission?.Module?.Name === moduleName &&
        rolePerm.Permission?.Name === permissionName
    );

  };

  const settingsRoute: ExtendedSidebarContent = {
    id: 'settings',
    titleLabel: 'Settings',
    titleIcon: <FontAwesomeIcon icon={faGear} />,
    routes: [
      {
        id: 'mastersetup',
        label: 'Master Setup',
        href: `/admin/settings/mastersetup`,
        hidden: !hasPermission('Master Setup'),
      },
      {
        id: 'exclude-Staff',
        label: 'Exclude Staff',
        href: `/admin/settings/excludeStaff`,
        hidden: !hasPermission('Exclude Staff'),
      },
      {
        id: 'notifications-center',
        label: 'Notifications Center',
        href: `/admin/settings/notifications-center`,
        hidden: !hasPermission('Notifications Center'),
      },
    ],
  };

  const hrsettingsRoute: ExtendedSidebarContent = {
    id: 'hr',
    titleLabel: 'HR',
    titleIcon: <FontAwesomeIcon icon={faBookReader} />,
    routes: [
      {
        id: 'deduction',
        label: 'Update Deduction',
        href: `/admin/hr/deduction`,
        hidden: !hasPermission('Update Deduction'),
      },

      {
        id: 'payback',
        label: 'Update Payback',
        href: `/admin/hr/payback`,
        hidden: !hasPermission('Update Payback'),
      },
    ],
  };

  const hrreportsRoute: ExtendedSidebarContent = {
    id: 'reports',
    titleLabel: 'Reports',
    titleIcon: <BarChartIcon />,
    routes: [
      {
        id: 'attendancedetails',
        label: 'Attendance Details',
        href: `/admin/reports/attendancedetails`,
        hidden: !hasPermission('Attendance Details Report'),
      },
      {
        id: 'deductionandpaybacktemplate',
        label: 'Deduction & Payback Status',
        href: `/admin/reports/deductionandpaybacktemplate`,
        hidden: !hasPermission('Deduction & Payback Status'),
      },
      {
        id: 'subcontractorreports',
        label: 'Subcontractor Reports',
        href: `/admin/reports/subcontractorreports`,
        hidden: !hasPermission('Subcontractor Reports'),
      },
    ],
  };

  const sapTemplateRoute: ExtendedSidebarContent = {
    id: 'sapTemplate',
    titleLabel: 'SAP Template',
    titleIcon: <BarChartIcon />,
    routes: [
      {
        id: 'Deduction',
        label: 'Deduction SAP Template',
        href: `/admin/sap-template/deduction`,
        hidden: !hasPermission('Deduction SAP Template'),
      },
      {
        id: 'Payback',
        label: 'Payback SAP Template',
        href: `/admin/sap-template/payback`,
        hidden: !hasPermission('Payback SAP Template'),
      },
    ],
  };

  const adminRoutes: ExtendedSidebarContent | any = [

    settingsRoute,
    hrsettingsRoute,

    {
      id: 'roles-and-permissions',
      label: 'Roles And Permissions',
      icon: <Groups />,
      href: `/admin/roles-and-permissions`,
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/admin/roles-and-permissions');
      },
    },
    sapTemplateRoute,
    {
      id: 'change-approver',
      label: 'Change Approver',
      icon: <ManageAccounts />,
      href: `/admin/change-approver`,
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/admin/change-approver');
      },
    },
    hrreportsRoute,

  ];

  const userreportsRoute: ExtendedSidebarContent = {
    id: 'reports',
    titleLabel: 'Reports',
    titleIcon: <BarChartIcon />,
    routes: [
      // {
      //   id: 'dashboard',
      //   label: 'Dashboard',
      //   href: `/user/reports/dashboard`,
      // },
      {
        id: 'timeandattendance',
        label: 'Time and Attendance',
        href: `/user/reports/timeandattendance`,
      },
      {
        id: 'deductionandpaybackstatus',
        label: 'Deduction & Payback Status',
        href: `/user/reports/deductionandpayback`,
      },
    ],
  };

  const userRoutes: ExtendedSidebarContent | any = [
    {
      id: 'submissions',
      label: 'My Submission',
      icon: <FactCheckIcon />,
      href: `/user/submissions`,
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/user/submissions');
      },
    },
    {
      id: 'todolist',
      label: 'To Do List',
      icon: <ChecklistIcon />,
      href: `/user/todolist`,
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/user/todolist');
      },
    },

    {
      id: 'changeapprover',
      label: 'Change Approver',
      icon: <ManageAccounts />,
      href: `/user/change-approver`,
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/user/change-approver');
      },
    },
    userreportsRoute,
  ];

  const viewAsRoute: ExtendedRoute = {
    id: 'view-as',
    label: 'View As',
    icon: <FontAwesomeIcon icon={faEye} />,
    href: `/admin/view-as`,
    hidden: !hasPermission('View As'),
    selected: (route: Route, href?: string) => {
      return !!href?.includes('/admin/view-as');
    },
  };

  // if (!isHR) {
  //   return userRoutes;
  // }
  // return isAdmin ? adminRoutes : userRoutes;
  if (isHR) {
    // When HR is in admin role
    if (isAdmin) {
      return adminRoutes;
    }
    // When HR is in user role
    else {
      return userRoutes;
    }
  }

  const allRoutes: (ExtendedRoute | ExtendedSidebarContent)[] = [
    // Common routes for both user and admin
    ...(!isHR ? [...userRoutes] : []),

    {
      ...settingsRoute,
      hidden: !(
        hasPermission('Master Setup') ||
        hasPermission('Exclude Staff') ||
        hasPermission('Notification Center')
      ),
      routes: settingsRoute.routes.filter(route => {
        if ('hidden' in route) {
          return !route.hidden;
        }
        return true;
      }),
    },
    {
      ...hrsettingsRoute,
      hidden: !(
        hasPermission('Update Deduction') ||
        hasPermission('Update Payback')
      ),
      routes: hrsettingsRoute.routes.filter(route => {
        if ('hidden' in route) {
          return !route.hidden;
        }
        return true;
      }),
    },
    {
      ...hrreportsRoute,
      hidden: !(
        hasPermission('Attendance Details') ||
        hasPermission('Deduction & Payback Status') ||
        hasPermission('Subcontractor Reports')
      ),
      routes: hrreportsRoute.routes.filter(route => {
        if ('hidden' in route) {
          return !route.hidden;
        }
        return true;
      }),
    },
    {
      id: 'changeapprover',
      label: 'Change Approver Admin',
      icon: <ManageAccounts />,
      href: `/admin/change-approver`,
      hidden: !hasPermission('Change Approver Admin'),
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/admin/change-approver');
      },
    },
    {
      id: 'roles-and-permissions',
      label: 'Roles & Permissions',
      icon: <Groups />,
      href: `/admin/roles-and-permissions`,
      hidden: !hasPermission('Roles and Permission'),
      selected: (route: Route, href?: string) => {
        return !!href?.includes('/admin/roles-and-permissions');
      },
    },

    // View As route (admin only)
    ...(isAdmin ? [viewAsRoute] : []),
  ];

  return allRoutes.filter(route => {
    if ('hidden' in route) {
      return !route.hidden;
    }

    // For nested route groups, check if they have any visible children
    if ('routes' in route) {
      const visibleChildRoutes = (route.routes as any[]).filter(childRoute => {
        if ('hidden' in childRoute) {
          return !childRoute.hidden;
        }
        if ('routes' in childRoute) {
          return (childRoute.routes as any[]).some(
            r => !('hidden' in r) || !r.hidden
          );
        }
        return true;
      });

      // Only keep this group if it has at least one visible child route
      return visibleChildRoutes.length > 0;
    }

    return true;
  });
}

function Layout(props: Props) {
  const router = useRouter();
  const userContext = useUserContext('required');
  const [isHR, setIsHR] = useState(false);
  const [status, setStatus] = useState<Status>('init');
  const [role, setRole] = useState(() => {
    return typeof window !== 'undefined'
      ? localStorage.getItem('currentRole') || 'user'
      : 'user';
  });
  const [userRole, setUserRole] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [rolePermissions, setRolePermissions] = useState<any[]>([]);

  // Cache duration: 5 minutes (in milliseconds)
  const PERMISSION_CACHE_DURATION_MS = 5 * 60 * 1000;

  useEffect(() => {
    const fetchUserRole = async () => {
      const storedUserData = getDecryptedItem('userRoleData');
      const cacheTimestamp = localStorage.getItem('userRoleDataTimestamp');

      // Check if cache exists and is still valid
      if (storedUserData && cacheTimestamp) {
        const storedEmployeeId = String(storedUserData?.EmployeeId);
        const currentEmployeeId = String(
          userContext.user?.employee?.employeeId
        );
        const cacheAge = Date.now() - parseInt(cacheTimestamp);

        // Use cached data only if employee ID matches AND cache is not expired
        if (storedEmployeeId === currentEmployeeId && cacheAge < PERMISSION_CACHE_DURATION_MS) {
          applyUserRoleData(storedUserData);
          return;
        }
      }

      // Fetch fresh data if cache is expired or doesn't exist
      if (!storedUserData || !cacheTimestamp) {
        try {
          const userData = await getLoginUserRoleItems();
          setEncryptedItem('userRoleData', userData);
          localStorage.setItem('userRoleDataTimestamp', String(Date.now()));
          applyUserRoleData(userData);
          return;
        } catch (error) {
          console.error('Error fetching user role:', error);
          setUserRole('Error');
          setRole('user');
          return;
        }
      }

      // If employeeIds don't match, fetch new data for current user
      if (userContext.user?.employee?.employeeId) {
        try {
          const viewAsData = getDecryptedItem('viewAsEmployee');
          if (viewAsData) {
            // Clear viewAsEmployee before fetching new user data
            localStorage.removeItem('viewAsEmployee');
          }
          const userData = await getUserRoleItems(
            userContext.user.employee.employeeId
          );
          setEncryptedItem('userRoleData', userData);
          localStorage.setItem('userRoleDataTimestamp', String(Date.now()));
          setEncryptedItem('viewAsEmployee', userData);
          applyUserRoleData(userData);
        } catch (error) {
          console.error('Error fetching user role:', error);
          setUserRole('Error');
          setRole('user');
        }
      }
    };

    fetchUserRole();
  }, [userContext.user?.employee?.employeeId, router]);

  const applyUserRoleData = (userData: any) => {

    if (userData && userData.Role) {
      setUserRole(userData.Role);
      const isHRUser = userData.Role === 'HR';
      setIsHR(isHRUser);

      const permissions = userData.EmployeeRole?.Role?.RolePermission || [];

      setRolePermissions(permissions);

      if (isHRUser) {
        const storedRole = localStorage.getItem('currentRole');
        setRole(storedRole === 'admin' ? 'admin' : 'user');
      } else {
        setRole('user');
        // localStorage.setItem('currentRole', 'user');
        setEncryptedItem('currentRole', 'user');
      }

      if (userContext.user) {
        (userContext.user as any).login = {
          EmployeeId: userData.EmployeeId,
          Role: userData.Role,
        };
      }
    } else {
      console.warn('User role data is not in expected format');
      setUserRole('Unknown');
      setRole('user');
    }
  };

  const handleRoleChange = (newRole: string) => {
    if (isHR) {
      setRole(newRole);
      localStorage.setItem('currentRole', newRole);
      if (newRole === 'user') {
        router.push('/user/submissions');
      } else if (newRole === 'admin') {
        router.push('/admin/settings/mastersetup');
      }
    }
    handleMenuClose();
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationAnchorEl, setNotificationAnchorEl] =
    useState<null | HTMLElement>(null);
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await getNotifications();
        if (response.status === 'success') {
          setNotifications(response.data.NotificationList);
          setUnreadCount(response.data.IsNotRead);
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };

    fetchNotifications();
  }, []);

  const handleNotificationClick = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    setNotificationAnchorEl(event.currentTarget);
  };

  const handleNotificationItemClick = async (
    notification: Notification,
    options?: { silent?: boolean }
  ) => {
    if (!notification.IsRead) {
      try {
        const response = await notificationRead(
          String(notification.EmailLoggerId)
        );
        if (response.status === 'success') {
          setNotifications((prevNotifications: any) =>
            prevNotifications.map((n: any) =>
              n.EmailLoggerId === notification.EmailLoggerId
                ? { ...n, IsRead: 1 }
                : n
            )
          );
          localStorage.removeItem('notificationData');
          const notificationsData = await getNotifications();
          setNotifications(notificationsData.data.NotificationList || []);
          if (
            notificationsData.status === 'success' &&
            notificationsData.data
          ) {
            setUnreadCount(notificationsData.data.IsNotRead || 0);
          }
        }
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }
    // Only open modal if not silent
    if (!options?.silent) {
      setSelectedNotification(notification);
      handleNotificationClose();
    }
  };

  const handleNotificationClose = () => {
    setNotificationAnchorEl(null);
  };

  const handleModalClose = () => {
    setSelectedNotification(null);
  };

  const handleSeeAllNotifications = () => {
    router.push('/user/all-notifications');
    handleNotificationClose();
  };

  // const isAdmin = role === 'admin' && isHR;
  // const routes = getRoutes(isAdmin, isHR, []);

  const routes = useMemo(() => {
    const isAdmin = role === 'admin' && isHR;
    return getRoutes(isAdmin, isHR, rolePermissions);
  }, [role, isHR, rolePermissions]);

  const origin = `https://${process.env.NEXT_PUBLIC_HOST}`;
  const contents: SidebarContentType[] = [
    {
      id: 'default-sidebar-id',
      isExpandable: false,
      routes: routes,
    },
  ];
  const SidebarProps = {
    signOutUrl: `${origin}/auth/sign-out`,
  };

  const navbarProps = {
    user: {
      name: userContext.user?.employee?.name ?? 'Guest',
      employeeId: userContext.user?.employee?.employeeId ?? 'N/A',
    },
    title: <breadcrumbsModule.Breadcrumbs />,
    actionButtons: [
      {
        label: 'Notifications',
        icon: (
          <Badge badgeContent={unreadCount} color="error">
            <NotificationsIcon />
          </Badge>
        ),
        onClick: handleNotificationClick,
      },
      ...(isHR
        ? [
          {
            label: 'Switch User',
            icon: <FontAwesomeIcon icon={faExchangeAlt} />,
            onClick: (event?: React.MouseEvent<HTMLButtonElement>) => {
              if (event) {
                handleMenuOpen(event);
              }
            },
          },
        ]
        : []),
    ] as ActionButton[], // Cast the array to the new ActionButton type
    signOutUrl: `${origin}/auth/sign-out`,
    isVisible: false,
  };

  const [animatingNotifications, setAnimatingNotifications] = useState<
    string[]
  >([]);
  const [enteringNotifications, setEnteringNotifications] = useState<string[]>(
    []
  );
  const [visibleNotifications, setVisibleNotifications] = useState<any[]>([]);

  useEffect(() => {
    // Only keep the first 5 visible
    setVisibleNotifications(notifications.slice(0, 5));
  }, [notifications]);

  // Detect new notifications appearing in the visible list
  useEffect(() => {
    if (visibleNotifications.length === 0) return;
    const prevIds = new Set(visibleNotifications.map(n => n.EmailLoggerId));
    const newIds = notifications.slice(0, 5).map((n: any) => n.EmailLoggerId);
    const newlyAppeared = newIds.filter((id: any) => !prevIds.has(id));
    if (newlyAppeared.length > 0) {
      setEnteringNotifications(prev => [...prev, ...newlyAppeared]);
      // Remove the entering state after animation duration
      setTimeout(() => {
        setEnteringNotifications(prev =>
          prev.filter(id => !newlyAppeared.includes(id))
        );
      }, 400);
    }
  }, [notifications]);

  useEffect(() => {
    enteringNotifications.forEach(id => {
      setTimeout(() => {
        // Remove the entering effect so the transition to normal state animates
        setEnteringNotifications(prev => prev.filter(eid => eid !== id));
      }, 10); // Short delay to allow initial state to take effect
    });
  }, [enteringNotifications]);

  const stripHtmlTags = (html: string) => {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || '';
  };

  return (
    <MmheLayout
      sidebarContent={contents}
      NavbarProps={navbarProps}
      SidebarProps={SidebarProps}
    >
      {props.children}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => handleRoleChange('user')}
          disabled={role === 'user'}
        >
          <FontAwesomeIcon icon={faUserCircle} style={{ marginRight: '8px' }} />
          User
        </MenuItem>
        <MenuItem
          onClick={() => handleRoleChange('admin')}
          disabled={role === 'admin'}
        >
          <FontAwesomeIcon icon={faUserTie} style={{ marginRight: '8px' }} />
          Admin
        </MenuItem>
      </Menu>
      <Popover
        open={Boolean(notificationAnchorEl)}
        anchorEl={notificationAnchorEl}
        onClose={handleNotificationClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <List sx={{ width: 300, maxHeight: 400, overflow: 'auto' }}>
          {notifications && notifications.length > 0 ? (
            <>
              {notifications.slice(0, 5).map((notification: any) => (
                <ListItem
                  key={notification.EmailLoggerId}
                  button
                  onClick={() => handleNotificationItemClick(notification)}
                  sx={{
                    position: 'relative',
                    transition:
                      'transform 0.4s, opacity 0.4s, max-height 0.4s, margin 0.4s, padding 0.4s',
                    ...(animatingNotifications.includes(
                      notification.EmailLoggerId
                    ) && {
                      opacity: 0,
                      transform: 'translateX(-100%)',
                      maxHeight: 0,
                      margin: 0,
                      padding: 0,
                      overflow: 'hidden',
                    }),
                    ...(enteringNotifications.includes(
                      notification.EmailLoggerId
                    ) && {
                      opacity: 0,
                      transform: 'translateY(30px)',
                      animation: 'none', // Prevents flicker
                    }),
                    '&:hover .mark-as-read-btn': {
                      opacity: 1,
                      pointerEvents: 'auto',
                    },
                  }}
                >
                  <Box sx={{ width: '100%', position: 'relative' }}>
                    <ListItemText
                      primary={notification.Subject}
                      secondary={
                        (notification.Message &&
                          notification.Message.length > 25
                          ? stripHtmlTags(notification.Message).slice(0, 30) +
                          '...'
                          : stripHtmlTags(notification.Message)) ||
                        'No data available'
                      }
                      primaryTypographyProps={{
                        fontWeight: notification.IsRead ? 'normal' : 'bold',
                      }}
                    />

                    {/* Mark as Read IconButton */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        display: { xs: 'block' },
                        opacity: 0,
                        transition: 'opacity 0.9s',
                        pointerEvents: 'none', // so it doesn't block text when not visible
                      }}
                      className="mark-as-read-btn"
                    >
                      <IconButton
                        label={'Mark as Read'}
                        onClick={e => {
                          e.stopPropagation();
                          setAnimatingNotifications(prev => [
                            ...prev,
                            notification.EmailLoggerId,
                          ]);
                          setTimeout(() => {
                            handleNotificationItemClick(notification, {
                              silent: true,
                            });
                            setAnimatingNotifications(prev =>
                              prev.filter(
                                id => id !== notification.EmailLoggerId
                              )
                            );
                          }, 400);
                        }}
                        icon={<MarkChatReadIcon fontSize="small" />}
                        sx={{
                          background: 'rgba(255,255,255,0.8)',
                          pointerEvents: 'auto', // enable click
                        }}
                      />
                    </Box>
                  </Box>
                </ListItem>
              ))}
            </>
          ) : (
            <ListItem>
              <ListItemText primary="No notifications available" />
            </ListItem>
          )}
        </List>
      </Popover>
      <Dialog
        open={Boolean(selectedNotification)}
        onClose={handleModalClose}
        maxWidth="md"
        fullWidth
        aria-labelledby="notification-dialog-title"
        aria-describedby="notification-dialog-description"
      >
        <DialogTitle id="notification-dialog-title">
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography sx={{ fontSize: '1.1rem' }}>
              {selectedNotification?.Subject}
            </Typography>
            <IconButton
              label={''}
              sx={{ ml: 'auto' }}
              icon={<FontAwesomeIcon icon={faClose} />}
              edge="end"
              color="error"
              onClick={handleModalClose}
            />
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ overflowY: 'auto' }}>
          <Typography
            id="notification-dialog-description"
            component="div"
            dangerouslySetInnerHTML={{
              __html: selectedNotification?.Message || '',
            }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            {selectedNotification?.SentAt}
          </Typography>
        </DialogContent>
      </Dialog>
    </MmheLayout>
  );
}

export const withLayout = getWithLayoutFunction(Layout);

export default Layout;
