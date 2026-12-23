import { frappeRequest } from 'src/utils/csrf';
import { handleFrappeError } from 'src/utils/api-error-handler';

export interface ProbationReviewItem {
  name: string;
  review_month: number;
  review_date: string;
  reviewer?: string;
  performance_rating: string;
  review_outcome: string;
  warning_issued: number;
  warning_remarks?: string;
  remarks?: string;
}

export interface EmployeeProbationDetails {
  settings: {
    default_probation_months: number;
    max_probation_warnings: number;
  };
  employee: {
    name: string;
    employee_name: string;
    date_of_joining: string | null;
    skip_probation: number;
    probation_status: 'In Probation' | 'Probation OK' | 'Probation Not OK';
    probation_end_date: string | null;
    probation_confirmed_date: string | null;
    warning_count: number;
    status: string;
    email: string;
  };
  reviews: ProbationReviewItem[];
}

export async function fetchEmployeeProbationDetails(employee: string): Promise<EmployeeProbationDetails> {
  const res = await frappeRequest(
    `/api/method/company.company.frontend_api.get_employee_probation_details?employee=${encodeURIComponent(employee)}`
  );
  if (!res.ok) {
    const err = await res.json();
    throw new Error(handleFrappeError(err, 'Failed to fetch probation details'));
  }
  const data = await res.json();
  return data.message;
}

export async function saveProbationReview(payload: {
  employee: string;
  review_month: number;
  review_date?: string;
  performance_rating: string;
  review_outcome: string;
  warning_issued: number;
  warning_remarks?: string;
  remarks?: string;
}) {
  const res = await frappeRequest('/api/method/company.company.frontend_api.save_probation_review', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(handleFrappeError(err, 'Failed to save probation review'));
  }
  const data = await res.json();
  return data.message;
}

export async function confirmProbationOk(payload: {
  employee: string;
  send_mail: number;
  email_template?: string;
  custom_subject?: string;
}) {
  const res = await frappeRequest('/api/method/company.company.frontend_api.confirm_probation_ok', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(handleFrappeError(err, 'Failed to confirm probation'));
  }
  const data = await res.json();
  return data.message;
}

export async function markProbationNotOkAndExit(payload: {
  employee: string;
  new_status: 'Left' | 'Terminated';
  relieving_date?: string;
}) {
  const res = await frappeRequest('/api/method/company.company.frontend_api.mark_probation_not_ok_and_exit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(handleFrappeError(err, 'Failed to update employee status'));
  }
  const data = await res.json();
  return data.message;
}

export async function fetchEmailTemplates(): Promise<Array<{ name: string; subject?: string }>> {
  const res = await frappeRequest(
    '/api/method/frappe.client.get_list?doctype=Email Template&fields=["name","subject"]&limit_page_length=100'
  );
  if (!res.ok) return [];
  const data = await res.json();
  return data.message || [];
}
