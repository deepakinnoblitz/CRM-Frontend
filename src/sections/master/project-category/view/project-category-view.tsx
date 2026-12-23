import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useProjectCategories } from 'src/hooks/use-masters';

import { DashboardContent } from 'src/layouts/dashboard';
import { type ProjectCategory, deleteProjectCategory } from 'src/api/masters';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { ConfirmDialog } from 'src/components/confirm-dialog';

import { MasterEmptyState } from 'src/sections/master/master-empty-state';

import { TableNoData } from '../../../lead/table-no-data';
import { LeadTableHead } from '../../../lead/lead-table-head';
import { TableEmptyRows } from '../../../lead/table-empty-rows';
import { ProjectCategoryDialog } from '../project-category-dialog';
import { LeadTableToolbar } from '../../../lead/lead-table-toolbar';
import { ProjectCategoryTableRow } from '../project-category-table-row';

// ----------------------------------------------------------------------

const TABLE_HEAD = [
  { id: 'category_name', label: 'Project Category' },
  { id: 'actions', label: 'Actions', align: 'right' },
];

const SORT_OPTIONS = [
  { value: 'modified_desc', label: 'Newest First' },
  { value: 'modified_asc', label: 'Oldest First' },
];

// ----------------------------------------------------------------------

export function ProjectCategoryView() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filterName, setFilterName] = useState('');
  const [sortBy, setSortBy] = useState('modified_desc');

  const [openDialog, setOpenDialog] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<ProjectCategory | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [deleting, setDeleting] = useState(false);

  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const [orderBy, order] = sortBy.split('_') as [string, 'asc' | 'desc'];
  const { data, total, loading, refetch } = useProjectCategories(
    page + 1,
    rowsPerPage,
    filterName,
    orderBy,
    order
  );

  const handleOpenNew = () => {
    setCurrentCategory(null);
    setOpenDialog(true);
  };

  const handleEditRow = useCallback((row: ProjectCategory) => {
    setCurrentCategory(row);
    setOpenDialog(true);
  }, []);

  const handleDeleteRow = async () => {
    if (!confirmDelete.id) return;
    setDeleting(true);
    try {
      await deleteProjectCategory(confirmDelete.id);
      setSnackbar({ open: true, message: 'Project Category deleted successfully', severity: 'success' });
      setConfirmDelete({ open: false, id: null });
      await refetch();
    } catch (err: any) {
      setSnackbar({ open: true, message: err.message || 'Failed to delete', severity: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const notFound = !loading && !data.length && !!filterName;
  const empty = !loading && !data.length && !filterName;

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box display="flex" alignItems="center" mb={5}>
        <Typography variant="h4" flexGrow={1}>
          Project Category
        </Typography>
        <Button
          variant="contained"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={handleOpenNew}
          sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
        >
          New Project Category
        </Button>
      </Box>

      <Card>
        <LeadTableToolbar
          numSelected={0}
          filterName={filterName}
          onFilterName={(e) => {
            setFilterName(e.target.value);
            setPage(0);
          }}
          sortBy={sortBy}
          onSortChange={setSortBy}
          sortOptions={SORT_OPTIONS}
          searchPlaceholder="Search Project Category..."
        />

        <TableContainer sx={{ position: 'relative', overflow: 'unset' }}>
          <Scrollbar>
            <Table size="medium" sx={{ minWidth: 800, borderCollapse: 'collapse' }}>
              <LeadTableHead
                order={order}
                orderBy={orderBy}
                rowCount={total}
                numSelected={0}
                onSort={() => {}}
                onSelectAllRows={() => {}}
                headLabel={TABLE_HEAD}
                hideCheckbox
                showIndex
              />

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 10 }}>
                      <CircularProgress sx={{ color: '#08a3cd' }} />
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {data.map((row, idx) => (
                      <ProjectCategoryTableRow
                        key={row.name}
                        row={row}
                        index={page * rowsPerPage + idx}
                        onEditRow={() => handleEditRow(row)}
                        onDeleteRow={() => setConfirmDelete({ open: true, id: row.name })}
                      />
                    ))}

                    {notFound && <TableNoData searchQuery={filterName} />}

                    {empty && <MasterEmptyState masterName="Project Category" colSpan={3} />}

                    {!empty && !notFound && (
                      <TableEmptyRows height={68} emptyRows={data.length < 5 ? 5 - data.length : 0} />
                    )}
                  </>
                )}
              </TableBody>
            </Table>
          </Scrollbar>
        </TableContainer>

        <TablePagination
          page={page}
          component="div"
          count={total}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[10, 25, 50]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      <ProjectCategoryDialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        onSuccess={async () => {
          setSnackbar({
            open: true,
            message: `Project Category ${currentCategory ? 'updated' : 'created'} successfully`,
            severity: 'success',
          });
          await refetch();
        }}
        currentCategory={currentCategory}
      />

      <ConfirmDialog
        open={confirmDelete.open}
        onClose={() => !deleting && setConfirmDelete({ open: false, id: null })}
        title="Confirm Delete"
        content="Are you sure you want to delete this project category?"
        action={
          <LoadingButton
            variant="contained"
            color="error"
            loading={deleting}
            onClick={handleDeleteRow}
          >
            Delete
          </LoadingButton>
        }
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
