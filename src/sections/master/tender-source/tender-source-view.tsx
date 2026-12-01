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

import { DashboardContent } from 'src/layouts/dashboard';
import {
  type TenderSource,
  fetchTenderSources,
  createTenderSource,
  updateTenderSource,
  deleteTenderSource,
} from 'src/api/tender';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/confirm-dialog';

import { TableNoData } from 'src/sections/lead/table-no-data';
import { TableEmptyRows } from 'src/sections/lead/table-empty-rows';
import { LeadTableToolbar } from 'src/sections/lead/lead-table-toolbar';

// ----------------------------------------------------------------------

const DEFAULT_PORTALS = ['Brokerage websites', 'GeM portal', 'State e-procurement'];

const SORT_OPTIONS = [
  { value: 'modified_desc', label: 'Newest First' },
  { value: 'modified_asc', label: 'Oldest First' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
];

export function TenderSourceView() {
  const [sources, setSources] = useState<TenderSource[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('modified_desc');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [openFilters, setOpenFilters] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingSource, setEditingSource] = useState<TenderSource | null>(null);
  const [sourceName, setSourceName] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; name: string | null }>({
    open: false,
    name: null,
  });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const loadSources = useCallback(async () => {
    try {
      setLoading(true);
      let list = await fetchTenderSources();
      if (list.length === 0) {
        for (const defaultName of DEFAULT_PORTALS) {
          try {
            await createTenderSource({ source_name: defaultName, status: 'Active' });
          } catch {
            // ignore if already exists or lacks permission
          }
        }
        list = await fetchTenderSources();
      }
      setSources(list);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to load tender sources', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  const filteredSources = sources
    .filter((s) => {
      const matchesSearch = (s.source_name || s.name).toLowerCase().includes(search.trim().toLowerCase());
      const matchesStatus = statusFilter === 'all' || (s.status || 'Active') === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'modified_desc' || sortBy === 'modified_asc') {
        const timeA = a.modified ? new Date(a.modified).getTime() : 0;
        const timeB = b.modified ? new Date(b.modified).getTime() : 0;
        return sortBy === 'modified_asc' ? timeA - timeB : timeB - timeA;
      }
      const nameA = (a.source_name || a.name).toLowerCase();
      const nameB = (b.source_name || b.name).toLowerCase();
      return sortBy === 'name_desc' ? nameB.localeCompare(nameA) : nameA.localeCompare(nameB);
    });

  const paginatedSources = filteredSources.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const canReset = statusFilter !== 'all';

  const handleOpenCreate = () => {
    setEditingSource(null);
    setSourceName('');
    setStatus('Active');
    setFormError('');
    setOpenDialog(true);
  };

  const handleOpenEdit = (item: TenderSource) => {
    setEditingSource(item);
    setSourceName(item.source_name);
    setStatus(item.status || 'Active');
    setFormError('');
    setOpenDialog(true);
  };

  const handleSave = async () => {
    if (!sourceName.trim()) {
      setFormError('Source Name');
      setSnackbar({ open: true, message: 'Source Name is required', severity: 'error' });
      return;
    }
    setFormError('');
    try {
      setSubmitting(true);
      if (editingSource) {
        await updateTenderSource(editingSource.name, { status });
        setSnackbar({ open: true, message: 'Tender Source updated', severity: 'success' });
      } else {
        await createTenderSource({ source_name: sourceName.trim(), status });
        setSnackbar({ open: true, message: 'Tender Source created', severity: 'success' });
      }
      setOpenDialog(false);
      await loadSources();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to save tender source', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete.name) return;
    try {
      await deleteTenderSource(confirmDelete.name);
      setConfirmDelete({ open: false, name: null });
      setSnackbar({ open: true, message: 'Tender Source deleted', severity: 'success' });
      await loadSources();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to delete tender source', severity: 'error' });
    }
  };

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4">Tender Sources</Typography>
        <Button
          variant="contained"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={handleOpenCreate}
          sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
        >
          New Tender Source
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
          <TableContainer sx={{ minWidth: 500 }}>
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
                  <TableCell sx={{ fontWeight: 700 }}>Portal / Source Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!loading && filteredSources.length === 0 && !search ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <EmptyContent
                        title="No tender sources found"
                        description="Create a new tender source to get started."
                        sx={{ py: 6 }}
                      />
                    </TableCell>
                  </TableRow>
                ) : !loading && filteredSources.length === 0 && search ? (
                  <TableNoData searchQuery={search} />
                ) : (
                  <>
                    {paginatedSources.map((row, idx) => (
                      <TableRow key={row.name} hover>
                        <TableCell>
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              bgcolor: 'rgba(8, 163, 205, 0.12)',
                              color: '#08a3cd',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                            }}
                          >
                            {page * rowsPerPage + idx + 1}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2">{row.source_name || row.name}</Typography>
                        </TableCell>
                        <TableCell>
                          <Label color={row.status === 'Active' ? 'success' : 'error'}>
                            {row.status || 'Active'}
                          </Label>
                        </TableCell>
                        <TableCell align="right">
                          <IconButton sx={{ color: '#08a3cd' }} onClick={() => handleOpenEdit(row)}>
                            <Iconify icon="solar:pen-bold" />
                          </IconButton>
                          <IconButton color="error" onClick={() => setConfirmDelete({ open: true, name: row.name })}>
                            <Iconify icon="solar:trash-bin-trash-bold" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}

                    <TableEmptyRows
                      height={68}
                      emptyRows={paginatedSources.length < 5 ? 5 - paginatedSources.length : 0}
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
          count={filteredSources.length}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[5, 10, 25, 50]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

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
            onClick={() => {
              setStatusFilter('all');
              setPage(0);
            }}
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
                  setStatusFilter(e.target.value);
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
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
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
            onClick={() => {
              setStatusFilter('all');
              setPage(0);
            }}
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

      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: (themeVar: any) => themeVar.customShadows.z24,
          },
        }}
      >
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">{editingSource ? 'Edit Tender Source' : 'New Tender Source'}</Typography>
          <IconButton
            aria-label="close"
            onClick={() => setOpenDialog(false)}
            sx={{ color: (theme) => theme.palette.grey[500] }}
          >
            <Iconify icon="mingcute:close-line" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Box
            sx={{
              display: 'grid',
              margin: '1rem',
              columnGap: 2,
              rowGap: 3,
              gridTemplateColumns: '1fr',
            }}
          >
            <TextField
              required
              fullWidth
              label="Source Name"
              value={sourceName}
              disabled={Boolean(editingSource) || submitting}
              error={formError === 'Source Name'}
              helperText={formError === 'Source Name' ? 'Source Name is required' : ''}
              placeholder="e.g. GeM portal"
              onChange={(e) => {
                setSourceName(e.target.value);
                if (formError === 'Source Name') setFormError('');
              }}
            />

            <TextField
              select
              fullWidth
              label="Status"
              value={status}
              disabled={submitting}
              InputLabelProps={{ shrink: true }}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
            >
              <MenuItem value="Active">Active</MenuItem>
              <MenuItem value="Inactive">Inactive</MenuItem>
            </TextField>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={submitting}
            sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
          >
            {submitting ? 'Saving...' : editingSource ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, name: null })}
        title="Delete Tender Source"
        content="Are you sure you want to delete this tender source?"
        action={
          <Button variant="contained" color="error" onClick={handleDelete}>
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
