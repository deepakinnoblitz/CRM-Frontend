import dayjs from 'dayjs';
import { useParams } from 'react-router-dom';
import { IoMdArrowBack } from 'react-icons/io';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import Autocomplete from '@mui/material/Autocomplete';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { getDoctypeList } from 'src/api/leads';
import { DashboardContent } from 'src/layouts/dashboard';
import {
  type TaskManager,
  deleteTaskManager,
  fetchTaskManagerList,
} from 'src/api/task-manager';
import {
  fetchWonTenders,
  getProjectManagement,
  type ProjectManagement,
  createProjectManagement,
  updateProjectManagement,
} from 'src/api/project-management';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/confirm-dialog';

import { TaskNewEditForm } from 'src/sections/task-manager/task-new-edit-form';

// ----------------------------------------------------------------------

export function ProjectCreateEditView({ isEdit = false }: { isEdit?: boolean }) {
  const { id } = useParams();
  const router = useRouter();

  const [projectId, setProjectId] = useState<string | null>(isEdit && id ? decodeURIComponent(id) : null);
  const [submitting, setSubmitting] = useState(false);
  const [wonTenders, setWonTenders] = useState<any[]>([]);
  const [clientOptions, setClientOptions] = useState<any[]>([]);
  const [projectTasks, setProjectTasks] = useState<TaskManager[]>([]);
  const [openTaskDialog, setOpenTaskDialog] = useState(false);
  const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskManager | null>(null);
  const [errors, setErrors] = useState<{ project_name?: string; client_name?: string }>({});
  const [formData, setFormData] = useState<Partial<ProjectManagement>>({
    project_name: '',
    status: 'Ongoing',
    input_source: '',
    sales_order: '',
    won_tender: '',
    client: '',
    client_name: '',
    client_location: '',
    client_contact_person: '',
    order_value: undefined,
    po_date: '',
    delivery_due_date: '',
    bg_required: 'No',
    ld_applicable: 'No',
    special_clauses: '',
    project_tasks: [],
  });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const loadProjectTasks = useCallback(async (projId: string) => {
    try {
      const list = await fetchTaskManagerList([['Task Manager', 'project', '=', projId]]);
      setProjectTasks(list);
    } catch (error) {
      console.error('Failed to load project tasks:', error);
    }
  }, []);

  useEffect(() => {
    fetchWonTenders().then(setWonTenders).catch(console.error);
    getDoctypeList('Contacts', ['name', 'first_name', 'city', 'state', 'country']).then(setClientOptions).catch(console.error);
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      const decodedId = decodeURIComponent(id);
      setProjectId(decodedId);
      getProjectManagement(decodedId)
        .then((doc) => {
          setFormData(doc);
          loadProjectTasks(decodedId);
        })
        .catch((err) => {
          setSnackbar({ open: true, message: err.message || 'Failed to load project', severity: 'error' });
        });
    }
  }, [isEdit, id, loadProjectTasks]);

  const totalWeightage = projectTasks
    .filter((t) => !t.parent_task)
    .reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);

  const handleOpenAddTask = () => {
    if (projectId) {
      setEditingTask(null);
      setOpenTaskDialog(true);
      return;
    }

    const newErrors: typeof errors = {};
    if (!formData.project_name?.trim()) newErrors.project_name = 'Project Name is required';
    if (!formData.client_name?.trim()) newErrors.client_name = 'Client Name is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setSnackbar({
        open: true,
        message: 'Please enter Project Name and Client Name before adding a task',
        severity: 'error',
      });
      return;
    }

    setOpenSaveConfirm(true);
  };

  const handleConfirmSaveAndAddTask = async () => {
    try {
      setSubmitting(true);
      const created = await createProjectManagement({ ...formData, project_tasks: [] });
      setOpenSaveConfirm(false);
      router.push(`/projects/${encodeURIComponent(created.name)}/view?add_task=1`);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to save project', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskName: string) => {
    try {
      await deleteTaskManager(taskName);
      setSnackbar({ open: true, message: 'Task deleted successfully', severity: 'success' });
      if (projectId) loadProjectTasks(projectId);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to delete task', severity: 'error' });
    }
  };

  const handleWonTenderSelect = (tenderName: string) => {
    const tender = wonTenders.find((t) => t.name === tenderName);
    if (!tender) {
      setFormData({ ...formData, won_tender: '' });
      return;
    }
    const loc = [tender.city, tender.state].filter(Boolean).join(', ');
    setFormData({
      ...formData,
      won_tender: tender.name,
      project_name: formData.project_name || `${tender.department_name} (${tender.tender_number})`,
      client_name: formData.client_name || tender.department_name || '',
      client_location: formData.client_location || loc,
      order_value: formData.order_value ?? tender.submitted_price,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};
    if (!formData.project_name?.trim()) newErrors.project_name = 'Project Name is required';
    if (!formData.client_name?.trim()) newErrors.client_name = 'Client Name is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setSnackbar({ open: true, message: 'Please fill all required fields', severity: 'error' });
      return;
    }

    const payload: Partial<ProjectManagement> = {
      ...formData,
      total_weightage: totalWeightage,
    };

    try {
      setSubmitting(true);
      if (projectId) {
        await updateProjectManagement(projectId, payload);
        setSnackbar({ open: true, message: 'Project updated successfully', severity: 'success' });
        router.push(`/projects/${encodeURIComponent(projectId)}/view`);
      } else {
        const created = await createProjectManagement(payload);
        setSnackbar({ open: true, message: 'Project created successfully', severity: 'success' });
        router.push(`/projects/${encodeURIComponent(created.name)}/view`);
      }
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to save project', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4">{isEdit ? 'Edit Project' : 'New Project'}</Typography>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<IoMdArrowBack size={20} />}
            onClick={() => router.back()}
            sx={{ borderRadius: 1.5, fontWeight: 600, textTransform: 'none', px: 2.5 }}
          >
            Go Back
          </Button>
          <Button
            type="submit"
            form="project-management-form"
            variant="contained"
            disabled={submitting}
            sx={{
              borderRadius: 1.5,
              bgcolor: '#08a3cd',
              color: 'common.white',
              '&:hover': { bgcolor: '#068fb3' },
            }}
          >
            {submitting ? <CircularProgress size={20} color="inherit" /> : isEdit ? 'Update Project' : 'Save Project'}
          </Button>
        </Stack>
      </Box>

      <Card sx={{ p: 4, mb: 3 }}>
        <form id="project-management-form" noValidate onSubmit={handleSubmit}>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            {/* Input Source */}
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, md: 5 }}>
                <TextField
                  fullWidth
                  required
                  label="Project Name"
                  value={formData.project_name || ''}
                  error={Boolean(errors.project_name)}
                  helperText={errors.project_name}
                  onChange={(e) => {
                    setFormData({ ...formData, project_name: e.target.value });
                    if (e.target.value.trim()) setErrors((prev) => ({ ...prev, project_name: undefined }));
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <FormControl fullWidth>
                  <InputLabel>Input Source</InputLabel>
                  <Select
                    label="Input Source"
                    value={formData.input_source || ''}
                    onChange={(e) => setFormData({ ...formData, input_source: e.target.value as any })}
                  >
                    <MenuItem value="">None</MenuItem>
                    <MenuItem value="Sales Order">Sales Order</MenuItem>
                    <MenuItem value="Won Tender">Won Tender</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={formData.status || 'Ongoing'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    <MenuItem value="Open">Open</MenuItem>
                    <MenuItem value="Ongoing">Ongoing</MenuItem>
                    <MenuItem value="On Hold">On Hold</MenuItem>
                    <MenuItem value="Completed">Completed</MenuItem>
                    <MenuItem value="Cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {formData.input_source === 'Sales Order' && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Sales Order Reference"
                    value={formData.sales_order || ''}
                    onChange={(e) => setFormData({ ...formData, sales_order: e.target.value })}
                  />
                </Grid>
              )}

              {formData.input_source === 'Won Tender' && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <Autocomplete
                    fullWidth
                    options={wonTenders}
                    getOptionLabel={(opt) => `${opt.tender_number} - ${opt.department_name}`}
                    value={wonTenders.find((t) => t.name === formData.won_tender) || null}
                    onChange={(_, val) => handleWonTenderSelect(val?.name || '')}
                    renderInput={(params) => <TextField {...params} label="Won Tender" />}
                  />
                </Grid>
              )}
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Project Record */}
            <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 700, mb: 2, display: 'block' }}>
              Project Record
            </Typography>
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Autocomplete
                  fullWidth
                  options={clientOptions}
                  getOptionLabel={(opt) => opt.first_name || opt.name || ''}
                  value={clientOptions.find((c) => c.name === formData.client) || null}
                  onChange={(_, val) => {
                    const loc = [val?.city, val?.state, val?.country].filter(Boolean).join(', ');
                    setFormData({
                      ...formData,
                      client: val?.name || '',
                      client_name: val?.first_name || val?.name || formData.client_name || '',
                      client_location: formData.client_location || loc,
                    });
                  }}
                  renderInput={(params) => <TextField {...params} label="Client" />}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Client Name"
                  value={formData.client_name || ''}
                  error={Boolean(errors.client_name)}
                  helperText={errors.client_name}
                  onChange={(e) => {
                    setFormData({ ...formData, client_name: e.target.value });
                    if (e.target.value.trim()) setErrors((prev) => ({ ...prev, client_name: undefined }));
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Client Location"
                  value={formData.client_location || ''}
                  onChange={(e) => setFormData({ ...formData, client_location: e.target.value })}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Client Contact Person"
                  value={formData.client_contact_person || ''}
                  onChange={(e) => setFormData({ ...formData, client_contact_person: e.target.value })}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Order Value"
                  value={formData.order_value ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order_value: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <DatePicker
                  label="PO Date"
                  format="DD-MM-YYYY"
                  value={formData.po_date ? dayjs(formData.po_date) : null}
                  onChange={(val) => setFormData({ ...formData, po_date: val ? val.format('YYYY-MM-DD') : '' })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <DatePicker
                  label="Delivery Due Date"
                  format="DD-MM-YYYY"
                  value={formData.delivery_due_date ? dayjs(formData.delivery_due_date) : null}
                  onChange={(val) =>
                    setFormData({ ...formData, delivery_due_date: val ? val.format('YYYY-MM-DD') : '' })
                  }
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>BG (Yes / No)</InputLabel>
                  <Select
                    label="BG (Yes / No)"
                    value={formData.bg_required || 'No'}
                    onChange={(e) => setFormData({ ...formData, bg_required: e.target.value as 'Yes' | 'No' })}
                  >
                    <MenuItem value="No">No</MenuItem>
                    <MenuItem value="Yes">Yes</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>LD (Yes / No)</InputLabel>
                  <Select
                    label="LD (Yes / No)"
                    value={formData.ld_applicable || 'No'}
                    onChange={(e) => setFormData({ ...formData, ld_applicable: e.target.value as 'Yes' | 'No' })}
                  >
                    <MenuItem value="No">No</MenuItem>
                    <MenuItem value="Yes">Yes</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Special Clauses"
                  value={formData.special_clauses || ''}
                  onChange={(e) => setFormData({ ...formData, special_clauses: e.target.value })}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Project Tasks & Weightage */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                  Project Tasks & Weightage
                </Typography>
                <Label color="info">Total Weightage: {totalWeightage}%</Label>
              </Stack>

              <Button
                size="small"
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddTask}
                disabled={submitting}
                sx={{ bgcolor: '#08a3cd', color: 'common.white', '&:hover': { bgcolor: '#068fb3' } }}
              >
                Add Task
              </Button>
            </Stack>

            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'background.neutral' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Task Title</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 130 }}>Weightage (%)</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 220 }}>Assigned To</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 140 }}>Due Date</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 130 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projectTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">
                        No tasks added yet. Click &quot;+ Add Task&quot; to create a task for this project.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  projectTasks.map((task) => (
                    <TableRow key={task.name} hover>
                      <TableCell>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {task.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {task.name}
                          {task.parent_task ? ` • Sub-task of ${task.parent_task}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {task.weightage ? `${task.weightage}%` : '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {task.assignees?.length
                            ? task.assignees.map((a) => a.employee_name || a.employee).join(', ')
                            : '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {task.due_date ? fDate(task.due_date) : '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Label
                          color={
                            task.status === 'Completed'
                              ? 'success'
                              : task.status === 'In Progress'
                                ? 'warning'
                                : task.status === 'Reopened'
                                  ? 'error'
                                  : 'info'
                          }
                        >
                          {task.status || 'Open'}
                        </Label>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => {
                            setEditingTask(task);
                            setOpenTaskDialog(true);
                          }}
                        >
                          <Iconify icon="solar:pen-bold" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDeleteTask(task.name)}>
                          <Iconify icon="solar:trash-bin-trash-bold" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </LocalizationProvider>
        </form>
      </Card>

      <TaskNewEditForm
        open={openTaskDialog}
        onClose={() => {
          setOpenTaskDialog(false);
          setEditingTask(null);
        }}
        currentTask={editingTask}
        initialValues={projectId ? { project: projectId } : undefined}
        lockProject
        projectName={formData.project_name}
        onSuccess={() => {
          if (projectId) loadProjectTasks(projectId);
        }}
      />

      <ConfirmDialog
        open={openSaveConfirm}
        onClose={() => !submitting && setOpenSaveConfirm(false)}
        title="Save Project & Add Task"
        content="This project needs to be saved before adding tasks. Do you want to save the project and create a task now?"
        icon="solar:check-circle-bold"
        iconColor="#02c281"
        action={
          <Button
            variant="contained"
            onClick={handleConfirmSaveAndAddTask}
            disabled={submitting}
            sx={{ bgcolor: '#02c281', color: 'common.white', '&:hover': { bgcolor: '#029f69' } }}
          >
            {submitting ? 'Saving...' : 'Save & Add Task'}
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
