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
import { IncompleteApprovalNotification } from '@root/utils/sendNotification';
import Todo from '@root/models/todos';
import { parentPort } from 'worker_threads';

// Helper function to create action buttons (kept for backward compatibility)
// Returns HTML for either active or disabled button
const renderEmailActionButton = (
    todoId: number,
    status: "Approved" | "Rejected",
    currentStatus: string
) => {
    // Already approved or rejected → disable both buttons
    const disabled = currentStatus !== "Pending";

    if (disabled) {
        return `
            <span style="
                background-color: #cccccc;
                color: #666666;
                padding: 8px 12px;
                border-radius: 4px;
                font-size: 14px;
                display: inline-block;
                cursor: not-allowed;
            ">
                ${currentStatus}
            </span>
        `;
    }

    // Active clickable button
    return `
        <a href="https://tst-apps.mmhe.com.my/mytrack/api/users/todos/update-status-email?id=${todoId}&ApprovalStatus=${status}"
           style="
           margin-left:3px;
               background-color: ${status === "Approved" ? "#4CAF50" : "#f44336"};
               color: white;
               padding: 8px 12px;
               text-decoration: none;
               border-radius: 4px;
               font-size: 14px;
               cursor: pointer;
               display: inline-block;
           ">
            ${status === "Approved" ? "Approve" : "Reject"}
        </a>
    `;
};

