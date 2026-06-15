import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  IconButton,
  Button,
  Menu,
  MenuItem,
  TextField,
  LinearProgress,
  Skeleton,
  Fade,
  Grow,
  Popover,
  Paper,
  Divider
} from '@mui/material';
import {
  CalendarToday,
  FilterList,
  Refresh,
  Download,
  Settings,
  HelpOutline,
  KeyboardArrowDown,
  ChevronLeft,
  ChevronRight
} from '@mui/icons-material';
import {
  DateRangePicker,
} from '@mmhe/client';
import ssrModule from '@modules/ssr';
import { GetServerSideProps } from 'next';



import UserContext from '@contexts/user/context';
export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async (context, user) => {
    return {
      props: {
        user,
      },
    };
  });


type DateRange = [Date, Date | null] | null;


const Dashboard = () => {
  const [selectedDateRange, setSelectedDateRange] = useState('6/28/2024 - 11/28/2024');
  const [selectedDateFromTo, setSelectedDateFromTo] = useState<DateRange>([
    new Date('2024-06-28'),
    new Date('2024-11-28')
  ]);
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [dateAnchorEl, setDateAnchorEl] = useState<HTMLElement | null>(null);
  const [departmentAnchorEl, setDepartmentAnchorEl] = useState<HTMLElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('2024-06-28');
  const [endDate, setEndDate] = useState('2024-11-28');

  // Date Range Picker State
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date | null>(new Date(startDate));
  const [tempEndDate, setTempEndDate] = useState<Date | null>(new Date(endDate));
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectingStart, setSelectingStart] = useState(true);

  const departments = ['All', 'Finance', 'IT', 'Sales', 'Human Resources', 'Marketing', 'Operations', 'Customer Support', 'Accounting'];

  // Professional color scheme - more subtle and classy
  const cardColors = [
    { bg: '#e0e7ff', hover: '#c7d2fe' }, // Soft Blue
    { bg: '#fee2e2', hover: '#fecaca' }, // Soft Red
    { bg: '#d1fae5', hover: '#a7f3d0' }, // Soft Green
    { bg: '#e9d5ff', hover: '#ddd6fe' }, // Soft Purple
    { bg: '#fed7aa', hover: '#fdba74' }, // Soft Orange
    { bg: '#cffafe', hover: '#a5f3fc' }, // Soft Cyan
    { bg: '#fce7f3', hover: '#fbcfe8' }, // Soft Pink
    { bg: '#e5e7eb', hover: '#d1d5db' }  // Soft Gray
  ];

  // Sample data matching the dashboard
  const dashboardData = {
    employeeDaysAbsent: 296,
    totalEmployees: 28,
    sickLeave: 78,
    casualLeave: 76,
    preApprovedAbsences: 168,
    overtimeHours: 156,
    employeeDaysPresent: 1248,
    unscheduledDaysLeave: 108,
    employeesOnProbation: 8,
    attendanceRate: 83.01,
    absenteeismRate: 16.99,
    workLocationBreakdown: {
      home: 45.84,
      office: 54.17
    },
    departmentAttendance: [
      { name: 'Finance', percentage: 98.7 },
      { name: 'IT', percentage: 91.61 },
      { name: 'Sales', percentage: 95.83 },
      { name: 'Human Resources', percentage: 89 },
      { name: 'Marketing', percentage: 91.34 },
      { name: 'Operations', percentage: 89.75 },
      { name: 'Customer Support', percentage: 89.16 },
      { name: 'Accounting', percentage: 95.65 }
    ]
  };

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  // Date Range Picker Functions
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const isSameDate = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  const isDateInRange = (date: Date) => {
    if (!tempStartDate || !tempEndDate) return false;
    return date >= tempStartDate && date <= tempEndDate;
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);

    if (selectingStart) {
      setTempStartDate(clickedDate);
      setTempEndDate(null); // This is now properly typed
      setSelectingStart(false);
    } else {
      if (tempStartDate && clickedDate >= tempStartDate) {
        setTempEndDate(clickedDate);
      } else {
        setTempStartDate(clickedDate);
        setTempEndDate(tempStartDate);
      }
    }
  };

  const navigateMonth = (direction: number) => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + direction, 1));
  };


  const handleDateRangeChange = (newValue: DateRange) => {
    if (newValue && newValue[0]) {
      const startDate = new Date(newValue[0]);
      startDate.setHours(12, 0, 0, 0);

      let endDate: Date | null = null;
      if (newValue[1]) {
        endDate = new Date(newValue[1]);
        endDate.setHours(12, 0, 0, 0);
      }

      const safeValue: DateRange = [startDate, endDate];
      setSelectedDateFromTo(safeValue);

      if (startDate && endDate) {
        setSelectedDateRange(`${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`);
        // Fix: Use safe string extraction with fallback
        const startDateString = startDate.toISOString().split('T')[0] || '';
        const endDateString = endDate.toISOString().split('T')[0] || '';
        setStartDate(startDateString);
        setEndDate(endDateString);
      }
    }
  };

  const applyDateRange = () => {
    if (tempStartDate && tempEndDate) {
      const startDateString = tempStartDate.toISOString().split('T')[0];
      const endDateString = tempEndDate.toISOString().split('T')[0];

      // Fix: Ensure we always have string values
      setStartDate(startDateString || '');
      setEndDate(endDateString || '');
      setSelectedDateRange(`${tempStartDate.toLocaleDateString()} - ${tempEndDate.toLocaleDateString()}`);
    }
    setDatePickerOpen(false);
    setSelectingStart(true);
  };

  const DateRangePickerCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDay = getFirstDayOfMonth(currentMonth);
    const monthNames = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];

    const days = [];

    // Empty cells for days before the first day of month
    for (let i = 0; i < firstDay; i++) {
      days.push(<Box key={`empty-${i}`} sx={{ p: 1 }} />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
      const isStart = tempStartDate && isSameDate(date, tempStartDate);
      const isEnd = tempEndDate && isSameDate(date, tempEndDate);
      const isInRange = isDateInRange(date);

      days.push(
        <Box
          key={day}
          sx={{
            p: 1,
            textAlign: 'center',
            cursor: 'pointer',
            borderRadius: 1,
            bgcolor: isStart || isEnd ? '#1976d2' : isInRange ? '#bbdefb' : 'transparent',
            color: isStart || isEnd ? 'white' : isInRange ? '#1976d2' : 'inherit',
            '&:hover': {
              bgcolor: isStart || isEnd ? '#1976d2' : '#e3f2fd'
            },
            transition: 'all 0.2s ease'
          }}
          onClick={() => handleDateClick(day)} // day is already a number here
        >
          <Typography variant="body2">{day}</Typography>
        </Box>
      );
    }

    return (
      <Paper sx={{ p: 3, minWidth: 320, maxWidth: 400 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <IconButton onClick={() => navigateMonth(-1)} size="small">
            <ChevronLeft />
          </IconButton>
          <Typography variant="h6" fontWeight="600">
            {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </Typography>
          <IconButton onClick={() => navigateMonth(1)} size="small">
            <ChevronRight />
          </IconButton>
        </Box>

        <Grid container spacing={0}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
            <Grid item xs={12 / 7} key={day}>
              <Typography variant="caption" sx={{ p: 1, textAlign: 'center', fontWeight: 600, display: 'block' }}>
                {day}
              </Typography>
            </Grid>
          ))}
          {days.map((day, index) => (
            <Grid item xs={12 / 7} key={index}>
              {day}
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {selectingStart ? 'Select start date' : 'Select end date'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" onClick={() => setDatePickerOpen(false)}>
              Cancel
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={applyDateRange}
              disabled={!tempStartDate || !tempEndDate}
            >
              Apply
            </Button>
          </Box>
        </Box>
      </Paper>
    );
  };

  const AnimatedCircularProgress = ({
    percentage,
    size = 120,
    strokeWidth = 8,
    color = '#002E48',
    backgroundColor = '#e0e0e0',
    delay = 0
  }: {
    percentage: number;
    size?: number;
    strokeWidth?: number;
    color?: string;
    backgroundColor?: string;
    delay?: number;
  }) => {
    const [animatedPercentage, setAnimatedPercentage] = useState(0);

    useEffect(() => {
      const timer = setTimeout(() => {
        const interval = setInterval(() => {
          setAnimatedPercentage(prev => {
            if (prev >= percentage) {
              clearInterval(interval);
              return percentage;
            }
            return prev + 1;
          });
        }, 20);
        return () => clearInterval(interval);
      }, delay);

      return () => clearTimeout(timer);
    }, [percentage, delay]);

    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDasharray = circumference;
    const strokeDashoffset = circumference - (animatedPercentage / 100) * circumference;

    return (
      <Box sx={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={backgroundColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease-in-out',
              filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.1))'
            }}
          />
        </svg>
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          bottom: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Typography variant="h4" fontWeight="bold" color="#002E48" sx={{ lineHeight: 1, textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
            {animatedPercentage.toFixed(1)}%
          </Typography>
        </Box>
      </Box>
    );
  };

  const AnimatedDonutChart = ({
    homePercentage,
    officePercentage,
    delay = 0
  }: {
    homePercentage: number;
    officePercentage: number;
    delay?: number;
  }) => {
    const [animatedHome, setAnimatedHome] = useState(0);
    const [animatedOffice, setAnimatedOffice] = useState(0);

    useEffect(() => {
      const timer = setTimeout(() => {
        const homeInterval = setInterval(() => {
          setAnimatedHome(prev => {
            if (prev >= homePercentage) {
              clearInterval(homeInterval);
              return homePercentage;
            }
            return prev + 1;
          });
        }, 30);

        const officeInterval = setInterval(() => {
          setAnimatedOffice(prev => {
            if (prev >= officePercentage) {
              clearInterval(officeInterval);
              return officePercentage;
            }
            return prev + 1;
          });
        }, 30);

        return () => {
          clearInterval(homeInterval);
          clearInterval(officeInterval);
        };
      }, delay);

      return () => clearTimeout(timer);
    }, [homePercentage, officePercentage, delay]);

    const size = 140;
    const strokeWidth = 25;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    const homeStrokeDasharray = circumference;
    const homeStrokeDashoffset = circumference - (animatedHome / 100) * circumference;

    const offsetPercentage = animatedHome / 100 * 360;

    return (
      <Box sx={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#059669"
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={homeStrokeDasharray}
            strokeDashoffset={homeStrokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'all 0.5s ease-in-out' }}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1e40af"
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (animatedOffice / 100) * circumference}
            strokeLinecap="round"
            style={{
              transform: `rotate(${offsetPercentage}deg)`,
              transformOrigin: `${size / 2}px ${size / 2}px`,
              transition: 'all 0.5s ease-in-out'
            }}
          />
        </svg>
      </Box>
    );
  };

  const AnimatedStatCard = ({
    title,
    value,
    children,
    colorIndex = 0,
    delay = 0
  }: {
    title: string;
    value: number | string;
    children?: React.ReactNode;
    colorIndex?: number;
    delay?: number;
  }) => {
    const [animatedValue, setAnimatedValue] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
      if (typeof value === 'number') {
        const timer = setTimeout(() => {
          const increment = value / 50;
          const interval = setInterval(() => {
            setAnimatedValue(prev => {
              if (prev >= value) {
                clearInterval(interval);
                return value;
              }
              return Math.min(prev + increment, value);
            });
          }, 30);
          return () => clearInterval(interval);
        }, delay);

        return () => clearTimeout(timer);
      }
    }, [value, delay]);

    return (
      <Grow in={!loading} timeout={1000 + delay}>
        <Card
          sx={{
            height: '100%',
            background: isHovered ? cardColors[colorIndex]?.hover : cardColors[colorIndex]?.bg,
            color: 'white',
            cursor: 'pointer',
            transform: isHovered ? 'translateY(-4px) scale(1.02)' : 'translateY(0) scale(1)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: isHovered
              ? '0 12px 24px rgba(0,0,0,0.15), 0 8px 16px rgba(0,0,0,0.1)'
              : '0 4px 8px rgba(0,0,0,0.1)',
            '&:hover': {
              '& .card-content': {
                transform: 'scale(1.05)',
              }
            }
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <CardContent sx={{ p: 3 }} className="card-content" style={{ transition: 'transform 0.3s ease' }}>
            <Typography variant="body2" gutterBottom sx={{ fontSize: '0.9rem', opacity: 0.9, fontWeight: 500 }}>
              {title}
            </Typography>
            {children || (
              <Typography variant="h3" fontWeight="bold" sx={{ mt: 2, textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                {typeof value === 'number' && value > 999
                  ? Math.round(animatedValue).toLocaleString()
                  : typeof value === 'number'
                    ? Math.round(animatedValue)
                    : value
                }
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grow>
    );
  };

  const AnimatedProgressBar = ({
    department,
    percentage,
    delay = 0
  }: {
    department: string;
    percentage: number;
    delay?: number;
  }) => {
    const [animatedPercentage, setAnimatedPercentage] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
      const timer = setTimeout(() => {
        const interval = setInterval(() => {
          setAnimatedPercentage(prev => {
            if (prev >= percentage) {
              clearInterval(interval);
              return percentage;
            }
            return prev + 2; // Adjust speed by changing this increment
          });
        }, 30);
        return () => clearInterval(interval);
      }, delay);

      return () => clearTimeout(timer);
    }, [percentage, delay]);

    return (
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          cursor: 'pointer',
          backgroundColor: isHovered ? 'rgba(66, 133, 244, 0.08)' : 'transparent',
          transform: isHovered ? 'translateX(4px)' : 'translateX(0)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            boxShadow: '0 2px 8px rgba(66, 133, 244, 0.15)',
          }
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
          <Typography
            variant="body2"
            color="text.primary"
            sx={{
              fontSize: '0.8rem',
              fontWeight: isHovered ? 600 : 400,
              transition: 'font-weight 0.2s ease'
            }}
          >
            {department}
          </Typography>
          <Typography
            variant="body2"
            fontWeight="medium"
            sx={{
              fontSize: '0.8rem',
              color: isHovered ? '#4285f4' : 'text.secondary',
              transition: 'color 0.2s ease'
            }}
          >
            {animatedPercentage.toFixed(1)}%
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={animatedPercentage}
          sx={{
            height: isHovered ? 8 : 6,
            borderRadius: 1,
            bgcolor: 'grey.200',
            transition: 'height 0.2s ease',
            '& .MuiLinearProgress-bar': {
              bgcolor: isHovered ? '#3367d6' : '#4285f4',
              borderRadius: 1,
              transition: 'all 0.3s ease',
              boxShadow: isHovered ? '0 0 8px rgba(66, 133, 244, 0.4)' : 'none'
            }
          }}
        />
      </Box>
    );
  };



  const handleDepartmentClick = (event: React.MouseEvent<HTMLElement>) => {
    setDepartmentAnchorEl(event.currentTarget);
  };

  const handleDateClose = () => {
    setDateAnchorEl(null);
    setDatePickerOpen(false);
  };

  const handleDepartmentClose = () => {
    setDepartmentAnchorEl(null);
  };

  const handleDepartmentSelect = (dept: React.SetStateAction<string>) => {
    setSelectedDepartment(dept);
    setDepartmentAnchorEl(null);
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', p: 3 }}>
        <Box sx={{ maxWidth: '1400px', mx: 'auto' }}>
          <Skeleton variant="rectangular" height={60} sx={{ mb: 3 }} />
          <Grid container spacing={2}>
            {Array.from(new Array(8)).map((_, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Skeleton variant="rectangular" height={120} />
              </Grid>
            ))}
          </Grid>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', p: 3 }}>
      <Box sx={{ maxWidth: '1400px', mx: 'auto' }}>
        {/* Header */}
        <Fade in timeout={800}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 1
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography

                sx={{ fontWeight: 700, color: '#0083C2' }}

              >
                HR Attendance Dashboard
              </Typography>
              <IconButton size="small" sx={{
                border: 1,
                borderColor: '#e2e8f0',
                width: 32,
                height: 32,
                bgcolor: 'white',
                '&:hover': {
                  transform: 'scale(1.1)',
                  bgcolor: '#1976d2',
                  color: 'white',
                  borderColor: '#1976d2'
                },
                transition: 'all 0.2s ease'
              }}>
                <HelpOutline fontSize="small" />
              </IconButton>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {[
                { icon: <Refresh fontSize="small" />, color: 'default' },
                { icon: <Download fontSize="small" />, color: 'default' },
                { icon: <Settings fontSize="small" />, color: 'primary' }
              ].map((item, index) => (
                <IconButton
                  key={index}
                  sx={{
                    border: 1,
                    borderColor: item.color === 'primary' ? '#1976d2' : '#e2e8f0',
                    bgcolor: item.color === 'primary' ? '#1976d2' : 'white',
                    color: item.color === 'primary' ? 'white' : '#64748b',
                    '&:hover': {
                      transform: 'scale(1.1)',
                      bgcolor: item.color === 'primary' ? '#1565c0' : '#f1f5f9'
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  {item.icon}
                </IconButton>
              ))}
            </Box>
          </Box>
        </Fade>

        {/* Filters */}
        <Fade in timeout={1000}>
          <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
            <Grid
              container
              alignItems="center"
              spacing={2}
              sx={{
                flexWrap: { xs: 'wrap', sm: 'nowrap' },
                gap: { xs: 2, sm: 0 },
                padding: 1,
              }}
            >
              <Grid item xs={12} sm={5} md={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>

                  <DateRangePicker
                    label="Date Range"
                    value={selectedDateFromTo}
                    onChange={handleDateRangeChange}

                  />
                </Box>

              </Grid>
              <Grid item xs={12} sm={5} md={5}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body1" sx={{ color: '#374151' }}>
                    Department
                  </Typography>
                  <Button
                    variant="outlined"
                    startIcon={<FilterList fontSize="small" />}
                    endIcon={<KeyboardArrowDown fontSize="small" />}
                    size="medium"
                    onClick={handleDepartmentClick}
                    sx={{
                      textTransform: 'none',
                      color: '#374151',
                      borderColor: '#d1d5db',
                      bgcolor: 'white',
                      fontSize: '0.875rem',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: '#1976d2',
                        bgcolor: '#f3f4f6',
                        transform: 'scale(1.02)'
                      }
                    }}
                  >
                    {selectedDepartment}
                  </Button>
                </Box>
              </Grid>

            </Grid>


          </Box>
        </Fade>

        {/* Date Range Picker */}
        <Popover
          open={datePickerOpen}
          anchorEl={dateAnchorEl}
          onClose={handleDateClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'left',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'left',
          }}
        >
          <DateRangePickerCalendar />
        </Popover>

        {/* Department Filter Menu */}
        <Menu
          anchorEl={departmentAnchorEl}
          open={Boolean(departmentAnchorEl)}
          onClose={handleDepartmentClose}
          PaperProps={{
            sx: {
              mt: 1,
              boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
              border: '1px solid #e5e7eb'
            }
          }}
        >
          {departments.map((dept) => (
            <MenuItem
              key={dept}
              onClick={() => handleDepartmentSelect(dept)}
              selected={dept === selectedDepartment}
              sx={{
                '&:hover': {
                  bgcolor: '#f3f4f6',
                  transform: 'scale(1.02)'
                },
                '&.Mui-selected': {
                  bgcolor: '#e3f2fd'
                },
                transition: 'all 0.2s ease'
              }}
            >
              {dept}
            </MenuItem>
          ))}
        </Menu>

        <Grid container spacing={3}>
          {/* Left Column - Main Stats */}
          <Grid item xs={12} lg={9}>
            {/* Top Row Stats */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={3}>
                <AnimatedStatCard title="Employee Days Absent" value={dashboardData.employeeDaysAbsent} colorIndex={0} delay={100} />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <AnimatedStatCard title="Total Employees" value={dashboardData.totalEmployees} colorIndex={1} delay={200} />
              </Grid>
              <Grid item xs={12} sm={12} md={6}>
                <AnimatedStatCard title="Sick Leave vs. Casual Leave" colorIndex={2} delay={300} value={''}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', mt: 2 }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="h2" fontWeight="bold" sx={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                        {dashboardData.sickLeave}
                      </Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9, fontWeight: 500 }}>
                        Sick Leave
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="h2" fontWeight="bold" sx={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                        {dashboardData.casualLeave}
                      </Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9, fontWeight: 500 }}>
                        Casual Leave
                      </Typography>
                    </Box>
                  </Box>
                </AnimatedStatCard>
              </Grid>
            </Grid>

            {/* Second Row Stats */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={4}>
                <AnimatedStatCard title="Pre-approved Absences" value={dashboardData.preApprovedAbsences} colorIndex={3} delay={400} />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <AnimatedStatCard title="Overtime Hours" value={dashboardData.overtimeHours} colorIndex={4} delay={500} />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <AnimatedStatCard title="Employee Days Present" value={dashboardData.employeeDaysPresent} colorIndex={5} delay={600} />
              </Grid>
            </Grid>

            {/* Third Row Stats */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={4}>
                <AnimatedStatCard title="Unscheduled Days Leave" value={dashboardData.unscheduledDaysLeave} colorIndex={6} delay={700} />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <AnimatedStatCard title="Employees on Probation" value={dashboardData.employeesOnProbation} colorIndex={7} delay={800} />
              </Grid>
            </Grid>

            {/* Attendance Rates */}
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Grow in timeout={1500}>
                  <Card sx={{
                    height: '100%',
                    background: 'linear-gradient(135deg, #d1fae5 0%, #ecfdf5 100%)',
                    color: 'white',
                    '&:hover': {
                      transform: 'scale(1.02)',
                      boxShadow: '0 12px 24px rgba(30,58,138,0.3)'
                    },
                    transition: 'all 0.3s ease'
                  }}>
                    <CardContent sx={{ textAlign: 'center', py: 4 }}>
                      <Typography gutterBottom sx={{ mb: 3, fontWeight: 600 }}>
                        Attendance Rate
                      </Typography>
                      <AnimatedCircularProgress
                        percentage={dashboardData.attendanceRate}
                        color="#22d3ee"
                        size={160}
                        strokeWidth={12}
                        delay={1000}
                      />
                    </CardContent>
                  </Card>
                </Grow>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Grow in timeout={1700}>
                  <Card sx={{
                    height: '100%',
                    background: 'linear-gradient(135deg, #fed7aa 0%, #fef3c7 100%)',
                    color: 'white',
                    '&:hover': {
                      transform: 'scale(1.02)',
                      boxShadow: '0 12px 24px rgba(0,0,0,0.15)'
                    },
                    transition: 'all 0.3s ease'
                  }}>
                    <CardContent sx={{ textAlign: 'center', py: 4 }}>
                      <Typography gutterBottom sx={{ mb: 3, fontWeight: 600 }}>
                        Absenteeism Rate
                      </Typography>
                      <AnimatedCircularProgress
                        percentage={dashboardData.absenteeismRate}
                        color="#ff7043"
                        size={160}
                        strokeWidth={12}
                        delay={1200}
                      />
                    </CardContent>
                  </Card>
                </Grow>
              </Grid>
            </Grid>
          </Grid>

          {/* Right Column */}
          <Grid item xs={12} lg={3}>
            {/* Work Location Breakdown */}
            <Grow in timeout={1900}>
              <Card sx={{
                mb: 3,
                background: 'linear-gradient(135deg, #dbeafe 0%, #cffafe 100%)',
                color: 'white',
                '&:hover': {
                  transform: 'scale(1.02)',
                  boxShadow: '0 12px 24px rgba(0,0,0,0.15)'
                },
                transition: 'all 0.3s ease'
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography fontWeight="600" gutterBottom>
                    Work Location Breakdown
                  </Typography>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <AnimatedDonutChart
                      homePercentage={dashboardData.workLocationBreakdown.home}
                      officePercentage={dashboardData.workLocationBreakdown.office}
                      delay={1400}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 16, height: 16, bgcolor: '#f44336', borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>Home</Typography>
                      <Typography variant="body2" fontWeight="bold">
                        {dashboardData.workLocationBreakdown.home}%
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 12, height: 12, bgcolor: '#8b0000', borderRadius: '50%' }} />
                      <Typography variant="body2" color="text.secondary">Office</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {dashboardData.workLocationBreakdown.office}%
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grow>

            {/* Attendance by Department */}
            <Card
              sx={{
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                background: '#f0ede6',
                '&:hover': {
                  transform: 'translateY(-4px) scale(1.02)',
                  boxShadow: '0 12px 24px rgba(0,0,0,0.15), 0 8px 16px rgba(0,0,0,0.1)',
                  backgroundColor: 'rgba(66, 133, 244, 0.04)',
                  borderColor: 'rgba(66, 133, 244, 0.2)',
                  '& .card-title': {
                    color: '#4285f4',
                    transform: 'scale(1.05)',
                  },
                  '& .card-content': {
                    transform: 'scale(1.01)',
                  }
                },
                border: '1px solid transparent',
                overflow: 'hidden'
              }}
            >
              <CardContent
                sx={{ p: 2 }}
                className="card-content"
                style={{ transition: 'transform 0.3s ease' }}
              >
                <Typography
                  fontWeight="bold"
                  gutterBottom
                  className="card-title"
                  sx={{
                    transition: 'all 0.3s ease',
                    transformOrigin: 'left center'
                  }}
                >
                  Attendance by Department
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  {dashboardData.departmentAttendance.map((dept, index) => (
                    <AnimatedProgressBar
                      key={index}
                      department={dept.name}
                      percentage={dept.percentage}
                      delay={index * 200} // Stagger animation by 200ms for each department
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default Dashboard;