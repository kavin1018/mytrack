import { getLoginEmployeeId } from '../utils/helper';
import { BaseModel1 } from '../db';
import moment from 'moment-timezone';
import LeaveTrack from './leaveTrack';
import TravelTrack from './travelTrack';
import SettingPayRoll from './settingPayRoll';
import Employee from './employees';
import IncompleteStatus from './IncompleteStatus';

export default class DailyTrack extends BaseModel1 {
  static get tableName(): string {
    return 'DailyTrack';
  }

  static get idColumn(): string {
    return 'DailyTrackId';
  }

  static get modifiers() {
    return {
      active(query: any) {
        query.where('Status', 1);
      },
      notDeleted(query: any) {
        query.whereNot('Status', 1);
      }
    };
  }

  // Primary key
  DailyTrackId!: number;
  EmployeeId!: number;
  Name!: string;
  Date!: string;
  Day!: string;
  ShiftTimeIn!: number;
  ShiftTimeOut!: number;
  Shift!: string;
  Group!: string;
  TrackTimeIn!: number;
  TrackTimeOut!: number;
  TrackStatus!: string;
  UpdateTimeIn!: number;
  UpdateTimeOut!: number;
  Reason!: string;
  Justification!: string;
  TAStatus!: string;
  IsCompleted!: number;
  IsEnableReason!: number;
  IsEnableAttachment!: number;
  IsEnableJustification!: number;
  IsEnableTimeIn!: number;
  IsEnableTimeOut!: number;
  TrackedWorkingHours!: number;
  ScheduledWorkingHours!: number;
  CreatedBy?: number;
  ModifiedBy?: number;
  CreatedDate?: string;
  ModifiedDate?: string;
  DeductionDate?: string | null;
  DeductionSalaryMonth?: string;
  DeductionStatus!: string;
  PaybackStatus!: string;
  PaybackDate?: string | null;
  PaybackSalaryMonth?: string;
  IsSalaryDeduction!: number;
  Status?: number;
  CreatedMonth?: string;
  UpdatedMonth?: string;
  OutDate?: string;
  TravelId!: number;
  TravelTypeId!: number;
  LeaveId!: number;
  LeaveTypeId!: number;
  FileInfoId?: string;
  ReferenceNo?: string;
  DayStatusId!: number;
  TrackDayStatusId!: number;
  sFTPActive!: number;
  eType!: string;
  StaffType!: number;
  SAPDCode!: string;
  SAPDName!: string;
  CostCentreCode!: string;
  Grade!: string;
  IsUpdated!: number;
  IsReEntry!: number;
  IsOvernightRestDay!: number;
  OvernightTimeIn?: string;
  OvernightTimeOut?: string;
  SubmissionId!: number;
  ApprovedDate?: string;
  ApprovalStatusCode?: number;
  PayrollPeriodId!: number;
  DeductedPayrollPeriodId!: number;
  PaybackPayrollPeriodId!: number;

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        // Primary key
        DailyTrackId: { type: 'integer' },
        EmployeeId: { type: 'integer' },
        Name: { type: 'string' },
        Date: { type: 'string' },
        Day: { type: 'string' },
        ShiftTimeIn: { type: 'number' },
        ShiftTimeOut: { type: 'number' },
        Shift: { type: 'string' },
        Group: { type: 'string' },
        TrackTimeIn: { type: 'number' },
        TrackTimeOut: { type: 'number' },
        TrackStatus: { type: 'string' },
        UpdateTimeIn: { type: 'number' },
        UpdateTimeOut: { type: 'number' },
        Reason: { type: 'string' },
        Justification: { type: 'string' },
        TAStatus: { type: 'string' },
        IsCompleted: { type: 'integer' },
        IsEnableReason: { type: 'number' },
        IsEnableAttachment: { type: 'number' },
        IsEnableJustification: { type: 'number' },
        IsEnableTimeIn: { type: 'number' },
        IsEnableTimeOut: { type: 'number' },
        TrackedWorkingHours: { type: 'number' },
        ScheduledWorkingHours: { type: 'number' },
        CreatedBy: { type: 'number' },
        ModifiedBy: { type: 'number' },
        CreatedDate: { type: 'string' },
        ModifiedDate: { type: 'string' },
        DeductionDate: { type: ['string', 'null'] },
        DeductionSalaryMonth: { type: 'string' },
        DeductionStatus: { type: 'string' },
        PaybackStatus: { type: 'string' },
        PaybackDate: { type: ['string', 'null'] },
        PaybackSalaryMonth: { type: 'string' },
        IsSalaryDeduction: { type: 'integer' },
        CreatedMonth: { type: 'string' },
        UpdatedMonth: { type: 'string' },
        Status: { type: 'integer' },
        OutDate: { type: 'string' },
        FileInfoId: { type: 'string' },
        TravelId: { type: 'integer' },
        TravelTypeId: { type: 'integer' },
        LeaveId: { type: 'integer' },
        LeaveTypeId: { type: 'integer' },
        ReferenceNo: { type: 'string' },
        DayStatusId: { type: 'integer' },
        TrackDayStatusId: { type: 'integer' },
        sFTPActive: { type: 'integer' },
        eType: { type: 'string' },
        StaffType: { type: 'integer' },
        SAPDCode: { type: 'string' },
        SAPDName: { type: 'string' },
        CostCentreCode: { type: 'string' },
        Grade: { type: 'string' },
        IsUpdated: { type: 'integer' },
        IsReEntry: { type: 'integer' },
        IsOvernightRestDay: { type: 'integer' },
        OvernightTimeIn: { type: ['string', 'null'] },
        OvernightTimeOut: { type: ['string', 'null'] },
        SubmissionId: { type: 'integer' },
        ApprovedDate: { type: 'string' },
        PayrollPeriodId: { type: 'integer' },
        DeductedPayrollPeriodId: { type: 'integer' },
        PaybackPayrollPeriodId: { type: 'integer' },
        ApprovalStatusCode: { type: 'integer' },
      }
    };
  }

  static relationMappings = {
    Employee: {
      relation: BaseModel1.BelongsToOneRelation,
      modelClass: Employee,
      join: {
        from: 'DailyTrack.EmployeeId',
        to: 'Employee.EmployeeId',
      }
    },
    PayrollPeriod: {
      relation: BaseModel1.BelongsToOneRelation,
      modelClass: SettingPayRoll,
      join: {
        from: 'DailyTrack.PayrollPeriodId',
        to: 'SettingPayRoll.PayRollUpdateId',
      }
    },
    DeductedPayrollPeriod: {
      relation: BaseModel1.BelongsToOneRelation,
      modelClass: SettingPayRoll,
      join: {
        from: 'DailyTrack.DeductedPayrollPeriodId',
        to: 'SettingPayRoll.PayRollUpdateId',
      }
    },
    PaybackPayrollPeriod: {
      relation: BaseModel1.BelongsToOneRelation,
      modelClass: SettingPayRoll,
      join: {
        from: 'DailyTrack.PaybackPayrollPeriodId',
        to: 'SettingPayRoll.PayRollUpdateId',
      }
    },
    LeaveTrack: {
      relation: BaseModel1.HasManyRelation,
      modelClass: LeaveTrack,
      join: {
        from: 'DailyTrack.DailyTrackId',
        to: 'LeaveTrack.DailyTrackId',
      },
      filter: (query: any) => query.where('status', 1),
    },
    TravelTrack: {
      relation: BaseModel1.HasManyRelation,
      modelClass: TravelTrack,
      join: {
        from: 'DailyTrack.DailyTrackId',
        to: 'TravelTrack.DailyTrackId',
      },
      filter: (query: any) => query.where('status', 1),
    },
    LeaveTrackApproved: {
      relation: BaseModel1.HasManyRelation,
      modelClass: LeaveTrack,
      join: {
        from: 'DailyTrack.DailyTrackId',
        to: 'LeaveTrack.DailyTrackId',
      },
      modify: (query: any) => {
        query.where('ApprovalStatus', 'Approved');
      }
    },
    LeaveTrackPending: {
      relation: BaseModel1.HasManyRelation,
      modelClass: LeaveTrack,
      join: {
        from: 'DailyTrack.DailyTrackId',
        to: 'LeaveTrack.DailyTrackId',
      },
      modify: (query: any) => {
        query.where('ApprovalStatus', 'Pending');
      }
    },
    IncompleteStatus: {
      relation: BaseModel1.HasOneRelation,
      modelClass: IncompleteStatus,
      join: {
        from: 'DailyTrack.IncompleteStatusId',
        to: 'SettingIncompleteStatus.IncompleteStatusId',
      },
    },
  };
}