import moment from "moment";
import Delegation from "../models/delegation";
import serverConfig from '@root/config';
import CostCentreNew from "@root/models/costCentreNew";

export const getDelegationByEmployeeId = async (approverEmployeeId: number, referenceNo: string,employee:any) => {
    // const today = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD');
    // const today = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    const today = moment().utc().format('YYYY-MM-DD HH:mm:ss');
    
    const appId = serverConfig.DELEGATION_APP_ID;

    let delegation;
    if(referenceNo){
      delegation = await Delegation.query()
        .modify("active")
        .findOne((qb) => {
          qb.where("EmployeeId", approverEmployeeId)
            .where((qb2) => qb2.where("AppId", appId).orWhereNull("AppId"))
            .where("PeriodStartAt", "<=", today)
            .where("PeriodEndAt", ">=", today)
            .whereNull("CostAllocationName")
            .where("ReferenceNo",referenceNo);
        })
        .orderBy("Id", "DESC");
    }
  
    if(employee && !delegation){
      const cc = await CostCentreNew.query().where('OldCostCentreCode',employee.CostCentreCode).first();

      if(cc){
        delegation = await Delegation.query()
          .modify("active")
          .findOne((qb) => {
            qb.where("EmployeeId", approverEmployeeId)
              .where((qb2) => qb2.where("AppId", appId).orWhereNull("AppId"))
              .where("PeriodStartAt", "<=", today)
              .where("PeriodEndAt", ">=", today)
              .whereNull('ReferenceNo')
              .where("CostAllocationName", cc.CostCentreCode);
          })
          .orderBy("Id", "DESC");
      }else{
        console.log("no cost centre found:")
      }
     
    }
    if(!delegation){
      delegation = await Delegation.query()
        .modify("active")
        .findOne((qb) => {
          qb.where("EmployeeId", approverEmployeeId)
            .where((qb2) => qb2.where("AppId", appId).orWhereNull("AppId"))
            .where("PeriodStartAt", "<=", today)
            .where("PeriodEndAt", ">=", today)
            .whereNull('CostAllocationName')
            .whereNull('ReferenceNo');
        })
        .orderBy("Id", "DESC");
    
      
    
      
    }
     return delegation?delegation: null;
};


