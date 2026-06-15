import axios from 'axios';
import { Request } from 'express';

export const fetchLeaveType = async (req: Request, leaveTypeId: any, subLeaveTypeId?: any) => {
    try {
        const apiUrl = 'https://dev-apps.mmhe.com.my/myleave/api/users/leave-type/masters';

        const params = {
            leaveTypeId,
            ...(subLeaveTypeId ? { subLeaveTypeId } : {})
        };

        // Extract cookies from incoming request
        const cookies = req.headers.cookie || '';
        const sessionCookie = cookies.split('; ').find(row => row.startsWith("connect.sid="));
        
        if (!sessionCookie) {
            throw new Error("Session cookie not found");
        }

        console.log("Calling API with params:", params);

        const response = await axios.get(apiUrl, {
            params,
            headers: {
                'Cookie': sessionCookie,  // Dynamically passing the session cookie
                'Content-Type': 'application/json',
            },
            withCredentials: true, // Ensures cookies are sent
        });

        console.log("API Response:", response.data);
        return response.data.data;
    } catch (error: any) {
        console.error("Error fetching leave type data:", error.response?.data || error.message);
        throw new Error(error.response?.data?.message || "Failed to fetch leave type data.");
    }
};
