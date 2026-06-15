import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";
import EmailTemplate from "../models/emailTemplate";
import Employee from "../models/employees";
import EmailLogger from "../models/emailLogger";
import { replaceTemplatePlaceholders } from "./helper";
import moment from "moment";
// import dotenv from 'dotenv';
// dotenv.config();


const credential = new ClientSecretCredential(process.env.TENANTID as string, process.env.CLIENTID as string, process.env.CLIENTSECRET as string);

const client = Client.initWithMiddleware({
    authProvider: {
        getAccessToken: async () => {
            const token = await credential.getToken('https://graph.microsoft.com/.default');
            return token?.token || '';
        }
    }
});

export const sendMail = async (toEmail: string, subject: string, body: string, contentType: string, attachments?: any[], ccEmails: string[] = []) => {
    const mail: any = {
        message: {
            subject: subject,
            body: {
                contentType: contentType, //"Text","HTML"
                content: body,
            },
            toRecipients: [
                {
                    emailAddress: {
                        address: toEmail,
                    },
                },
            ],
            ccRecipients: ccEmails.map(email => ({
                emailAddress: {
                    address: email
                }
            })),
            from: {
                emailAddress: {
                    address: process.env.EMAILFROM
                }
            },
        },
    };

    // Add attachments if provided
    if (attachments && attachments.length > 0) {
        console.log(`[sendMail] Adding ${attachments.length} attachment(s) to email`);
        mail.message.attachments = attachments.map(attachment => ({
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: attachment.name,
            contentBytes: attachment.content,
            contentType: attachment.contentType
        }));
        console.log(`[sendMail] Attachments added: ${attachments.map(a => a.name).join(', ')}`);
    }

    try {
        // Use the specific user's email instead of /me
        const isSent = await client.api(`/users/` + process.env.EMAILFROM + `/sendMail`).post(mail);
        console.log('Email sent successfully');
        if (isSent) {
            return true;
        } else {
            return false;
        }

    } catch (error) {
        console.error('Error sending email:', error);
        return error;
    }
};


export const triggerMail = async (template: string, employeeIds: any, templateData: any, ccEmails: string[] = []) => {
    try {

        const employeeId = employeeIds;
        console.log('employeeId', employeeId)

        const employee = await Employee.query().findById(employeeId);
        console.log('template', template)
        const emailTemplate = await EmailTemplate.query().where('TemplateName', template).where('ByMail', 1).first();
        console.log('emailTemplate', emailTemplate)
        if (employee) {
            if (emailTemplate) {
                // Get the template and replace placeholders with actual values
                const subjectContent = replaceTemplatePlaceholders(`[${process.env.APPNAME}] ${emailTemplate.Subject}`, templateData);
                const bodyContent = replaceTemplatePlaceholders(emailTemplate.BodyTemplate, templateData);

                // Extract attachments from templateData if present
                const attachments = templateData._attachments || undefined;

                if (attachments && attachments.length > 0) {
                    console.log(`[triggerMail] Processing ${attachments.length} attachment(s) for template: ${template}`);
                }

                // console.log(employee.EmployeeId)
                if (employee.Email) {
                    const emailInfo = await sendMail(employee.Email, subjectContent, bodyContent, 'HTML', attachments, ccEmails);
                    if (emailTemplate.ByInApp == 1) {
                        await logEmail(
                            employeeId,
                            process.env.EMAILFROM || '',
                            employee.Email,
                            template,
                            subjectContent,
                            bodyContent,
                            'Sent'
                        );
                    }
                } else {
                    console.warn(`Employee email for ID ${employeeId} is not configured. Email not sent.`);
                }
                return "Email_Sent";
            } else {
                return "Template_Not_Fount"
            }

        } else {
            return "Employee_Not_Fount"
        }

    } catch (error) {
        return error;
    }
};


export async function logEmail(
    employeeId: number,
    from: string,
    to: string,
    type: string,
    subject: string,
    body: string,
    status: string
): Promise<void> {
    try {
        const now = moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss');

        await EmailLogger.query().insert({
            EmployeeId: employeeId,
            FromEmail: from,
            ToEmail: to,
            EmailType: type,
            Subject: subject,
            Message: body,
            EmailStatus: status,
            SentAt: now,
        });
        console.log('Email log saved to database');
    } catch (error) {
        console.error('Failed to log email:', error);
    }
}