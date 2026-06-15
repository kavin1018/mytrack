import { CacheManager } from './cacheManager';
import Employee from '@root/models/employees';
import ExcludeStaff from '@root/models/excludeStaff';
import ExcludeGrade from '@root/models/excludeGrade';
import ExcludeGroup from '@root/models/excludeGroup';
import CostCentreNew from '@root/models/costCentresNew';
import DayStatus from '@root/models/dayStatus';
import { raw } from 'objection';

export class DatabaseOptimizer {
  // Optimized method to get all exclude data with caching
  static async getExcludeData() {
    // Try to get from cache first
    const cachedData = await CacheManager.getExcludeData();
    
    // If cache is empty or incomplete, fetch from database
    if (!cachedData.staff.length || !cachedData.grades.length || !cachedData.groups.length) {
      const [excludeStaffs, excludeGrades, excludeGroups] = await Promise.all([
        ExcludeStaff.query().select('EmployeeId').where('Status', 1),
        ExcludeGrade.query().select('Type').where('Status', 1),
        ExcludeGroup.query().select('Type').where('Status', 1)
      ]);

      const data = {
        staff: excludeStaffs,
        grades: excludeGrades,
        groups: excludeGroups
      };

      // Cache the results
      await CacheManager.setExcludeData(data);
      return data;
    }

    return cachedData;
  }

  // Optimized method to get employee data with caching
  static async getEmployeeData(employeeIds: number[]) {
    // Try to get from cache first
    const cachedEmployees = await CacheManager.getEmployees(employeeIds);
    const missingIds = employeeIds.filter(id => !cachedEmployees.has(id));

    if (missingIds.length === 0) {
      return cachedEmployees;
    }

    // Fetch missing employees from database
    const missingEmployees = await Employee.query()
      .select('EmployeeId', 'CostCentreCode', 'Department', 'Division', 'eGroup', 'eType', 'Grade')
      .whereIn('EmployeeId', missingIds);

    // Cache the new employees
    await CacheManager.setEmployees(missingEmployees);

    // Add to the result map
    missingEmployees.forEach(emp => {
      cachedEmployees.set(emp.EmployeeId, emp);
    });

    return cachedEmployees;
  }

  // Optimized method to get cost centre data with caching
  static async getCostCentreData(costCentreCode: string) {
    // Try to get from cache first
    const cached = await CacheManager.getCostCentre(costCentreCode);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const ccQuery = await CostCentreNew.query()
      .select('OldCostCentreCode', 'CostCentreCode', 'Description')
      .where('CostCentreCode', costCentreCode)
      .first();

    if (ccQuery) {
      // Cache the result
      await CacheManager.setCostCentre(costCentreCode, ccQuery);
    }

    return ccQuery;
  }

  // Batch employee filtering with optimized queries
  static async getFilteredEmployees(filters: {
    sapdCode?: string;
    costCentreCode?: string;
    eTypes?: string[];
    employeeIds?: string[];
  }) {
    let empQuery = Employee.query()
      .alias('e')
      .select(
        'e.EmployeeId',
        'e.CostCentreCode',
        'e.SAPDCode',
        'e.SAPDName as Division',
        'e.eGroup',
        'e.eType',
        'e.Grade',
        'e.DateJoin',
        'e.DateEnd',
        'e.sFTPActive',
        // Department = CostCentreCode - Description
        Employee.raw("CONCAT(cc.CostCentreCode, ' - ', cc.Description) as Department")
      )
      .leftJoin('CostCentreNew as cc', 'cc.OldCostCentreCode', 'e.CostCentreCode');

    if (filters.sapdCode) {
      empQuery = empQuery.where('e.SAPDCode', filters.sapdCode);
    }

    if (filters.costCentreCode) {
      // filter on current code directly; remove per-request lookup
      empQuery = empQuery.where('cc.CostCentreCode', filters.costCentreCode);
    }

    if (filters.eTypes?.length) {
      empQuery = empQuery.whereIn('e.eType', filters.eTypes);
    }

    if (filters.employeeIds?.length) {
      empQuery = empQuery.whereIn('e.EmployeeId', filters.employeeIds);
    }

    return empQuery;
  }

  // Optimized method to get day status data
  static async getDayStatusDeductionData(dayStatusId?: number) {
    const query = DayStatus.query()
      .modify('notDeleted')
      .select('DayStatusId');

    if (dayStatusId) {
      query.where('DayStatusId', dayStatusId);
    } else {
      query.where('IsSalaryDeduction', 1);
    }

    return await query;
  }

  // Connection pooling configuration helper
  static getConnectionPoolConfig() {
    return {
      // For Employee database (assuming it's the main database)
      employee: {
        min: 2,
        max: 10,
        acquireTimeoutMillis: 30000,
        createTimeoutMillis: 30000,
        destroyTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
        reapIntervalMillis: 1000,
        createRetryIntervalMillis: 200,
      },
      // For DailyTrack database (assuming it's a different server)
      dailyTrack: {
        min: 2,
        max: 10,
        acquireTimeoutMillis: 30000,
        createTimeoutMillis: 30000,
        destroyTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
        reapIntervalMillis: 1000,
        createRetryIntervalMillis: 200,
      }
    };
  }
}

// Database index recommendations
export const RECOMMENDED_INDEXES = {
  Employee: [
    'CREATE INDEX idx_employee_sapdcode ON Employee(SAPDCode)',
    'CREATE INDEX idx_employee_costcentre ON Employee(CostCentreCode)',
    'CREATE INDEX idx_employee_etype ON Employee(eType)',
    'CREATE INDEX idx_employee_grade ON Employee(Grade)',
    'CREATE INDEX idx_employee_egroup ON Employee(eGroup)',
    'CREATE INDEX idx_employee_composite ON Employee(eType, Grade, eGroup)'
  ],
  DailyTrack: [
    'CREATE INDEX idx_dailytrack_employee_date ON DailyTrack(EmployeeId, Date)',
    'CREATE INDEX idx_dailytrack_daystatus ON DailyTrack(DayStatusId)',
    'CREATE INDEX idx_dailytrack_deduction_status ON DailyTrack(DeductionStatus)',
    'CREATE INDEX idx_dailytrack_ostatus ON DailyTrack(OStatus)',
    'CREATE INDEX idx_dailytrack_tastatus ON DailyTrack(TAstatus)',
    'CREATE INDEX idx_dailytrack_date_range ON DailyTrack(Date)'
  ],
  ExcludeStaff: [
    'CREATE INDEX idx_exclude_staff_status ON ExcludeStaff(Status)'
  ],
  ExcludeGrade: [
    'CREATE INDEX idx_exclude_grade_status ON ExcludeGrade(Status)'
  ],
  ExcludeGroup: [
    'CREATE INDEX idx_exclude_group_status ON ExcludeGroup(Status)'
  ],
  DayStatus: [
    'CREATE INDEX idx_daystatus_salary_deduction ON DayStatus(IsSalaryDeduction)',
    'CREATE INDEX idx_daystatus_not_deleted ON DayStatus(IsDeleted)'
  ]
};
