import { frappeRequest, getAuthHeaders } from 'src/utils/csrf';
import { handleFrappeError } from 'src/utils/api-error-handler';

import { handleResponse } from './utils';

// ----------------------------------------------------------------------

export interface ProjectTaskRow {
  name?: string;
  task_title: string;
  weightage: number;
  assigned_to?: string;
  due_date?: string;
  status: 'Open' | 'Working' | 'Completed';
  linked_task?: string;
}

export type ProjectStatus = 'Open' | 'Ongoing' | 'On Hold' | 'Completed' | 'Cancelled';

export interface ProjectManagement {
  name: string;
  project_name: string;
  status?: ProjectStatus;
  input_source?: '' | 'Sales Order' | 'Won Tender';
  sales_order?: string;
  won_tender?: string;
  project_category?: string;
  client?: string;
  client_name: string;
  client_location?: string;
  client_contact_person?: string;
  order_value?: number;
  po_date?: string;
  project_start_date?: string;
  delivery_due_date?: string;
  project_duration?: string;
  duration_unit?: 'Months & Days' | 'Days' | 'Weeks' | 'Hours';
  bg_required?: 'Yes' | 'No';
  ld_applicable?: 'Yes' | 'No';
  special_clauses?: string;
  total_weightage?: number;
  project_tasks?: ProjectTaskRow[];
  creation?: string;
  modified?: string;
}

export interface FetchProjectManagementParams {
  page: number;
  page_size: number;
  search?: string;
  sort_by?: string;
  filters?: {
    client?: string;
    client_name?: string;
    project_category?: string;
    input_source?: string;
    status?: string;
    po_date_from?: string;
    po_date_to?: string;
    project_start_date?: string;
    delivery_due_date?: string;
    bg_required?: string;
    ld_applicable?: string;
  };
}

