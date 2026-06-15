import { PayrollOption } from '@api/admin/updateDeduction';

export const findMatchingPayrollPeriod = (deductionMonth: string, deductionYear: string, payrollOptions: PayrollOption[]) => {
  if (!deductionMonth || !deductionYear) return null;
  
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  let targetMonth: number;
  
  // First try to parse as month number (1-12)
  const monthNumber = parseInt(deductionMonth.trim());
  if (!isNaN(monthNumber) && monthNumber >= 1 && monthNumber <= 12) {
    targetMonth = monthNumber;
  } else {
    // If not a number, try to find by month name
    const monthIndex = monthNames.findIndex(month => 
      month.toLowerCase() === deductionMonth.trim().toLowerCase()
    );
    
    if (monthIndex === -1) return null;
    targetMonth = monthIndex + 1; // Convert to 1-12
  }
  
  const targetYear = parseInt(deductionYear);
  
  return payrollOptions.find(payroll => {
    try {
      // Parse DateFrom (DD/MM/YYYY format)
      const [dayFrom, monthFrom, yearFrom] = payroll.DateFrom.split('/').map(Number);
      const [dayTo, monthTo, yearTo] = payroll.DateTo.split('/').map(Number);
      
      // Check if the target month/year falls within this payroll period
      const targetDate = new Date(targetYear, targetMonth - 1, 1);
      const fromDate = new Date(yearFrom as number, monthFrom as number - 1, dayFrom);
      const toDate = new Date(yearTo as number, monthTo as number - 1, dayTo);
      
      return targetDate >= fromDate && targetDate <= toDate;
    } catch (error) {
      console.warn('Error parsing payroll dates:', error);
      return false;
    }
  });
};
