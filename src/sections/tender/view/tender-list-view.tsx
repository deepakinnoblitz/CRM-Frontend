import { IoList } from 'react-icons/io5';
import { useSearchParams } from 'react-router-dom';
import { IoMdCloudDownload } from 'react-icons/io';
import { TbLayoutKanbanFilled } from 'react-icons/tb';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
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
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import {
  type Tender,
  fetchTenders,
  updateTender,
  deleteTender,
  type TenderSource,
  fetchTenderSources,
} from 'src/api/tender';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/confirm-dialog';
import { DataImportDialog } from 'src/components/data-import/data-import-dialog';

import { TableNoData } from 'src/sections/lead/table-no-data';
import { TableEmptyRows } from 'src/sections/lead/table-empty-rows';
import { LeadTableToolbar } from 'src/sections/lead/lead-table-toolbar';

import TenderKanbanBoard from '../kanban/tender-kanban-board';

// ----------------------------------------------------------------------

const STATUS_OPTIONS: { value: Tender['status']; label: string }[] = [
  { value: 'To submit', label: 'To submit' },
  { value: 'Submitted', label: 'Submitted' },
  { value: 'Won', label: 'Won' },
  { value: 'Lost', label: 'Lost' },
  { value: 'Disqualified', label: 'Disqualified' },
];

const SORT_OPTIONS = [
  { value: 'modified_desc', label: 'Newest First' },
  { value: 'modified_asc', label: 'Oldest First' },
  { value: 'due_date_asc', label: 'Due Date (Earliest)' },
  { value: 'due_date_desc', label: 'Due Date (Latest)' },
  { value: 'price_desc', label: 'Price (High to Low)' },
];

const STATUS_COLOR: Record<string, 'warning' | 'info' | 'success' | 'secondary' | 'error'> = {
  'To submit': 'warning',
  Submitted: 'info',
  Won: 'success',
  Lost: 'secondary',
  Disqualified: 'error',
};

