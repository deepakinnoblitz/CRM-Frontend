import { frappeRequest, getAuthHeaders } from 'src/utils/csrf';
import { handleFrappeError } from 'src/utils/api-error-handler';

import { handleResponse } from './utils';

// ----------------------------------------------------------------------

export interface Tender {
  name: string;
  tender_number: string;
  portal: string;
  department_name: string;
  description?: string;
  city?: string;
  state?: string;
  submitted_price?: number;
  published_date?: string;
  due_date?: string;
  submitted_date?: string;
  result_date?: string;
  status: 'To submit' | 'Submitted' | 'Won' | 'Lost' | 'Disqualified';
  stage: 'Pre-bid meeting' | 'Clarification' | 'Reverse auction' | 'Won' | 'Lost' | 'Disqualified';
  disqualification_reason?: string;
  clarification_raised?: number;
  comments?: string;
  creation?: string;
  modified?: string;
}

export interface TenderSource {
  name: string;
  source_name: string;
  status: 'Active' | 'Inactive';
  modified?: string;
}

export interface FetchTendersParams {
  page: number;
  page_size: number;
  search?: string;
  sort_by?: string;
  filters?: {
    status?: string;
    stage?: string;
    portal?: string;
  };
}

export async function fetchTenders(params: FetchTendersParams): Promise<{ data: Tender[]; total: number }> {
  const filters: any[] = [];
  if (params.filters?.status && params.filters.status !== 'all') {
    filters.push(['Tender', 'status', '=', params.filters.status]);
  }
  if (params.filters?.stage && params.filters.stage !== 'all') {
    filters.push(['Tender', 'stage', '=', params.filters.stage]);
  }
  if (params.filters?.portal && params.filters.portal !== 'all') {
    filters.push(['Tender', 'portal', '=', params.filters.portal]);
  }

  const orFilters: any[] = [];
  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    orFilters.push(['Tender', 'tender_number', 'like', q]);
    orFilters.push(['Tender', 'department_name', 'like', q]);
    orFilters.push(['Tender', 'portal', 'like', q]);
    orFilters.push(['Tender', 'city', 'like', q]);
    orFilters.push(['Tender', 'state', 'like', q]);
  }

  let orderBy = 'modified desc';
  if (params.sort_by === 'modified_asc') orderBy = 'modified asc';
  else if (params.sort_by === 'due_date_asc') orderBy = 'due_date asc';
  else if (params.sort_by === 'due_date_desc') orderBy = 'due_date desc';
  else if (params.sort_by === 'price_desc') orderBy = 'submitted_price desc';

  const query = new URLSearchParams({
    doctype: 'Tender',
    fields: JSON.stringify([
      'name',
      'tender_number',
      'portal',
      'department_name',
      'description',
      'city',
      'state',
      'submitted_price',
      'published_date',
      'due_date',
      'submitted_date',
      'result_date',
      'status',
      'stage',
      'disqualification_reason',
      'clarification_raised',
      'comments',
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
    doctype: 'Tender',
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

export async function getTender(name: string): Promise<Tender> {
  const res = await frappeRequest(`/api/method/frappe.client.get?doctype=Tender&name=${encodeURIComponent(name)}`);
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to fetch tender'));
  }
  return (await res.json()).message;
}

export async function createTender(data: Partial<Tender>): Promise<Tender> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.insert', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doc: {
        doctype: 'Tender',
        ...data,
      },
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to create tender'));
  }
  return (await res.json()).message;
}

export async function updateTender(name: string, data: Partial<Tender>): Promise<Tender> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.set_value', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doctype: 'Tender',
      name,
      fieldname: data,
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to update tender'));
  }
  return (await res.json()).message;
}

export async function deleteTender(name: string): Promise<void> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/company.company.crm_api.force_delete_doc', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doctype: 'Tender',
      name,
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to delete tender'));
  }
}

export async function fetchTenderSources(activeOnly = false): Promise<TenderSource[]> {
  const filters: any[] = activeOnly ? [['Tender Source', 'status', '=', 'Active']] : [];
  const query = new URLSearchParams({
    doctype: 'Tender Source',
    fields: JSON.stringify(['name', 'source_name', 'status', 'modified']),
    filters: JSON.stringify(filters),
    limit_page_length: '200',
    order_by: 'modified desc',
  });
  const res = await frappeRequest(`/api/method/frappe.client.get_list?${query.toString()}`);
  const data = await handleResponse(res);
  return data.message || [];
}

export async function createTenderSource(data: Partial<TenderSource>): Promise<TenderSource> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.insert', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doc: {
        doctype: 'Tender Source',
        ...data,
      },
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to create tender source'));
  }
  return (await res.json()).message;
}

export async function updateTenderSource(name: string, data: Partial<TenderSource>): Promise<TenderSource> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/frappe.client.set_value', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doctype: 'Tender Source',
      name,
      fieldname: data,
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to update tender source'));
  }
  return (await res.json()).message;
}

export async function deleteTenderSource(name: string): Promise<void> {
  const headers = await getAuthHeaders();
  const res = await frappeRequest('/api/method/company.company.crm_api.force_delete_doc', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      doctype: 'Tender Source',
      name,
    }),
  });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(handleFrappeError(json, 'Failed to delete tender source'));
  }
}