(async () => {
    console.log('Update Current Job started at:', moment().tz('Asia/Kuala_Lumpur').format('DD/MM/YYYY HH:mm:ss'));
    try {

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

        const incompleteTodos = await Todo.query()
            .distinct('ApproverEmployeeId')
            .modify('active')
            .where('ApprovalStatus', 'Pending')
            // Exclude by Staff (requestor's EmployeeId)
            .modify((qb) => {
                if (excludeStaffIds.length > 0) {
                    qb.whereNotIn('Todo.EmployeeId', excludeStaffIds);
                }
            })
            // Exclude by Grade and Group — join Employee table
            .modify((qb) => {
                if (excludeGradeTypes.length > 0 || excludeGroupTypes.length > 0) {
                    qb.leftJoin('Employee', 'Employee.EmployeeId', 'Todo.EmployeeId');
                    if (excludeGradeTypes.length > 0) {
                        qb.whereNotIn('Employee.Grade', excludeGradeTypes);
                    }
                    if (excludeGroupTypes.length > 0) {
                        qb.whereNotIn('Employee.eGroup', excludeGroupTypes);
                    }
                }
            });

        for (const incompleteTodo of incompleteTodos) {
            const pendingDatas = await Todo.query()
                .modify('active')
                .withGraphFetched('[DailyTrack]')
                .where('ApprovalStatus', 'Pending')
                .where('ApproverEmployeeId', incompleteTodo.ApproverEmployeeId)
                // Exclude by Staff (requestor's EmployeeId)
                .modify((qb) => {
                    if (excludeStaffIds.length > 0) {
                        qb.whereNotIn('Todo.EmployeeId', excludeStaffIds);
                    }
                })
                // Exclude by Grade and Group — join Employee table
                .modify((qb) => {
                    if (excludeGradeTypes.length > 0 || excludeGroupTypes.length > 0) {
                        qb.leftJoin('Employee', 'Employee.EmployeeId', 'Todo.EmployeeId');
                        if (excludeGradeTypes.length > 0) {
                            qb.whereNotIn('Employee.Grade', excludeGradeTypes);
                        }
                        if (excludeGroupTypes.length > 0) {
                            qb.whereNotIn('Employee.eGroup', excludeGroupTypes);
                        }
                    }
                });
            if (pendingDatas.length > 0) {
                const approver = await getEmployeeById(incompleteTodo.ApproverEmployeeId);

                let tableHtml = `
                            <div style="margin: 10px 0; max-width: 100%;">
                                <table border="1" cellspacing="0" style="border-collapse: collapse; width: 100%; font-size: 14px; border: 1px solid #ddd;">
                                    <thead>
                                        <tr>
                                            <th style="padding: 10px; border: 1px solid #ddd; background-color: #f5f5f5; text-align: left;">ReferenceNo</th>
                                            <th style="padding: 10px; border: 1px solid #ddd; background-color: #f5f5f5; text-align: left;">Requester Name</th>
                                            <th style="padding: 10px; border: 1px solid #ddd; background-color: #f5f5f5; text-align: left;">Submitted By</th>
                                            <th style="padding: 10px; border: 1px solid #ddd; background-color: #f5f5f5; text-align: left;">View Details</th>
                                            <th style="padding: 10px; border: 1px solid #ddd; background-color: #f5f5f5; text-align: left;">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>`;

                // Add table rows for each piece of information
                const addTableRow = (referenceNo: string, requesterName: string, submittedBy: string, detailsLink: string, actions: string) => {
                    tableHtml += `
                                <tr>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${referenceNo}</td>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${requesterName}</td>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${submittedBy}</td>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${detailsLink}</td>
                                    <td style="padding: 10px; border: 1px solid #ddd;">${actions}</td>
                                </tr>`;
                };

                const handleStatusUpdate = async (id: number, status: string) => {
                    console.log(`Updating status for request ${id} to ${status}`);
                    try {
                        const baseUrl = 'https://tst-apps.mmhe.com.my/mytrack/api/users/todos/update-status-email';

                        const response = await axios.get(`${baseUrl}?id=${id}&ApprovalStatus=${status}`, {
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        });

                        const result = response.data;

                        if (response.status === 200) {
                            console.log(`Successfully ${status.toLowerCase()} the request!`);
                        } else {
                            throw new Error(result.message || 'Failed to update status');
                        }
                    } catch (error) {
                        console.error('Error:', error);
                        console.error(`Error: ${(error as any).message || 'Failed to update status. Please try again.'}`);
                    }
                };
                // Function to add action buttons row
                const addActionButtons = (todoId: number, approvalStatus: string) => {
                    return `
        <div style="display: flex; gap: 10px;">
            ${renderEmailActionButton(todoId, "Approved", approvalStatus)}
            ${renderEmailActionButton(todoId, "Rejected", approvalStatus)}
        </div>`;
                };
                const addLink = (text: string, url: string) => {
                    return `<a href="${url}" style="color: #0066cc; text-decoration: none;">${text}</a>`;
                };

                // Add data rows - adjust these based on your actual data structure
                for (const pendingData of pendingDatas) {
                    const employee = await getEmployeeById(pendingData.EmployeeId);
                    const requestorData = await getEmployeeById(pendingData.RequestBy);

                    // Add view details link
                    const detailsUrl = `https://tst-apps.mmhe.com.my/mytrack/user/todolist/view?TodoId=${pendingData.TodoId || ''}`;
                    const detailsLink = addLink('Click to view details', detailsUrl);

                    // Get action buttons HTML
                    const actionsHtml = addActionButtons(pendingData.TodoId, pendingData.ApprovalStatus);

                    // Add horizontal row
                    addTableRow(
                        pendingData.ReferenceNo || 'N/A',
                        employee?.Name || 'N/A',
                        `${requestorData?.EmployeeId || ''} ${requestorData?.Name || ''}`.trim(),
                        detailsLink,
                        actionsHtml
                    );
                }

                tableHtml += `
                                    </tbody>
                                </table>
                            </div>`;
                const templateData = {
                    "ApproverEmployeeId": approver.EmployeeId,
                    "ApproverName": approver.Name,
                    "EmployeeId": approver.EmployeeId,
                    "TableData": tableHtml,
                    "tableHtml": tableHtml,
                    "ActionButtons": '' // Buttons are now in the table
                }
                console.log('template', templateData)
                await IncompleteApprovalNotification(templateData);


            }

        }



    } catch (error) {
        console.error('Error running cron job:', error);
        parentPort?.postMessage('error');
    }

})();