export function TenderListView() {
  const router = useRouter();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status');

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('modified_desc');
  const [openFilters, setOpenFilters] = useState(false);
  const [openImport, setOpenImport] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>(urlStatus || 'all');
  const [portalFilter, setPortalFilter] = useState<string>('all');
  const [portals, setPortals] = useState<TenderSource[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [disqualifyModal, setDisqualifyModal] = useState<{
    open: boolean;
    tender: Tender | null;
    reason: string;
  }>({ open: false, tender: null, reason: '' });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  useEffect(() => {
    if (urlStatus) {
      setStatusFilter(urlStatus);
    }
  }, [urlStatus]);

  useEffect(() => {
    fetchTenderSources().then(setPortals).catch(console.error);
  }, []);

  const loadTenders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchTenders({
        page: viewMode === 'kanban' ? 1 : page + 1,
        page_size: viewMode === 'kanban' ? 200 : rowsPerPage,
        search,
        sort_by: sortBy,
        filters: {
          status: statusFilter,
          portal: portalFilter,
        },
      });
      setTenders(res.data);
      setTotal(res.total);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to load tenders', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, search, sortBy, statusFilter, portalFilter, viewMode]);

  useEffect(() => {
    loadTenders();
  }, [loadTenders]);

  const canReset = statusFilter !== 'all' || portalFilter !== 'all';

  const handleResetFilters = () => {
    setStatusFilter('all');
    setPortalFilter('all');
    if (urlStatus) {
      setSearchParams({});
    }
    setPage(0);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete.id) return;
    try {
      await deleteTender(confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      setSnackbar({ open: true, message: 'Tender deleted successfully', severity: 'success' });
      loadTenders();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to delete tender', severity: 'error' });
    }
  };

  const handleKanbanStatusChange = async (tender: Tender, newStatus: Tender['status']) => {
    if (newStatus === 'Disqualified') {
      setDisqualifyModal({ open: true, tender, reason: tender.disqualification_reason || '' });
      return;
    }
    try {
      const payload: Partial<Tender> = { status: newStatus };
      if (newStatus === 'Won' || newStatus === 'Lost') {
        payload.stage = newStatus;
      }
      await updateTender(tender.name, payload);
      setSnackbar({ open: true, message: `Tender moved to ${newStatus}`, severity: 'success' });
      loadTenders();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to update tender status', severity: 'error' });
    }
  };

  const handleSaveDisqualification = async () => {
    if (!disqualifyModal.tender) return;
    if (!disqualifyModal.reason.trim()) {
      setSnackbar({ open: true, message: 'Disqualification reason is required', severity: 'error' });
      return;
    }
    try {
      await updateTender(disqualifyModal.tender.name, {
        status: 'Disqualified',
        stage: 'Disqualified',
        disqualification_reason: disqualifyModal.reason.trim(),
      });
      setDisqualifyModal({ open: false, tender: null, reason: '' });
      setSnackbar({ open: true, message: 'Tender marked as Disqualified', severity: 'success' });
      loadTenders();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to update tender', severity: 'error' });
    }
  };

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 5, display: 'flex', alignItems: 'center' }}>
        <Typography variant="h4" sx={{ flexGrow: 1 }}>
          Tender Register
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              display: 'flex',
              p: 0.5,
              bgcolor: '#F4F6F8',
              borderRadius: '999px',
              border: (theme) => `1px solid ${theme.palette.divider}`,
            }}
          >
            <Button
              disableRipple
              onClick={() => setViewMode('list')}
              startIcon={<IoList size={18} />}
              sx={{
                borderRadius: '999px',
                px: 2.5,
                py: 0.6,
                typography: 'subtitle2',
                fontWeight: 700,
                color: viewMode === 'list' ? 'common.white' : 'text.secondary',
                bgcolor: viewMode === 'list' ? '#08a3cd' : 'transparent',
                boxShadow: viewMode === 'list' ? '0px 4px 10px rgba(8, 163, 205, 0.24)' : 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  bgcolor: viewMode === 'list' ? '#068fb3' : 'rgba(145, 158, 171, 0.08)',
                  color: viewMode === 'list' ? 'common.white' : 'text.primary',
                },
              }}
            >
              List View
            </Button>
            <Button
              disableRipple
              onClick={() => setViewMode('kanban')}
              startIcon={<TbLayoutKanbanFilled size={18} />}
              sx={{
                borderRadius: '999px',
                px: 2.5,
                py: 0.6,
                typography: 'subtitle2',
                fontWeight: 700,
                color: viewMode === 'kanban' ? 'common.white' : 'text.secondary',
                bgcolor: viewMode === 'kanban' ? '#08a3cd' : 'transparent',
                boxShadow: viewMode === 'kanban' ? '0px 4px 10px rgba(8, 163, 205, 0.24)' : 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  bgcolor: viewMode === 'kanban' ? '#068fb3' : 'rgba(145, 158, 171, 0.08)',
                  color: viewMode === 'kanban' ? 'common.white' : 'text.primary',
                },
              }}
            >
              Kanban View
            </Button>
          </Box>

          <Button
            variant="contained"
            startIcon={<IoMdCloudDownload size={20} />}
            onClick={() => setOpenImport(true)}
            sx={{ bgcolor: '#02c281', color: 'common.white', '&:hover': { bgcolor: '#029f69' } }}
          >
            Import
          </Button>

          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => router.push('/tenders/new')}
            sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
          >
            New Tender
          </Button>
        </Box>
      </Box>

      {viewMode === 'kanban' ? (
        <TenderKanbanBoard
          tenders={tenders}
          statuses={STATUS_OPTIONS}
          onOpenTender={(id) => router.push(`/tenders/${encodeURIComponent(id)}/view`)}
          onEditTender={(id) => router.push(`/tenders/${encodeURIComponent(id)}/edit`)}
          onDeleteTender={(id) => setConfirmDelete({ open: true, id })}
          onStatusChange={handleKanbanStatusChange}
        />
      ) : (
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
            <TableContainer sx={{ minWidth: 900 }}>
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
                    <TableCell sx={{ fontWeight: 700 }}>Tender Number</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Portal</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Submitted Price</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!loading && tenders.length === 0 && !search ? (
                    <TableRow>
                      <TableCell colSpan={9}>
                        <EmptyContent
                          title="No tenders found"
                          description="Create a new tender or adjust your filters."
                          sx={{ py: 6 }}
                        />
                      </TableCell>
                    </TableRow>
                  ) : !loading && tenders.length === 0 && search ? (
                    <TableNoData searchQuery={search} />
                  ) : (
                    <>
                      {tenders.map((row, idx) => (
                        <TableRow
                          key={row.name}
                          hover
                          onClick={() => router.push(`/tenders/${encodeURIComponent(row.name)}/view`)}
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
                                    transition: (theme) =>
                                        theme.transitions.create(['all'], {
                                            duration: theme.transitions.duration.shorter,
                                        }),
                                    '&:hover': {
                                        bgcolor: 'primary.main',
                                        color: 'primary.contrastText',
                                        transform: 'scale(1.1)',
                                    },
                                }}
                            >
                                {page * rowsPerPage + idx + 1}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="subtitle2">{row.tender_number}</Typography>
                          </TableCell>
                          <TableCell>{row.portal}</TableCell>
                          <TableCell>{row.department_name}</TableCell>
                          <TableCell>
                            <Label color="info">{row.stage}</Label>
                          </TableCell>
                          <TableCell>
                            <Label color={STATUS_COLOR[row.status] || 'default'}>{row.status}</Label>
                          </TableCell>
                          <TableCell>{row.due_date ? fDate(row.due_date) : '-'}</TableCell>
                          <TableCell>
                            {row.submitted_price ? `₹${Number(row.submitted_price).toLocaleString()}` : '-'}
                          </TableCell>
                          <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                            <IconButton
                              size="small"
                              sx={{ color: '#08a3cd' }}
                              onClick={() => router.push(`/tenders/${encodeURIComponent(row.name)}/view`)}
                            >
                              <Iconify icon="solar:eye-bold" />
                            </IconButton>
                            <IconButton
                              size="small"
                              sx={{ color: '#08a3cd' }}
                              onClick={() => router.push(`/tenders/${encodeURIComponent(row.name)}/edit`)}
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
                        emptyRows={tenders.length < 5 ? 5 - tenders.length : 0}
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
      )}

      {/* Filters Slide-out Drawer (exact match to LeadTableFiltersDrawer) */}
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
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 100,
        }}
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
              '&:hover': {
                bgcolor: canReset ? 'primary.lighter' : 'transparent',
              },
            }}
          >
            <Badge color="error" variant="dot" invisible={!canReset}>
              <Iconify icon="solar:restart-bold" width={20} />
            </Badge>
          </IconButton>

          <IconButton
            onClick={() => setOpenFilters(false)}
            sx={{
              color: 'text.secondary',
              '&:hover': {
                bgcolor: 'action.hover',
              },
            }}
          >
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Box>

        <Scrollbar>
          <Stack spacing={3} sx={{ p: 3 }}>
            <Stack spacing={1.5}>
              <Typography variant="subtitle2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                Status
              </Typography>
              <TextField
                select
                fullWidth
                size="small"
                value={statusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setStatusFilter(val);
                  if (val === 'all' && urlStatus) {
                    setSearchParams({});
                  }
                  setPage(0);
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                  },
                }}
              >
                <MenuItem value="all">All Statuses</MenuItem>
                {STATUS_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack spacing={1.5}>
              <Typography variant="subtitle2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                Portal
              </Typography>
              <TextField
                select
                fullWidth
                size="small"
                value={portalFilter}
                onChange={(e) => {
                  setPortalFilter(e.target.value);
                  setPage(0);
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                  },
                }}
              >
                <MenuItem value="all">All Portals</MenuItem>
                {portals.map((p) => (
                  <MenuItem key={p.name} value={p.name}>
                    {p.source_name || p.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>
        </Scrollbar>

        <Box
          sx={{
            p: 2.5,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.neutral',
            mt: 'auto',
          }}
        >
          <Button
            fullWidth
            size="large"
            color="inherit"
            variant="outlined"
            startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
            onClick={handleResetFilters}
            disabled={!canReset}
            sx={{
              borderRadius: 1.5,
              borderColor: 'divider',
              fontWeight: 600,
              '&:hover': {
                borderColor: 'error.main',
                color: 'error.main',
                bgcolor: 'error.lighter',
              },
              '&.Mui-disabled': {
                borderColor: 'divider',
              },
            }}
          >
            Clear All Filters
          </Button>
        </Box>
      </Drawer>

      <ConfirmDialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, id: null })}
        title="Delete Tender"
        content="Are you sure you want to delete this tender?"
        action={
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>
            Delete
          </Button>
        }
      />

      <Dialog
        open={disqualifyModal.open}
        onClose={() => setDisqualifyModal({ open: false, tender: null, reason: '' })}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Disqualification Reason</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Reason"
            value={disqualifyModal.reason}
            onChange={(e) => setDisqualifyModal((prev) => ({ ...prev, reason: e.target.value }))}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDisqualifyModal({ open: false, tender: null, reason: '' })}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleSaveDisqualification}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <DataImportDialog
        doctype="Tender"
        title="Import Tenders"
        open={openImport}
        onClose={() => setOpenImport(false)}
        onRefresh={loadTenders}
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
