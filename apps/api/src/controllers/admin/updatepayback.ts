import { Request, Response, NextFunction } from 'express';
import {
  successResponse,
  errorResponse,
  getResponse,
} from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import {
  fetchAndFormatRecords,
  getLoginEmployeeId,
  pageSortHelper,
  searchAcrossAllKeys,
} from '@utils/helper';
import { dpStaffTypeKeyArray, dpStaffTypes, leaveCategories, sortSettingUpdatedeductionCols, sortSettingUpdatePaybackCols } from '@constants';
import { getEmployeeById } from '@utils/getEmployeebyId';
import DailyTrack from '@root/models/dailyTrack';
import Employee from '@root/models/employees';
import CostCentreNew from '@root/models/costCentresNew';
import CodeDetail from '@root/models/codeDetails';
import moment from 'moment-timezone';
import { DatabaseOptimizer } from '@root/utils/databaseOptimizer';
import { getPayrollPeriod } from '@root/services/payrollPeriodService';

interface UpdatedeductionData {
  [key: string]: any;
}
type EmployeeWithJoins = Employee & {
  Division?: string;
  Department?: string;
};

class UpdatedeductionController {

  public async getUpdatepayback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let sapdCodes: string[] = [];
      if (req.query.sapdName) {
        const sapdName = req.query.sapdName.toString();
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);

        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));


      }
      const {
        keyword,
        employeeIds,
        costCentreCode,
        eTypes,
        staffTypes,
        StartDate,
        EndDate,
        PayrollStartDate,
        PayrollEndDate,
        dayStatusId,
        IsExcludePOR,
        PaybackStatus,
        payrollPeriodId,
        isCompleted
      } = req.query;

      const { pageNumber, perPage, offset, sortColumn, sortOrder } =
        pageSortHelper(req.query, sortSettingUpdatePaybackCols);

      // Relation loading can be toggled to reduce load
      const includeRelations = String((req.query as any).includeRelations || 'true') === 'true';

      // OPTIMIZATION 1: Use optimized database operations with caching
      const excludeData = await DatabaseOptimizer.getExcludeData();


      // Process exclude data efficiently
      const excludeIds = excludeData.staff.map(es => es.EmployeeId);
      const excludeGradeNames = excludeData.grades
        .map(eg => eg.Type)
        .filter((name): name is string => typeof name === 'string' && name.length > 0);


      const excludeGroupNames = excludeData.groups
        .map(eg => eg.Type)
        .filter((name): name is string => typeof name === 'string' && name.length > 0);




      // Parse primitive filters once
      const staffTypeList = staffTypes ? UpdatedeductionController.parseArrayFilter(staffTypes) : [];
      const employeeIdList = employeeIds ? UpdatedeductionController.parseArrayFilter(employeeIds) : [];

      // Remove excluded employee IDs from the list
      const filteredEmployeeIdList = employeeIdList.filter(id => !excludeIds.includes(Number(id)));


      // console.log('excludeIds.length',excludeIds.length);


      // // If caller explicitly filtered to 0 employees, return early
      // if (filteredEmployeeIdList.length === 0 && Array.isArray(employeeIds) && (employeeIds as unknown as any[]).length === 0) {
      //   res.status(StatusCodes.OK).json(
      //     successResponse(
      //       SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
      //       [],
      //       StatusCodes.OK
      //     ));
      //   return;
      // }
      // OPTIMIZATION 5: Build main query with all filters - removed expensive join
      let query = DailyTrack.query()
        .select(
          'DailyTrack.DailyTrackId',
          'DailyTrack.EmployeeId',
          'DailyTrack.Name',
          'DailyTrack.Group',
          'DailyTrack.Grade',
          'DailyTrack.Date',
          'DailyTrack.Day',
          'DailyTrack.DayStatusId',
          'DailyTrack.Reason',
          'DailyTrack.TAStatus',
          'DailyTrack.IsCompleted',
          'DailyTrack.Shift',
          'DailyTrack.DeductionStatus',
          'DailyTrack.DeductionSalaryMonth',
          'DailyTrack.DeductionDate',
          'DailyTrack.CreatedBy',
          'DailyTrack.ModifiedBy',
          'DailyTrack.CreatedDate',
          'DailyTrack.ModifiedDate',
          'DailyTrack.CostCentreCode as CostCentreCode',
          'DailyTrack.CostCentreName as CostCentreName',
          'DailyTrack.SAPDName as Division',
          'DailyTrack.eType',
          'DailyTrack.StaffType',
          'DailyTrack.SAPDCode',
          'DailyTrack.PaybackStatus',
          'DailyTrack.PaybackSalaryMonth',
          'DailyTrack.PaybackDate',
          'DailyTrack.SubmissionId',
          'DailyTrack.TrackStatus',
          'DailyTrack.DeductedPayrollPeriodId',
          'DailyTrack.PaybackPayrollPeriodId',
          'DailyTrack.ReferenceNo',
          'DailyTrack.IncompleteStatusId',
        )
        .where('DailyTrack.Status', 1)
        .where('DailyTrack.DeductionStatus', 'Deducted')


        .where(function () {
          this.where('DailyTrack.TAStatus', 'Approved')
            .orWhereExists(DailyTrack.relatedQuery('LeaveTrack').where('ApprovalStatus', 'Approved'))
            .orWhereExists(DailyTrack.relatedQuery('TravelTrack').where('ApprovalStatus', 'Approved'));
        });
      // query = query.where(function() {
      //       this.where('DailyTrack.TAstatus', 'Approved')
      // .orWhere(function(){
      //   this.withGraphFetched('[LeaveTrack, TravelTrack, PaybackPayrollPeriod]')
      //     .modifyGraph('LeaveTrack', builder => {
      //       builder.where('ApprovalStatus','Approved');
      //     })
      //     .modifyGraph('TravelTrack', builder => {
      //       builder.where('ApprovalStatus','Approved');
      //     });
      // })
      // })


      // // .orderBy(sortColumn, sortOrder);
      query = query.withGraphFetched('[LeaveTrack, TravelTrack, PaybackPayrollPeriod, DeductedPayrollPeriod, IncompleteStatus]')
        .modifyGraph('LeaveTrack', builder => {
          builder.where('ApprovalStatus', 'Approved');
        })
        .modifyGraph('TravelTrack', builder => {
          builder.where('ApprovalStatus', 'Approved');
        });


      // Push base filters on DailyTrack columns directly
      if (isCompleted) {
        query = query.where('DailyTrack.IsCompleted', Number(isCompleted));
      }
      if (sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', sapdCodes);

      if (costCentreCode) {
        query = query.where('DailyTrack.CostCentreCode', String(costCentreCode));
      }
      if (staffTypeList.length > 0) {
        query = query.whereIn('DailyTrack.StaffType', staffTypeList);
      } else {
        query = query.whereIn('DailyTrack.StaffType', dpStaffTypeKeyArray);
      }
      if (filteredEmployeeIdList.length > 0) {
        query = query.whereIn('DailyTrack.EmployeeId', filteredEmployeeIdList);
      }

      if (StartDate && EndDate) {
        query = query.whereBetween('DailyTrack.Date', [StartDate as string, EndDate as string]);
      }
      else if (PayrollStartDate && PayrollEndDate) {
        query = query.whereBetween('DailyTrack.Date', [PayrollStartDate as string, PayrollEndDate as string]);
      }
      // else {
      //   // Enforce a default rolling 30-day window to avoid scanning the entire table
      //   const end = moment().format('YYYY-MM-DD');
      //   const start = moment().subtract(30, 'days').format('YYYY-MM-DD');
      //   query = query.whereBetween('DailyTrack.Date', [start, end]);
      // }

      // if(excludeGradeNames){
      //   query = query.whereNotIn('DailyTrack.Grade',excludeGradeNames)
      // }

      // if(excludeGroupNames){
      //   query = query.whereNotIn('DailyTrack.Group',excludeGroupNames)
      // }

      // Exclude employees and day statuses using set-based filters
      // if (excludeIds.length > 0) {
      //   query = query.whereNotIn('DailyTrack.EmployeeId', excludeIds);
      // }

      if (PaybackStatus) {
        query = query.where('DailyTrack.PaybackStatus', PaybackStatus as string);
      }

      if (payrollPeriodId) {
        query = query.where('DailyTrack.PaybackPayrollPeriodId', Number(payrollPeriodId));
      }


      // Combined day status filtering in one query
      if (dayStatusId) {
        // If specific dayStatusId is provided, use it directly
        // query = query.where('DailyTrack.DayStatusId', Number(dayStatusId));

        query = query.where(build => {
          build.where('DailyTrack.DayStatusId', Number(dayStatusId))
            .orWhere('DailyTrack.TrackDayStatusId', Number(dayStatusId))
        })
      } else {
        // If no specific dayStatusId, apply exclusion logic
        let excludedDayIds = IsExcludePOR ? [8, 9, 10] : [];
        if (excludedDayIds.length > 0) {
          query = query.whereNotIn('DailyTrack.DayStatusId', excludedDayIds);
        }
      }

      // Order by indexed columns for stable results
      query = query.orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);


      const total = await query.clone().resultSize();
      const records = await query.offset(offset).limit(perPage);
      // console.log('records',records);
      // Early return for empty page
      if (!records.length) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
            [],
            StatusCodes.OK,

          ));
        return;
      }

      const staffTypesInfo: any = dpStaffTypes;
      // OPTIMIZATION 6: Batch employee data enrichment (no more N+1 queries)
      const enrichedData = records.map((row: any) => ({
        DailyTrackId: row.DailyTrackId,
        EmployeeId: row.EmployeeId,
        Name: row.Name,
        CostCentreCode: row.CostCentreCode || '',
        Department: row.CostCentreCode + ' - ' + row.CostCentreName || '', // Use CostCentreCode directly instead of expensive join
        Division: row.Division || '',
        Group: row.Group || '',
        EType: row.eType || '',
        StaffType: row.StaffType || '',
        StaffTypeName: (row.StaffType) ? staffTypesInfo[row.StaffType] : '',
        Grade: row.Grade || '',
        Date: row.Date || '',
        Day: row.Day || '',
        DayStatusId: row.DayStatusId || '',
        Reason: (row.Reason || '').trim(),
        TrackStatus: row.TrackStatus || '',
        TAstatus: row.TAStatus || '',
        IsCompleted: row.IsCompleted || 0,
        DeductionStatus: row.DeductionStatus || 'Pending',
        Shift: (row.Shift || '').trim(),
        DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
        DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : 0,
        DeductionDate: row.DeductionDate || '',
        CreatedBy: row.CreatedBy,
        ModifiedBy: row.ModifiedBy,
        CreatedDate: row.CreatedDate || '',
        ModifiedDate: row.ModifiedDate || '',
        SubmissionId: row.SubmissionId || '',
        LeaveTrack: row.LeaveTrack || '',
        TravelTrack: row.TravelTrack || '',
        PaybackStatus: row.PaybackStatus || 'Pending',
        PaybackSalaryMonth: row.PaybackSalaryMonth?.trim() || '',
        PaybackDate: row.PaybackDate || '',
        PaybackPayrollPeriodId: row.PaybackPayrollPeriodId || 0,
        PaybackPayrollPeriod: row.PaybackPayrollPeriod || {},
        DeductedPayrollPeriod: row.DeductedPayrollPeriod || {},
        DeductedPayrollPeriodId: row.DeductedPayrollPeriodId || 0,
        ReferenceNumber: row.ReferenceNo || '',
        IncompleteStatusId: row.IncompleteStatusId || 0,
        IncompleteStatusReason: (row.IncompleteStatusId) ? row.IncompleteStatus.Reason : '',
      }));

      res.status(StatusCodes.OK).json(getResponse(
        SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
        enrichedData,
        StatusCodes.OK,
        pageNumber,
        perPage,
        total,
        keyword,
        sortColumn,
        sortOrder
      ));

    } catch (error) {
      console.error('Error in getUpdatededuction:', error);
      next(error);
    }
  }

  public async getUpdatepaybackById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res
          .status(StatusCodes.INVALID_PARAMS)
          .json(
            errorResponse(
              ERROR_MESSAGES.PAYBACK.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.INVALID_PARAMS
            )
          );
        return;
      }

    } catch (error) {
      next(error);
    }
  }

  public async updateUpdatepayback(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const idsParam = req.body.Ids;

      // Validate IDs presence
      if (!idsParam) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              ERROR_MESSAGES.PAYBACK.REQUIRED_ID,
              ERROR_MESSAGES.REQUIRED,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Parse and validate IDs
      const ids = idsParam
        .split(',')
        .map((id: string) => Number(id.trim()))
        .filter((id: number) => !isNaN(id));

      if (ids.length === 0) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              ERROR_MESSAGES.PAYBACK.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const payrollPeriod = await getPayrollPeriod(req, res);
      const payrollPeriodId = payrollPeriod ? payrollPeriod.PayRollUpdateId : 0;


      if (!payrollPeriodId) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              "Payroll Period is Required to set",
              ERROR_MESSAGES.REQUIRED,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }



      // Get current timestamp
      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');
      const currentUserId = getLoginEmployeeId(res);

      // Prepare update data for DailyTrack
      const updateData = {
        PaybackStatus: 'Paid',
        PaybackSalaryMonth: moment().format('MM'),
        PaybackDate: now,
        ModifiedDate: now,
        PaybackPayrollPeriodId: payrollPeriodId,
        // ModifiedBy: currentUserId,
      };

      const updatedPaybacks = [];

      for (const id of ids) {
        const updated = await DailyTrack.query()
          .context({ user: res, patch: true })
          .patchAndFetchById(id, updateData);

        if (updated) {
          updatedPaybacks.push(updated);
          console.log('Updated DailyTrack:', updated);
        }
      }

      if (updatedPaybacks.length === 0) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.PAYBACK.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.PAYBACK.UPDATED,
            updatedPaybacks,
            StatusCodes.OK
          )
        );
      return;
    } catch (error) {
      next(error);
    }
  }

  // Helper method to parse array filters
  private static parseArrayFilter(value: any): string[] {
    if (typeof value === 'string') {
      return value.split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0);
    } else if (Array.isArray(value)) {
      return value.map(item => item.toString().trim())
        .filter(item => item.length > 0);
    }
    return [];
  }
}
export default new UpdatedeductionController();
