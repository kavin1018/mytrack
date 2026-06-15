
import SettingPayRoll from "@root/models/settingPayRoll";
import Submission from "@root/models/submissions";
import { getLoginEmployeeId } from "@root/utils/helper";
import moment from "moment";

export const getPayrollPeriod = async (req: any,res: any ) => {
    const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');
    try {
        const payrollPeriod = await SettingPayRoll.query()
                                  .modify('active')
                                  .where('DateFrom','<',now)
                                  .where('DateTo','>',now)
                                  .where('PayrollStatus','ongoing')//Ongoing only
                                  .first();
        return payrollPeriod;
    } catch (error) {
      throw new Error('No Ongoing Payroll Period');
    }
  };
