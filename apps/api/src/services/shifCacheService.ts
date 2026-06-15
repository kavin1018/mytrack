import ShiftChild from "@root/models/shiftChild";
import moment from "moment";

const shiftCache = new Map<string, any>();

const getShiftData = async (shiftCode:string, date:string) => {
  return await ShiftChild.query()
    .select('SHIFT_CODE', 'TIMEIN', 'TIMEOUT', 'WRK_HRS')
    .where('SHIFT_CODE', shiftCode)
    .where('SHIFT_DAY', String(moment(date).isoWeekday()))
    .first();
};

export async function getShiftCached(shift: string, date: string) {
  const key = `${shift}_${date}`;
  if (!shiftCache.has(key)) {
    shiftCache.set(key, await getShiftData(shift, date));
  }
  return shiftCache.get(key);
}