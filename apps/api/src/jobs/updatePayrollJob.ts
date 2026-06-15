import { parentPort } from 'worker_threads';
import moment from 'moment-timezone';
import SettingPayRoll from '@root/models/settingPayRoll';

(async () => {
  try {
    const today = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD');
    // 1) SELECT rows that have passed ClosingDate and not yet completed
    const rows = await SettingPayRoll.query()
      .modify('active')
      .where('PayrollStatus', '!=', 'Completed')
      .where('ClosingDate', '<', today)
      .select('PayRollUpdateId');

    if (rows.length > 0) {
      const ids = rows.map(r => r.PayRollUpdateId);

      // 2) UPDATE in a single query
      await SettingPayRoll.query()
        .context({ patch: true })
        .patch({ PayrollStatus: 'Completed' })
        .whereIn('PayRollUpdateId', ids);

      parentPort?.postMessage(`updated:${ids.length}`);
    } else {
      parentPort?.postMessage('no-op');
    }
  } catch (err) {
    console.error('updatePayrollJob failed:', err);
    parentPort?.postMessage('error');
  }
})();