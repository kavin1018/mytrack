// import Handlebars from 'handlebars';
import EmailTemplate from '@models/emailTemplate';
import { sendMail, triggerMail } from '../utils/email';  // Adjust the path based on your folder structure
import { Request, Response, NextFunction  } from 'express';
import { replaceTemplatePlaceholders } from '../utils/helper';


class EmailController {

    public async testEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // const { toEmail }= req.body.toEmail;

            // console.log('toEmail',toEmail)
            // Fetch the email template asynchronously
            // const emailTemplate = await EmailTemplate.query().findById(req.body.templateId);

            // if (!emailTemplate) {
                // throw new Error("Email template not found");
            // }

            const toEmail = 'jyothibv10@gmail.com';
            // const toEmail = req.body.to;
            const subject = "Test Subject";
            // const subject = emailTemplate.Subject;

            // Compile the template
            // const template = Handlebars.compile(emailTemplate.BodyTemplate);

            // Render the template with the provided data
            // const body = template(req.body.templateData);
            // const body = emailTemplate.BodyTemplate;

            // Get the template and replace placeholders with actual values
            // const bodyContent = replaceTemplatePlaceholders(body, req.body.templateData);
            const bodyContent = 'Body content';

            // Call the sendMail function
            const isSent = await sendMail(toEmail, subject, bodyContent, 'HTML');

            if(isSent){
                    res.status(200).json({
                        message: 'Email sent successfully',
                    });
            }else{
                res.status(404).json({
                        message: 'Error sending mail',
                    });
            }
            
        } catch (error) {
            next(error);
        }
    }
}

export default new EmailController();