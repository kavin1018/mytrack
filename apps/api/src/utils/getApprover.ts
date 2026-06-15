import Approver from '@root/models/approvers';
import axios from 'axios';
import { getEmployeeById } from './getEmployeebyId';

// Utility function to fetch the URL from env
const getSAPUrl = (): string => {
  const url = process.env.AZURE_WEBSITE_SAP || '';
  if (!url) throw new Error("DLL URL not found");
  return url;
};


// Utility to build payload for the external API call
const buildPayload = (id: number) => ({
  clsApps: process.env.CLSAPPS || 'IPC_A',
  clsDBValue1: process.env.CLSDBVALUE1 || "",
  clsDBValue2: process.env.CLSDBVALUE2 || "",
  clsChargeTo: process.env.CLSCHARGETO || "Overhead",
  clsChargeCC: process.env.CLSCHARGECC || "ABF",
  clsJobNo: process.env.CLSJOBNO || "",
  clsStaffID: id,
  clsDiscipline: process.env.CLSDISCIPLINE || "",
  cSpecificApps: process.env.CSPECIFICAPPS || "",
  clsNValue2: process.env.CLSNVALUE2 || "",
  myActiveCon: process.env.MYACTIVECON || "SQLEAPPS",
  myActiveConV: process.env.MYACTIVECONV || "MHB01VSQLP08",
});

// Utility to handle approver logic
const handleApprovers = (approvers: any[]): any[] => {
  const validApprovers = approvers.filter(approver => approver.employeeId);
  if (validApprovers.length === 0) {
    throw new Error('No valid approver found');
  }
  return validApprovers.slice(0, 2); // Return first two valid approvers if necessary
};






export const getCurrentApprovers = async (id: number): Promise<any> => {
  if (isNaN(id)) {
    throw new Error("Invalid Id");
  }
  // console.log('sasdas',id)
  try {
    const approvers = await Approver.query()
      .where('EmployeeId', id).first();



    const superiorInfo: any[] = [];
    // console.log('approvers',approvers)
    if (approvers) {

      const strApproverEmployeeIds = approvers.ApproverEmployeeIds;

      const arrApproverEmployeeIds = strApproverEmployeeIds.split(',');
      // console.log('arrApproverEmployeeIds',arrApproverEmployeeIds)
      for (const approver of arrApproverEmployeeIds) {
        const approverData = await getEmployeeById(Number(approver));
        if (approverData) {
          const approver = {
            name: approverData.Name,
            email: approverData.Email,
            NTAccount: approverData.NTAccount,
            employeeId: `${approverData.EmployeeId}`,
            guid: approverData.Guid,
            role: approverData.Designation,
          };
          superiorInfo.push(approver);
        }
      }

      // Filter out any potentially empty objects
      const filteredSuperiorInfo = superiorInfo.filter((obj: any) => {
        return Object.values(obj).every(value => value !== undefined && value !== "undefined");
      });

      return filteredSuperiorInfo;

    }
    const url = getSAPUrl();
    const data = buildPayload(id);
    const response = await axios.post(url, data);

    const check_response = response.data.approvers ? response.data.approvers : [];
    const superiors = handleApprovers(check_response);

    try {

      return superiors;

    } catch (error) {
      return error;
    }
  } catch (error) {
    return error;
  }
}