export async function fetchProjectManagements(
  params: FetchProjectManagementParams
): Promise<{ data: ProjectManagement[]; total: number }> {
  const filters: any[] = [];
  if (params.filters?.client && params.filters.client !== 'all') {
    if (params.filters.client_name && (!params.search || !params.search.trim())) {
      // Match either linked Contacts ID or typed client_name
    } else {
      filters.push(['Project Management', 'client', '=', params.filters.client]);
    }
  }
  if (params.filters?.project_category && params.filters.project_category !== 'all') {
    filters.push(['Project Management', 'project_category', '=', params.filters.project_category]);
  }
  if (params.filters?.input_source && params.filters.input_source !== 'all') {
    filters.push(['Project Management', 'input_source', '=', params.filters.input_source]);
  }
  if (params.filters?.status && params.filters.status !== 'all') {
    filters.push(['Project Management', 'status', '=', params.filters.status]);
  }
  if (params.filters?.po_date_from) {
    filters.push(['Project Management', 'po_date', '>=', params.filters.po_date_from]);
  }
  if (params.filters?.po_date_to) {
    filters.push(['Project Management', 'po_date', '<=', params.filters.po_date_to]);
  }
  if (params.filters?.project_start_date) {
    filters.push(['Project Management', 'project_start_date', '>=', params.filters.project_start_date]);
  }
  if (params.filters?.delivery_due_date) {
    filters.push(['Project Management', 'delivery_due_date', '<=', params.filters.delivery_due_date]);
  }
  if (params.filters?.bg_required && params.filters.bg_required !== 'all') {
    filters.push(['Project Management', 'bg_required', '=', params.filters.bg_required]);
  }
  if (params.filters?.ld_applicable && params.filters.ld_applicable !== 'all') {
    filters.push(['Project Management', 'ld_applicable', '=', params.filters.ld_applicable]);
  }

  const orFilters: any[] = [];
  if (params.filters?.client && params.filters.client !== 'all' && params.filters.client_name && (!params.search || !params.search.trim())) {
    orFilters.push(['Project Management', 'client', '=', params.filters.client]);
    orFilters.push(['Project Management', 'client_name', '=', params.filters.client_name]);
  }
  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    orFilters.push(['Project Management', 'project_name', 'like', q]);
    orFilters.push(['Project Management', 'client_name', 'like', q]);
    orFilters.push(['Project Management', 'client_location', 'like', q]);
    orFilters.push(['Project Management', 'sales_order', 'like', q]);
    orFilters.push(['Project Management', 'won_tender', 'like', q]);
  }

  let orderBy = 'modified desc';
  if (params.sort_by === 'modified_asc') orderBy = 'modified asc';
  else if (params.sort_by === 'delivery_due_date_asc') orderBy = 'delivery_due_date asc';
  else if (params.sort_by === 'order_value_desc') orderBy = 'order_value desc';

  const query = new URLSearchParams({
    doctype: 'Project Management',
    fields: JSON.stringify([
      'name',
      'project_name',
      'project_category',
      'status',
      'input_source',
      'sales_order',
      'won_tender',
      'client',
      'client_name',
      'client_location',
      'client_contact_person',
      'order_value',
      'po_date',
      'project_start_date',
      'delivery_due_date',
      'project_duration',
      'duration_unit',
      'bg_required',
      'ld_applicable',
      'total_weightage',
      'creation',
      'modified',
    ]),
    filters: JSON.stringify(filters),
    limit_start: String((params.page - 1) * params.page_size),
    limit_page_length: String(params.page_size),
    order_by: orderBy,
  });

  if (orFilters.length > 0) {
    query.set('or_filters', JSON.stringify(orFilters));
  }

  const countQuery = new URLSearchParams({
    doctype: 'Project Management',
    filters: JSON.stringify(filters),
  });

  const [listRes, countRes] = await Promise.all([
    frappeRequest(`/api/method/frappe.client.get_list?${query.toString()}`),
    frappeRequest(`/api/method/frappe.client.get_count?${countQuery.toString()}`),
  ]);

  const listData = await handleResponse(listRes);
  const countData = await handleResponse(countRes);

  return {
    data: listData.message || [],
    total: typeof countData.message === 'number' ? countData.message : (listData.message || []).length,
  };
}

export async function getProjectManagement(name: string): Promise<ProjectManagement> {
  const res = await frappeRequest(
    `/api/method/frappe.client.get?doctype=Project%20Management&name=${encodeURIComponent(name)}`
  );
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to fetch project'));
  }
  return (await res.json()).message;
}

export async function createProjectManagement(data: Partial<ProjectManagement>): Promise<ProjectManagement> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.insert', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doc: {
        doctype: 'Project Management',
        ...data,
      },
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to create project'));
  }
  return (await res.json()).message;
}

export async function updateProjectManagement(
  name: string,
  data: Partial<ProjectManagement>
): Promise<ProjectManagement> {
  const headers = await getAuthHeaders();
  const existing = await getProjectManagement(name);
  const res = await frappeRequest('/api/method/frappe.client.save', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doc: {
        ...existing,
        ...data,
        doctype: 'Project Management',
        name,
      },
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to update project'));
  }
  return (await res.json()).message;
}

export async function deleteProjectManagement(name: string): Promise<void> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.delete', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doctype: 'Project Management',
      name,
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to delete project'));
  }
}

export async function fetchWonTenders(): Promise<
  Array<{
    name: string;
    tender_number: string;
    department_name: string;
    city?: string;
    state?: string;
    submitted_price?: number;
  }>
> {
  const query = new URLSearchParams({
    doctype: 'Tender',
    fields: JSON.stringify(['name', 'tender_number', 'department_name', 'city', 'state', 'submitted_price']),
    filters: JSON.stringify([['Tender', 'status', '=', 'Won']]),
    limit_page_length: '200',
    order_by: 'modified desc',
  });
  const res = await frappeRequest(`/api/method/frappe.client.get_list?${query.toString()}`);
  const data = await handleResponse(res);
  return data.message || [];
}
