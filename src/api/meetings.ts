import { frappeRequest, getAuthHeaders } from 'src/utils/csrf';
import { handleFrappeError } from 'src/utils/api-error-handler';

import { handleResponse } from './utils';

export interface Meeting {
    name: string;
    title: string;
    meet_for: string;
    lead_name?: string;
    contact_name?: string;
    accounts_name?: string;
    enter_id?: string;
    from: string;
    to?: string;
    outgoing_call_status: string;
    meeting_type?: string;
    meeting_owner?: string;
    completed_meet_status?: string;
    meeting_venue?: string;
    location?: string;
    completed_meet_notes?: string;
    enable_reminder?: number;
    remind_before_minutes?: number;
    host?: string;
    participants?: { user: string }[];
    meeting_notes?: { name?: string; title: string; description: string }[];
}


export async function fetchMeetings(start?: string, end?: string): Promise<Meeting[]> {
    const filters: any[] = [];
    if (start && end) {
        filters.push(["Meeting", "from", "between", [start, end]]);
    }

    const query = new URLSearchParams({
        doctype: "Meeting",
        fields: JSON.stringify([
            "name",
            "title",
            "meet_for",
            "lead_name",
            "contact_name",
            "accounts_name",
            "enter_id",
            "from",
            "to",
            "outgoing_call_status",
            "meeting_type",
            "meeting_owner",
            "completed_meet_status",
            "meeting_venue",
            "location",
            "completed_meet_notes",
            "enable_reminder",
            "remind_before_minutes",
            "host",
            "participants"
        ]),
        filters: JSON.stringify(filters),
        limit_page_length: "1000",
        order_by: "`from` asc"
    });

    const res = await frappeRequest(
        `/api/method/frappe.client.get_list?${query.toString()}`
    );

    const data = await handleResponse(res);
    return data.message;
}

export async function createMeeting(data: Partial<Meeting>): Promise<void> {
    const headers = await getAuthHeaders();

    const res = await frappeRequest(`/api/method/frappe.client.insert`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            doc: {
                doctype: "Meeting",
                ...data
            }
        })
    });

    if (!res.ok) {
        const json = await res.json();
        throw new Error(handleFrappeError(json, "Failed to create meeting"));
    }
}

export async function updateMeeting(name: string, data: Partial<Meeting>): Promise<void> {
    const headers = await getAuthHeaders();

    const res = await frappeRequest(`/api/method/frappe.client.set_value`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            doctype: "Meeting",
            name,
            fieldname: data
        })
    });

    if (!res.ok) {
        const json = await res.json();
        throw new Error(handleFrappeError(json, "Failed to update meeting"));
    }
}

export async function deleteMeeting(name: string): Promise<void> {
    const headers = await getAuthHeaders();

    const res = await frappeRequest(`/api/method/company.company.crm_api.force_delete_doc`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            doctype: "Meeting",
            name
        })
    });

    if (!res.ok) {
        const json = await res.json();
        throw new Error(handleFrappeError(json, "Failed to delete meeting"));
    }
}

export async function getMeetingPermissions() {
    const res = await frappeRequest("/api/method/company.company.frontend_api.get_doc_permissions?doctype=Meeting");

    if (!res.ok) {
        return { read: false, write: false, delete: false };
    }

    const data = await res.json();
    return data.message || { read: false, write: false, delete: false };
}

export async function getMeeting(name: string) {
    const res = await frappeRequest(`/api/method/frappe.client.get?doctype=Meeting&name=${name}`);

    if (!res.ok) {
        throw new Error("Failed to fetch meeting details");
    }

    return (await res.json()).message;
}
