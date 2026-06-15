import Bree from 'bree';
import path from 'path';


const isDevelopment = process.env.CRON_ENV === 'local';

// Configure Bree
const bree = new Bree({
  jobs: [
    // {
    //   name: 'assignApproverJob', // Name of the job      
    //   path: path.join(__dirname, 'jobs', `assignApproverJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   // interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   cron: '0 6 * * *',
    // },
    // {
    //   name: 'exploreDeductionDailyJob', // Name of the job      
    //   path: path.join(__dirname, 'jobs', `exploreDeductionDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   // cron: '0 9 * * *',
    //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    // },
    //  {
    //   name: 'explorePaybackDailyJob', // Name of the job
    //   path: path.join(__dirname, 'jobs', `explorePaybackDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   interval: '1m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   // cron: '0 9 * * *',
    //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time
    // },
    // {
    //   name: 'createActiveDailyJob', // Name of the job      
    //   path: path.join(__dirname, 'jobs', `createActiveDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   interval: '2m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   // cron: '0 9 * * *',
    //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    // },
    // {
    //   name: 'createInActiveDailyJob', // Name of the job      
    //   path: path.join(__dirname, 'jobs', `createInActiveDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   // cron: '0 9 * * *',
    //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    // },
    // {
    //   name: 'createPublicHolidayJob', // Name of the job      
    //   path: path.join(__dirname, 'jobs', `createPublicHolidayJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
    //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
    //   // cron: '0 9 * * *',
    //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    // },
    {
      name: 'migrationJob', // Name of the job      
      path: path.join(__dirname, 'jobs', `migrationJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
      // interval: '2m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
      cron: '30 0 * * *', //ust daily at 00:30am *myt at 08:30am
      // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time
      closeWorkerAfterMs: 10800000, // 3 hours

    },
    {
      name: 'updatePayrollJob', // Name of the job      
      path: path.join(__dirname, 'jobs', `updatePayrollJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
      //interval: '10m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
      cron: '0 7 * * *',
      //tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time
    },
    {
      name: 'delegationJob', // Name of the job      
      path: path.join(__dirname, 'jobs', `delegationJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
      interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
      // cron: '0 8 * * *',
    },
    {
      name: 'incompleteAttendanceMailJob', // Name of the job      
      path: path.join(__dirname, 'jobs', `incompleteAttendanceMailJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
      // interval: '2m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
      cron: '0 8 * * 5', // Runs every Friday at 8:00 AM      
      // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    },

    {
      name: 'incompleteApprovalMailJob', // Name of the job      
      path: path.join(__dirname, 'jobs', `incompleteApprovalMailJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
      // interval: '2m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
      cron: '30 0 * * *', //ust daily at 01:30pm *myt at 09:30am
      // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

    },

  ],
  root: false, // Disable the default job directory since we're using custom paths
  outputWorkerMetadata: true, // Output worker metadata for debugging
});

if (!isDevelopment) {
  bree.start(); // Start Bree

  // Log events
  bree.on('worker created', (name) => {
    console.log(`Worker for job "${name}" created`);
  });

  bree.on('worker message', (name, message) => {
    console.log(`Worker for job "${name}" sent message:`, message);
  });

  bree.on('worker error', (name, error) => {
    console.error(`Worker for job "${name}" encountered an error:`, error);
  });

  bree.on('worker exit', (name, code) => {
    console.log(`Worker for job "${name}" exited with code ${code}`);
  });

}
// // to test in local
// import Bree from 'bree';
// import path from 'path';
// const isLocalCronDisabled = process.env.CRON_ENV === 'local';
// // Only migrationJob scheduled (same list for production and UAT).
// const isUatCronTest =
//   process.env.CRON_ENV === 'production' || process.env.CRON_ENV === 'uat';
// // When running via esbuild-register in local, this file is loaded as .ts.
// // When running compiled build in server, this file is .js.
// const useTsJobs = __filename.endsWith('.ts');
// const getJobPath = (jobName: string) =>
//   path.join(__dirname, 'jobs', `${jobName}.${useTsJobs ? 'ts' : 'js'}`);
// // npm run dev loads src as .ts: run migration once on startup (bree.run), not every 2m.
// const runMigrationOnceOnStartup = useTsJobs;
// const migrationJob = {
//   name: 'migrationJob',
//   path: getJobPath('migrationJob'),
//   ...(!runMigrationOnceOnStartup && { interval: '2m' }),
// };

// const jobs = isUatCronTest
//   ? [migrationJob] // production + uat: migration only
//   : [
//     migrationJob,
//     {
//       name: 'updatePayrollJob',
//       path: getJobPath('updatePayrollJob'),
//       //interval: '10m',
//       cron: '0 7 * * *',
//     },
//     {
//       name: 'delegationJob',
//       path: getJobPath('delegationJob'),
//       interval: '2m',
//     },
//     {
//       name: 'incompleteAttendanceMailJob',
//       path: getJobPath('incompleteAttendanceMailJob'),
//       interval: '2m',
//       // cron: '0 8 * * 5',
//     },
//     {
//       name: 'incompleteApprovalMailJob',
//       path: getJobPath('incompleteApprovalMailJob'),
//       // interval: '2m',
//       cron: '30 0 * * *',
//     },
//   ];

// // Configure Bree
// const bree = new Bree({
//   jobs: [
//     // {
//     //   name: 'assignApproverJob', // Name of the job      
//     //   path: path.join(__dirname, 'jobs', `assignApproverJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   // interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   cron: '0 6 * * *',
//     // },
//     // {
//     //   name: 'exploreDeductionDailyJob', // Name of the job      
//     //   path: path.join(__dirname, 'jobs', `exploreDeductionDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   // cron: '0 9 * * *',
//     //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

//     // },
//     //  {
//     //   name: 'explorePaybackDailyJob', // Name of the job
//     //   path: path.join(__dirname, 'jobs', `explorePaybackDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   interval: '1m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   // cron: '0 9 * * *',
//     //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time
//     // },
//     // {
//     //   name: 'createActiveDailyJob', // Name of the job      
//     //   path: path.join(__dirname, 'jobs', `createActiveDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   interval: '2m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   // cron: '0 9 * * *',
//     //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

//     // },
//     // {
//     //   name: 'createInActiveDailyJob', // Name of the job      
//     //   path: path.join(__dirname, 'jobs', `createInActiveDailyJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   // cron: '0 9 * * *',
//     //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

//     // },
//     // {
//     //   name: 'createPublicHolidayJob', // Name of the job      
//     //   path: path.join(__dirname, 'jobs', `createPublicHolidayJob.${isDevelopment ? 'ts' : 'js'}`), // Path to the job
//     //   interval: '5m', // Run every minute //cron: '*/5 * * * *', // Equivalent to '5m'
//     //   // cron: '0 9 * * *',
//     //   // tz: 'Asia/Kuala_Lumpur', // Add this line for Malaysian time

//     // },
//     ...jobs,

//   ],
//   root: false, // Disable the default job directory since we're using custom paths
//   outputWorkerMetadata: true, // Output worker metadata for debugging
// });

// if (!isLocalCronDisabled) {
//   bree.on('worker created', (name) => {
//     console.log(`Worker for job "${name}" created`);
//   });

//   bree.on('worker message', (name, message) => {
//     console.log(`Worker for job "${name}" sent message:`, message);
//   });

//   bree.on('worker error', (name, error) => {
//     console.error(`Worker for job "${name}" encountered an error:`, error);
//   });

//   bree.on('worker exit', (name, code) => {
//     console.log(`Worker for job "${name}" exited with code ${code}`);
//   });

//   void (async () => {
//     await bree.start();
//     if (runMigrationOnceOnStartup) {
//       console.log('Source run (e.g. npm run dev): running migrationJob once on startup');
//       await bree.run('migrationJob');
//     }
//   })();
// }