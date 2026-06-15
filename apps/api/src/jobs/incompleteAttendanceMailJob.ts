import { parentPort } from 'worker_threads';
import moment from 'moment-timezone';
import Employee from '../models/employees';
import Approver from '../models/approvers';
import axios from 'axios';
import DailyTrack from '@root/models/dailyTrack';
import ExcludeStaff from '@root/models/excludeStaff';
import ExcludeGrade from '@root/models/excludeGrade';
import ExcludeGroup from '@root/models/excludeGroup';
import { getEmployeeById } from '@root/utils/getEmployeebyId';
import { getCurrentApprovers } from '@root/utils/getApprover';
import { LastWeekIncompleteAttendanceNotification } from '@root/utils/sendNotification';


(async () => {
    console.log('Update Current Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));
    try {
        const BATCH_SIZE = 100;
        let offset = 0;

        // const lastWeekStart = moment().subtract(1, 'weeks').startOf('week').format('YYYY-MM-DD');
        // const lastWeekEnd = moment().subtract(1, 'weeks').endOf('week').format('YYYY-MM-DD');
        const lastWeekStart = moment().tz('Asia/Kuala_Lumpur').subtract(6, 'days').format('YYYY-MM-DD');
        const lastWeekEnd = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD');

        console.log('lastWeekStart', lastWeekStart);
        console.log('lastWeekEnd', lastWeekEnd);

        // ─── Fetch exclude lists upfront (Staff by EmployeeId, Grade/Group by Type) ───
        const [excludeStaffs, excludeGrades, excludeGroups] = await Promise.all([
            ExcludeStaff.query().select('EmployeeId').where('Status', 1),
            ExcludeGrade.query().select('Type').where('Status', 1),
            ExcludeGroup.query().select('Type').where('Status', 1),
        ]);

        const excludeStaffIds: number[] = excludeStaffs.map((e: any) => e.EmployeeId);
        const excludeGradeTypes: string[] = excludeGrades.map((e: any) => e.Type).filter(Boolean);
        const excludeGroupTypes: string[] = excludeGroups.map((e: any) => e.Type).filter(Boolean);

        console.log('excludeStaffIds', excludeStaffIds);
        console.log('excludeGradeTypes', excludeGradeTypes);
        console.log('excludeGroupTypes', excludeGroupTypes);

        const lastWeekIncompleteDailyTracks = await DailyTrack.query()
            .modify('active')
            .select('DayStatusId', 'EmployeeId')
            .count('* as total')
            .where('DayStatusId', 1)
            .whereBetween('Date', [lastWeekStart, lastWeekEnd])
            // Exclude by Staff
            .modify((qb) => {
                if (excludeStaffIds.length > 0) {
                    qb.whereNotIn('EmployeeId', excludeStaffIds);
                }
            })
            .groupBy('DayStatusId', 'EmployeeId')
            .havingRaw('COUNT(*) >= ?', [2]);

        console.log('lastWeekIncompleteDailyTracks.length', lastWeekIncompleteDailyTracks.length);
        if (lastWeekIncompleteDailyTracks.length > 0) {
            for (const lastWeekIncompleteDailyTrack of lastWeekIncompleteDailyTracks) {

                const employeeId = lastWeekIncompleteDailyTrack.EmployeeId;

                const dailyTracks = await DailyTrack.query().modify('active')
                    .select(
                        'EmployeeId',
                        'Name',
                        'Date',
                        'Day',
                        'DayStatusId',
                        'TrackDayStatusId',
                        'Grade',
                        'Group',
                    )
                    .where('EmployeeId', employeeId)
                    .where('DayStatusId', 1)
                    .whereBetween('Date', [lastWeekStart, lastWeekEnd])
                    // Exclude by Grade
                    .modify((qb) => {
                        if (excludeGradeTypes.length > 0) {
                            qb.whereNotIn('Grade', excludeGradeTypes);
                        }
                    })
                    // Exclude by Group
                    .modify((qb) => {
                        if (excludeGroupTypes.length > 0) {
                            qb.whereNotIn('Group', excludeGroupTypes);
                        }
                    });

                console.log('dailyTracks.length', dailyTracks.length);

                if (dailyTracks.length > 0) {
                    let tableData = [];
                    let tableHtml = `
                        <div style="overflow-x: auto; margin: 10px 0; max-width: 100%;">
                            <table border="1" cellspacing="0" style="border-collapse: collapse; min-width: 600px; width: 100%; font-size: 14px;">
                                <thead>
                                    <tr style="background-color: #f2f2f2;">
                                        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">ID</th>
                                        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Name</th>
                                        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Date</th>
                                        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Day</th>
                                        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Status</th>
                                    </tr>
                                </thead>
                                <tbody>`;
                    for (const dailyTrack of dailyTracks) {
                        const rowData = {
                            "EmployeeId": dailyTrack.EmployeeId,
                            "Name": dailyTrack.Name,
                            "Date": dailyTrack.Date,
                            "Day": dailyTrack.Day,
                            "DayStatusId": dailyTrack.DayStatusId,
                            "TrackDayStatusId": dailyTrack.TrackDayStatusId,
                        };
                        tableData.push(rowData);
                        tableHtml += `
                            <tr>
                                <td style="padding: 8px; border: 1px solid #ddd;">${dailyTrack.EmployeeId}</td>
                                <td style="padding: 8px; border: 1px solid #ddd;">${dailyTrack.Name}</td>
                                <td style="padding: 8px; border: 1px solid #ddd;">${moment(dailyTrack.Date).format('DD/MM/YYYY')}</td>
                                <td style="padding: 8px; border: 1px solid #ddd;">${dailyTrack.Day || 'N/A'}</td>
                                <td style="padding: 8px; border: 1px solid #ddd;">${dailyTrack.TrackStatus || 'N/A'}</td>
                            </tr>`;
                    }
                    tableHtml += `
                                </tbody>
                            </table>
                        </div>`;
                    let ccEmail = "";
                    try {
                        const approverRecord = await Approver.query().where('EmployeeId', employeeId).first();
                        if (approverRecord) {
                            let approverEmployeeId = 0;
                            if (approverRecord.ApproverEmployeeIds) {
                                const approverIds = approverRecord.ApproverEmployeeIds.split(',').map(id => id.trim()).filter(Boolean);
                                if (approverIds.length === 1) {
                                    approverEmployeeId = Number(approverIds[0]);
                                } else if (approverIds.length === 2) {
                                    approverEmployeeId = Number(approverIds[1]);
                                } else if (approverIds.length === 3) {
                                    approverEmployeeId = Number(approverIds[2]);
                                }
                            } else if (approverRecord.ApproverEmployeeId) {
                                approverEmployeeId = approverRecord.ApproverEmployeeId;
                            }

                            if (approverEmployeeId > 0) {
                                const approverEmployee = await getEmployeeById(approverEmployeeId);
                                if (approverEmployee && !Array.isArray(approverEmployee) && approverEmployee.Email) {
                                    ccEmail = approverEmployee.Email;
                                }
                            }
                        }
                    } catch (err) {
                        console.error('Error fetching approver for CC:', err);
                    }

                    const templateData = {
                        "EmployeeId": employeeId,
                        "TableData": tableData,
                        "tableHtml": tableHtml,
                        "employeeName": dailyTracks[0]?.Name,
                        "startDate": moment(lastWeekStart).format('DD/MM/YYYY'),
                        "endDate": moment(lastWeekEnd).format('DD/MM/YYYY'),
                        // ...(ccEmail ? { "ccEmail": ccEmail } : {})
                    };
                    await LastWeekIncompleteAttendanceNotification(templateData);

                    // const approvers = await getCurrentApprovers(employeeId);
                    // if(approvers){
                    //     let approver:any
                    //     if(approvers.length == 1){
                    //         approver = approvers[0];
                    //     }else if(approvers.length == 2){
                    //         approver = approvers[1];
                    //     }else if(approvers.length == 3){
                    //         approver = approvers[2];
                    //     }else{
                    //         approver = {};
                    //     }
                    //     const approverEmployeeId = approver ? approver.employeeId:0;



                    // }
                }
            }
        } else {
            console.log("No Data found");
        }

        console.log('Update Current Job Completed at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));


    } catch (error) {
        console.error('Error running cron job:', error);
        parentPort?.postMessage('error');
    }

})();
