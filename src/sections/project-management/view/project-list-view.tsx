import type { Dayjs } from 'dayjs';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import { alpha } from '@mui/material/styles';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Autocomplete from '@mui/material/Autocomplete';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { getDoctypeList } from 'src/api/leads';
import { DashboardContent } from 'src/layouts/dashboard';
import {
  type ProjectManagement,
  fetchProjectManagements,
  deleteProjectManagement,
} from 'src/api/project-management';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/confirm-dialog';
import { DateRangeField } from 'src/components/date-range-field';

import { TableNoData } from 'src/sections/lead/table-no-data';
import { TableEmptyRows } from 'src/sections/lead/table-empty-rows';
import { LeadTableToolbar } from 'src/sections/lead/lead-table-toolbar';

// ----------------------------------------------------------------------

const SORT_OPTIONS = [
  { value: 'modified_desc', label: 'Newest First' },
  { value: 'modified_asc', label: 'Oldest First' },
  { value: 'delivery_due_date_asc', label: 'Due Date (Earliest)' },
  { value: 'order_value_desc', label: 'Order Value (High to Low)' },
];

export function ProjectListView() {
  const router = useRouter();

  const [projects, setProjects] = useState<ProjectManagement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('modified_desc');
  const [openFilters, setOpenFilters] = useState(false);
  const [clientOptions, setClientOptions] = useState<any[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<any[]>([]);
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [inputSourceFilter, setInputSourceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [poDateFrom, setPoDateFrom] = useState<Dayjs | null>(null);
  const [poDateTo, setPoDateTo] = useState<Dayjs | null>(null);
  const [startDateFilter, setStartDateFilter] = useState<Dayjs | null>(null);
  const [endDateFilter, setEndDateFilter] = useState<Dayjs | null>(null);
  const [bgFilter, setBgFilter] = useState<string>('all');
  const [ldFilter, setLdFilter] = useState<string>('all');
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  useEffect(() => {
    getDoctypeList('Contacts', ['name', 'first_name']).then(setClientOptions).catch(console.error);
    getDoctypeList('Project Category', ['name', 'category_name']).then(setCategoryOptions).catch(console.error);
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      const selectedClientObj = clientOptions.find((c) => c.name === clientFilter);
      const res = await fetchProjectManagements({
        page: page + 1,
        page_size: rowsPerPage,
        search,
        sort_by: sortBy,
        filters: {
          client: clientFilter,
          client_name: selectedClientObj?.first_name || undefined,
          project_category: categoryFilter,
          input_source: inputSourceFilter,
          status: statusFilter,
          po_date_from: poDateFrom ? poDateFrom.format('YYYY-MM-DD') : undefined,
          po_date_to: poDateTo ? poDateTo.format('YYYY-MM-DD') : undefined,
          project_start_date: startDateFilter ? startDateFilter.format('YYYY-MM-DD') : undefined,
          delivery_due_date: endDateFilter ? endDateFilter.format('YYYY-MM-DD') : undefined,
          bg_required: bgFilter,
          ld_applicable: ldFilter,
        },
      });
      setProjects(res.data);
      setTotal(res.total);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to load projects', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [
    page,
    rowsPerPage,
    search,
    sortBy,
    clientFilter,
    clientOptions,
    categoryFilter,
    inputSourceFilter,
    statusFilter,
    poDateFrom,
    poDateTo,
    startDateFilter,
    endDateFilter,
    bgFilter,
    ldFilter,
  ]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const canReset =
    clientFilter !== 'all' ||
    categoryFilter !== 'all' ||
    inputSourceFilter !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(poDateFrom) ||
    Boolean(poDateTo) ||
    Boolean(startDateFilter) ||
    Boolean(endDateFilter) ||
    bgFilter !== 'all' ||
    ldFilter !== 'all';

  const handleResetFilters = () => {
    setClientFilter('all');
    setCategoryFilter('all');
    setInputSourceFilter('all');
    setStatusFilter('all');
    setPoDateFrom(null);
    setPoDateTo(null);
    setStartDateFilter(null);
    setEndDateFilter(null);
    setBgFilter('all');
    setLdFilter('all');
    setPage(0);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete.id) return;
    try {
      await deleteProjectManagement(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      setSnackbar({ open: true, message: 'Project deleted successfully', severity: 'success' });
      loadProjects();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to delete project', severity: 'error' });
    }
  };

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 5, display: 'flex', alignItems: 'center' }}>
        <Typography variant="h4" sx={{ flexGrow: 1 }}>
          Projects
        </Typography>

        <Button
          variant="contained"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => router.push('/projects/new')}
          sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
        >
          New Project
        </Button>
      </Box>

      <Card>
        <LeadTableToolbar
          numSelected={0}
          filterName={search}
          onFilterName={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          onOpenFilter={() => setOpenFilters(true)}
          canReset={canReset}
          sortBy={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setPage(0);
          }}
          sortOptions={SORT_OPTIONS}
        />

        <Scrollbar>
          <TableContainer sx={{ minWidth: 950 }}>
            <Table
              sx={{
                borderCollapse: 'collapse',
                '& .MuiTableBody-root .MuiTableCell-root': {
                  borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
                },
              }}
            >
              <TableHead>
                <TableRow sx={{ bgcolor: 'background.neutral' }}>
                  <TableCell sx={{ fontWeight: 700, width: 70 }}>S.No</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Project Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Input Source</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Client Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Order Value</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Delivery Due Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>BG / LD</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {!loading && projects.length === 0 && !search ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <EmptyContent
                        title="No projects found"
                        description="Create a new project from a Sales Order or Won Tender."
                        sx={{ py: 6 }}
                      />
                    </TableCell>
                  </TableRow>
                ) : !loading && projects.length === 0 && search ? (
                  <TableNoData searchQuery={search} />
                ) : (
                  <>
                    {projects.map((row, idx) => (
                      <TableRow
                        key={row.name}
                        hover
                        onClick={() => router.push(`/projects/${encodeURIComponent(row.name)}/view`)}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell>
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              display: 'flex',
                              borderRadius: '50%',
                              alignItems: 'center',
                              justifyContent: 'center',
                              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                              color: 'primary.main',
                              typography: 'subtitle2',
                              fontWeight: 800,
                              border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.16)}`,
                              mx: 'auto',
                            }}
                          >
                            {page * rowsPerPage + idx + 1}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2">{row.project_name}</Typography>
                        </TableCell>
                        <TableCell>
                          {row.input_source ? (
                            <Label color={row.input_source === 'Won Tender' ? 'success' : 'info'}>
                              {row.input_source}
                            </Label>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>{row.client_name || '-'}</TableCell>
                        <TableCell>
                          {row.order_value ? `₹${Number(row.order_value).toLocaleString()}` : '-'}
                        </TableCell>
                        <TableCell>{row.delivery_due_date ? fDate(row.delivery_due_date) : '-'}</TableCell>
                        <TableCell>
                          <Label
                            color={
                              row.status === 'Completed'
                                ? 'success'
                                : row.status === 'Ongoing'
                                  ? 'info'
                                  : row.status === 'On Hold'
                                    ? 'warning'
                                    : row.status === 'Cancelled'
                                      ? 'error'
                                      : 'default'
                            }
                          >
                            {row.status || 'Ongoing'}
                          </Label>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Label color={row.bg_required === 'Yes' ? 'warning' : 'default'}>
                              BG: {row.bg_required || 'No'}
                            </Label>
                            <Label color={row.ld_applicable === 'Yes' ? 'error' : 'default'}>
                              LD: {row.ld_applicable || 'No'}
                            </Label>
                          </Stack>
                        </TableCell>
                        <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                          <IconButton
                            size="small"
                            sx={{ color: '#08a3cd' }}
                            onClick={() => router.push(`/projects/${encodeURIComponent(row.name)}/view`)}
                          >
                            <Iconify icon="solar:eye-bold" />
                          </IconButton>
                          <IconButton
                            size="small"
                            sx={{ color: '#08a3cd' }}
                            onClick={() => router.push(`/projects/${encodeURIComponent(row.name)}/edit`)}
                          >
                            <Iconify icon="solar:pen-bold" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setConfirmDelete({ open: true, id: row.name })}
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}

                    <TableEmptyRows
                      height={68}
                      emptyRows={projects.length < 5 ? 5 - projects.length : 0}
                    />
                  </>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          page={page}
          count={total}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[5, 10, 25, 50]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      {/* Filters Slide-out Drawer */}
      <Drawer
        anchor="right"
        open={openFilters}
        onClose={() => setOpenFilters(false)}
        slotProps={{
          paper: {
            sx: {
              width: 340,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: (theme) => theme.customShadows.z24,
            },
          },
        }}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 100 }}
      >
        <Box
          sx={{
            py: 2.5,
            pl: 3,
            pr: 2,
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Filters
          </Typography>
          <IconButton
            onClick={handleResetFilters}
            disabled={!canReset}
            sx={{
              mr: 0.5,
              color: canReset ? 'primary.main' : 'text.disabled',
            }}
          >
            <Badge color="error" variant="dot" invisible={!canReset}>
              <Iconify icon="solar:restart-bold" width={20} />
            </Badge>
          </IconButton>
          <IconButton onClick={() => setOpenFilters(false)} sx={{ color: 'text.secondary' }}>
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Box>

        <Scrollbar>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Stack spacing={2.5} sx={{ p: 3 }}>
              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Client
                </Typography>
                <Autocomplete
                  size="small"
                  options={[{ name: 'all', first_name: 'All Clients' }, ...clientOptions]}
                  getOptionLabel={(opt) => opt.first_name || opt.name || ''}
                  value={
                    clientFilter === 'all'
                      ? { name: 'all', first_name: 'All Clients' }
                      : clientOptions.find((c) => c.name === clientFilter) || null
                  }
                  onChange={(_, val) => {
                    setClientFilter(val?.name || 'all');
                    setPage(0);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="All Clients"
                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                    />
                  )}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Project Category
                </Typography>
                <Autocomplete
                  size="small"
                  options={[{ name: 'all', category_name: 'All Categories' }, ...categoryOptions]}
                  getOptionLabel={(opt) => opt.category_name || opt.name || ''}
                  value={
                    categoryFilter === 'all'
                      ? { name: 'all', category_name: 'All Categories' }
                      : categoryOptions.find((c) => c.name === categoryFilter) || null
                  }
                  onChange={(_, val) => {
                    setCategoryFilter(val?.name || 'all');
                    setPage(0);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="All Categories"
                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                    />
                  )}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Input Source
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={inputSourceFilter}
                  onChange={(e) => {
                    setInputSourceFilter(e.target.value);
                    setPage(0);
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                >
                  <MenuItem value="all">All Sources</MenuItem>
                  <MenuItem value="Sales Order">Sales Order</MenuItem>
                  <MenuItem value="Won Tender">Won Tender</MenuItem>
                </TextField>
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Status
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  <MenuItem value="Open">Open</MenuItem>
                  <MenuItem value="Ongoing">Ongoing</MenuItem>
                  <MenuItem value="On Hold">On Hold</MenuItem>
                  <MenuItem value="Completed">Completed</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                </TextField>
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  PO Date Range
                </Typography>
                <DateRangeField
                  placeholder="Select PO date range"
                  startDate={poDateFrom}
                  endDate={poDateTo}
                  onChange={(start, end) => {
                    setPoDateFrom(start);
                    setPoDateTo(end);
                    setPage(0);
                  }}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Project Start / End Date
                </Typography>
                <DateRangeField
                  placeholder="Select project date range"
                  startDate={startDateFilter}
                  endDate={endDateFilter}
                  onChange={(start, end) => {
                    setStartDateFilter(start);
                    setEndDateFilter(end);
                    setPage(0);
                  }}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  BG Required
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={bgFilter}
                  onChange={(e) => {
                    setBgFilter(e.target.value);
                    setPage(0);
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                >
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </TextField>
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  LD Applicable
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={ldFilter}
                  onChange={(e) => {
                    setLdFilter(e.target.value);
                    setPage(0);
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'background.neutral' } }}
                >
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </TextField>
              </Stack>
            </Stack>
          </LocalizationProvider>
        </Scrollbar>

        <Box sx={{ p: 2.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.neutral', mt: 'auto' }}>
          <Button
            fullWidth
            size="large"
            color="inherit"
            variant="outlined"
            startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
            onClick={handleResetFilters}
            disabled={!canReset}
            sx={{ borderRadius: 1.5, borderColor: 'divider', fontWeight: 600 }}
          >
            Clear All Filters
          </Button>
        </Box>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, id: null })}
        title="Delete Project"
        content="Are you sure you want to delete this project?"
        action={
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>
            Delete
          </Button>
        }
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
