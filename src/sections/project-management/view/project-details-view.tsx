import { IoMdArrowBack } from 'react-icons/io';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  HiOutlineUser,
  HiOutlineMapPin,
  HiOutlineArrowPath,
  HiOutlineLockClosed,
  HiOutlineCheckCircle,
  HiOutlineShieldCheck,
  HiOutlineCalendarDays,
  HiOutlineDocumentText,
  HiOutlineCurrencyRupee,
  HiOutlineArrowUturnLeft,
  HiOutlineBuildingOffice2,
  HiOutlineClipboardDocumentList,
} from 'react-icons/hi2';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import AvatarGroup from '@mui/material/AvatarGroup';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';
import { getInitials } from 'src/utils/string';
import { stringToColor, stringToDarkColor } from 'src/utils/color-utils';

import { DashboardContent } from 'src/layouts/dashboard';
import {
  getProjectManagement,
  type ProjectManagement,
} from 'src/api/project-management';
import {
  type TaskManager,
  deleteTaskManager,
  fetchTaskManagerList,
  getTaskManagerPermissions,
} from 'src/api/task-manager';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { TaskNewEditForm } from 'src/sections/task-manager/task-new-edit-form';
import TaskDetailsDialog from 'src/sections/task-manager/kanban/task-details-dialog';

// ----------------------------------------------------------------------

const TABS = [
  { value: 'all', label: 'All Tasks', icon: <HiOutlineClipboardDocumentList size={18} /> },
  { value: 'ongoing', label: 'Ongoing Task', icon: <HiOutlineArrowPath size={18} /> },
  { value: 'completed', label: 'Completed Task', icon: <HiOutlineCheckCircle size={18} /> },
  { value: 'closed', label: 'Closed Task', icon: <HiOutlineLockClosed size={18} /> },
  { value: 'reopened', label: 'Reopened Task', icon: <HiOutlineArrowUturnLeft size={18} /> },
];

function SectionHeader({ title }: { title: string }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Typography variant="overline" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '13px' }}>
        {title}
      </Typography>
    </Stack>
  );
}

function DetailItem({
  label,
  value,
  subValue,
  icon,
}: {
  label: string;
  value?: string | number | null;
  subValue?: string | null;
  icon: React.ReactNode;
}) {
  return (
    <Box sx={{ pb: 2, borderBottom: (themeVar) => `1px dashed ${alpha(themeVar.palette.grey[500], 0.2)}` }}>
      <Typography
        variant="caption"
        sx={{
          color: '#2081C3',
          fontWeight: 800,
          textTransform: 'uppercase',
          mb: 0.75,
          display: 'block',
          fontSize: 11,
          letterSpacing: 0.5,
        }}
      >
        {label}
      </Typography>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box sx={{ color: 'text.secondary', opacity: 0.8, display: 'flex', alignItems: 'center' }}>
          {icon}
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }} noWrap>
            {value !== undefined && value !== null && value !== '' ? value : '-'}
          </Typography>
          {subValue && (
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
              {subValue}
            </Typography>
          )}
        </Box>
      </Stack>
    </Box>
  );
}

export function ProjectDetailsView() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const theme = useTheme();
  const router = useRouter();
  const decodedId = id ? decodeURIComponent(id) : '';

  const [currentTab, setCurrentTab] = useState<'all' | 'ongoing' | 'completed' | 'closed' | 'reopened'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [project, setProject] = useState<ProjectManagement | null>(null);
  const [projectTasks, setProjectTasks] = useState<TaskManager[]>([]);
  const [taskPermissions, setTaskPermissions] = useState({ read: true, write: true, create: true, delete: true });
  const [openTaskDialog, setOpenTaskDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskManager | null>(null);
  const [initialTaskValues, setInitialTaskValues] = useState<Partial<TaskManager> | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskManager | null>(null);
  const [openTaskDetails, setOpenTaskDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const loadTasks = useCallback(async () => {
    if (!decodedId) return;
    try {
      const list = await fetchTaskManagerList([['Task Manager', 'project', '=', decodedId]]);
      setProjectTasks(list);
    } catch (error) {
      console.error('Failed to load project tasks:', error);
    }
  }, [decodedId]);

  const loadProject = useCallback(async () => {
    if (!decodedId) return;
    try {
      setLoading(true);
      const [doc, tasks, perms] = await Promise.all([
        getProjectManagement(decodedId),
        fetchTaskManagerList([['Task Manager', 'project', '=', decodedId]]),
        getTaskManagerPermissions(),
      ]);
      setProject(doc);
      setProjectTasks(tasks);
      setTaskPermissions(perms);
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to load project', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [decodedId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (project && searchParams.get('add_task') === '1') {
      setEditingTask(null);
      setInitialTaskValues({ project: project.name });
      setOpenTaskDialog(true);
      setSearchParams({}, { replace: true });
    }
  }, [project, searchParams, setSearchParams]);

  const displayedTasks = projectTasks.filter((t) => {
    if (currentTab === 'ongoing') return t.status === 'Open' || t.status === 'In Progress' || t.status === 'On Hold';
    if (currentTab === 'completed') return t.status === 'Completed';
    if (currentTab === 'closed') return (t.status as string) === 'Closed' || Boolean(t.closed_on);
    if (currentTab === 'reopened') return t.status === 'Reopened';
    return true;
  });

  const totalWeightage = projectTasks.reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);
  const completedTasks = projectTasks.filter(
    (t) => t.status === 'Completed' || (t.status as string) === 'Closed'
  );
  const completedCount = completedTasks.length;
  const completedWeightage = completedTasks.reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);
  const remainingAllocation = Math.max(0, 100 - totalWeightage);
  const completedBarWidth = Math.min(100, Math.max(0, completedWeightage));

  const handleOpenAddTask = () => {
    if (!project) return;
    setEditingTask(null);
    setInitialTaskValues({ project: project.name });
    setOpenTaskDialog(true);
  };

  const handleDeleteTask = async (taskName: string) => {
    try {
      await deleteTaskManager(taskName);
      setSnackbar({ open: true, message: 'Task deleted successfully', severity: 'success' });
      loadTasks();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to delete task', severity: 'error' });
    }
  };

  if (loading) {
    return (
      <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
          <CircularProgress sx={{ color: '#08a3cd' }} />
        </Box>
      </DashboardContent>
    );
  }

  if (!project) {
    return (
      <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
        <Typography variant="h6">Project not found</Typography>
      </DashboardContent>
    );
  }

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Project Profile</Typography>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<IoMdArrowBack size={20} />}
            onClick={() => router.push('/projects')}
            sx={{ borderRadius: 1.5, fontWeight: 600, textTransform: 'none', px: 2.5 }}
          >
            Go Back
          </Button>
          <Button
            variant="contained"
            startIcon={<Iconify icon="solar:pen-bold" />}
            onClick={() => router.push(`/projects/${encodeURIComponent(project.name)}/edit`)}
            sx={{
              borderRadius: 1.5,
              bgcolor: '#08a3cd',
              color: 'common.white',
              '&:hover': { bgcolor: '#068fb3' },
            }}
          >
            Edit
          </Button>
        </Stack>
      </Box>

      <Card sx={{ overflow: 'hidden', borderRadius: 2 }}>
        <Box sx={{ display: 'flex', minHeight: '75vh', flexDirection: { xs: 'column', md: 'row' } }}>
          {/* Left Sidebar: Project Information */}
          <Box
            sx={{
              width: { xs: '100%', md: 320 },
              flexShrink: 0,
              borderRight: { xs: 'none', md: `1px solid ${theme.palette.divider}` },
              borderBottom: { xs: `1px solid ${theme.palette.divider}`, md: 'none' },
              bgcolor: alpha(theme.palette.grey[500], 0.02),
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Box sx={{ p: 4, flexGrow: 1 }}>
              <Stack spacing={4}>
                {/* Project Identity */}
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
                    {project.project_name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '14px', mb: 1 }}>
                    ID: {project.name}
                  </Typography>
                  <Label
                    color={
                      project.status === 'Completed'
                        ? 'success'
                        : project.status === 'Ongoing'
                          ? 'info'
                          : project.status === 'On Hold'
                            ? 'warning'
                            : project.status === 'Cancelled'
                              ? 'error'
                              : 'default'
                    }
                  >
                    {project.status || 'Ongoing'}
                  </Label>
                </Box>

                <Divider sx={{ borderStyle: 'dashed' }} />

                {/* Project Information */}
                <Box>
                  <SectionHeader title="Project Information" />
                  <Stack spacing={2.5} sx={{ mt: 2.5 }}>
                    <DetailItem
                      label="Client"
                      value={project.client_name}
                      subValue={project.client || null}
                      icon={<HiOutlineBuildingOffice2 size={20} />}
                    />
                    <DetailItem
                      label="Client Location"
                      value={project.client_location}
                      icon={<HiOutlineMapPin size={20} />}
                    />
                    <DetailItem
                      label="Contact Person"
                      value={project.client_contact_person}
                      icon={<HiOutlineUser size={20} />}
                    />
                    <DetailItem
                      label="Order Value"
                      value={project.order_value ? `₹${Number(project.order_value).toLocaleString()}` : '-'}
                      icon={<HiOutlineCurrencyRupee size={20} />}
                    />
                    <DetailItem
                      label="Project Category"
                      value={project.project_category || '-'}
                      icon={<HiOutlineDocumentText size={20} />}
                    />
                    <DetailItem
                      label="Project Start / Delivery Due"
                      value={project.delivery_due_date ? fDate(project.delivery_due_date) : '-'}
                      subValue={
                        [
                          project.project_start_date ? `Start: ${fDate(project.project_start_date)}` : null,
                          project.project_duration ? `Duration: ${project.project_duration}` : null,
                          project.po_date ? `PO: ${fDate(project.po_date)}` : null,
                        ]
                          .filter(Boolean)
                          .join('  •  ') || null
                      }
                      icon={<HiOutlineCalendarDays size={20} />}
                    />
                    <DetailItem
                      label="Input Source"
                      value={project.input_source || '-'}
                      subValue={project.won_tender || project.sales_order || null}
                      icon={<HiOutlineDocumentText size={20} />}
                    />
                    <DetailItem
                      label="BG / LD"
                      value={`BG: ${project.bg_required || 'No'}  •  LD: ${project.ld_applicable || 'No'}`}
                      icon={<HiOutlineShieldCheck size={20} />}
                    />
                  </Stack>
                </Box>

                {/* Special Clauses */}
                <Box>
                  <SectionHeader title="Special Clauses" />
                  <Typography
                    variant="body2"
                    sx={{
                      mt: 1.5,
                      color: 'text.secondary',
                      fontWeight: 600,
                      fontStyle: project.special_clauses ? 'normal' : 'italic',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {project.special_clauses || 'No special clauses added'}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Box>

          {/* Right Main Content: Tabs + Summary Cards + Tasks Table */}
          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', width: { xs: '100%', md: 'calc(100% - 320px)' } }}>
            <Box
              sx={{
                borderBottom: 1,
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: { xs: 'wrap', sm: 'nowrap' },
                gap: 1.5,
                pr: { xs: 2, sm: 3 },
              }}
            >
              <Tabs
                value={currentTab}
                onChange={(_, newValue) => {
                  setCurrentTab(newValue);
                  setPage(0);
                }}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  flex: 1,
                  minWidth: 0,
                  pl: { xs: 2, sm: 3 },
                  pr: 1,
                  '& .MuiTab-root': {
                    minHeight: 60,
                    fontWeight: 600,
                    fontSize: 14,
                    color: 'text.primary',
                    '&.Mui-selected': { color: 'primary.main', fontWeight: 700 },
                  },
                  '& .MuiTabs-indicator': {
                    height: 3,
                    borderRadius: '3px 3px 0 0',
                  },
                }}
              >
                {TABS.map((tab) => (
                  <Tab
                    key={tab.value}
                    value={tab.value}
                    label={tab.label}
                    icon={tab.icon}
                    iconPosition="start"
                  />
                ))}
              </Tabs>

              <Button
                size="small"
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddTask}
                sx={{
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  ml: { xs: 2, sm: 0 },
                  mb: { xs: 1.5, sm: 0 },
                  borderRadius: 1.5,
                  bgcolor: '#02c281',
                  color: 'common.white',
                  fontWeight: 600,
                  px: 2,
                  py: 0.75,
                  '&:hover': { bgcolor: '#029f69' },
                }}
              >
                Add Task
              </Button>
            </Box>

            <Box sx={{ flexGrow: 1, p: 4, bgcolor: 'background.paper', overflow: 'auto' }}>
              {/* Project Status Progress Bar — Only for All Tasks */}
              {currentTab === 'all' && (
                <Card
                  sx={{
                    p: 2.5,
                    mb: 3,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #ffffff 0%, #f4f9ff 100%)',
                    boxShadow: '0 8px 28px rgba(15, 23, 42, 0.06)',
                    border: `1px solid ${alpha('#1976d2', 0.1)}`,
                  }}
                >
                  {/* Header Row */}
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems={{ xs: 'flex-start', md: 'center' }}
                    justifyContent="space-between"
                    spacing={2}
                    sx={{ mb: 2 }}
                  >
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box
                        component="img"
                        src="/assets/icons/glass/project-completion.png"
                        alt="Project Completion"
                        sx={{
                          width: 84,
                          height: 68,
                          objectFit: 'contain',
                          mixBlendMode: 'multiply',
                          flexShrink: 0,
                        }}
                      />

                      <Box>
                        <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap">
                          <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            Project Completion
                          </Typography>
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.75,
                              px: 1.4,
                              py: 0.45,
                              borderRadius: 10,
                              bgcolor:
                                completedBarWidth >= 100
                                  ? alpha('#02c281', 0.14)
                                  : totalWeightage > 0
                                    ? alpha('#1976d2', 0.12)
                                    : alpha(theme.palette.grey[500], 0.14),
                              color:
                                completedBarWidth >= 100
                                  ? '#059669'
                                  : totalWeightage > 0
                                    ? '#1565c0'
                                    : 'text.secondary',
                            }}
                          >
                            <Box
                              sx={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                bgcolor: 'currentColor',
                              }}
                            />
                            <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.72rem', letterSpacing: 0.4 }}>
                              {completedBarWidth >= 100
                                ? 'COMPLETED'
                                : totalWeightage > 0
                                  ? 'IN PROGRESS'
                                  : 'NOT STARTED'}
                            </Typography>
                          </Box>
                        </Stack>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.4 }}>
                          Overall project progress and task allocation
                        </Typography>
                      </Box>
                    </Stack>

                    {/* Right Blue Gradient Donut Banner */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={2}
                      sx={{
                        px: 2.5,
                        py: 1.35,
                        borderRadius: 2.5,
                        background:
                          completedBarWidth >= 100
                            ? 'linear-gradient(135deg, #10b981 0%, #047857 100%)'
                            : 'linear-gradient(135deg, #1e90ff 0%, #0b4db8 100%)',
                        boxShadow:
                          completedBarWidth >= 100
                            ? '0 8px 20px rgba(16, 185, 129, 0.28)'
                            : '0 8px 20px rgba(25, 118, 210, 0.28)',
                        color: '#ffffff',
                        flexShrink: 0,
                      }}
                    >
                      <Box sx={{ position: 'relative', display: 'inline-flex', width: 54, height: 54 }}>
                        <CircularProgress
                          variant="determinate"
                          value={100}
                          size={54}
                          thickness={4.5}
                          sx={{
                            color: 'rgba(255, 255, 255, 0.24)',
                            position: 'absolute',
                            left: 0,
                          }}
                        />
                        <CircularProgress
                          variant="determinate"
                          value={completedBarWidth}
                          size={54}
                          thickness={4.5}
                          sx={{
                            color: '#ffffff',
                            '& .MuiCircularProgress-circle': {
                              strokeLinecap: 'round',
                            },
                          }}
                        />
                        <Box
                          sx={{
                            inset: 0,
                            position: 'absolute',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ffffff' }}>
                            {completedWeightage}%
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ height: 34, width: '1px', bgcolor: 'rgba(255, 255, 255, 0.24)' }} />

                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
                          Overall Completion
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.88)', fontWeight: 500 }}>
                          {completedBarWidth >= 100
                            ? 'All tasks done! 🎉'
                            : completedWeightage > 0
                              ? 'Keep going! 🎯'
                              : 'Ready to start! 🚀'}
                        </Typography>
                      </Box>
                    </Stack>
                  </Stack>

                  {/* Progress Bar Row (Completed Only) */}
                  <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2.25 }}>
                    <Tooltip title={`Completed: ${completedWeightage}%`}>
                      <Box
                        sx={{
                          flex: 1,
                          height: 18,
                          borderRadius: 9,
                          bgcolor: '#e8eef7',
                          overflow: 'hidden',
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Box
                          sx={{
                            width: `${completedBarWidth}%`,
                            height: '100%',
                            borderRadius: 9,
                            background:
                              completedBarWidth >= 100
                                ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                                : 'linear-gradient(90deg, #0072ff 0%, #00c6ff 100%)',
                            transition: 'width 0.4s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            pr: completedBarWidth >= 8 ? 1 : 0,
                          }}
                        >
                          {completedBarWidth >= 8 && (
                            <Typography
                              variant="caption"
                              sx={{
                                color: '#ffffff',
                                fontWeight: 800,
                                fontSize: '0.68rem',
                                lineHeight: 1,
                              }}
                            >
                              {completedWeightage}%
                            </Typography>
                          )}
                        </Box>
                        {completedBarWidth < 8 && (
                          <Typography
                            variant="caption"
                            sx={{
                              ml: 1,
                              color: 'text.secondary',
                              fontWeight: 700,
                              fontSize: '0.68rem',
                              lineHeight: 1,
                            }}
                          >
                            {completedWeightage}%
                          </Typography>
                        )}
                      </Box>
                    </Tooltip>
                    <Typography
                      variant="body2"
                      sx={{ color: 'text.primary', fontWeight: 700, whiteSpace: 'nowrap' }}
                    >
                      {completedCount} of {projectTasks.length} {projectTasks.length === 1 ? 'Task' : 'Tasks'}
                    </Typography>
                  </Stack>

                  {/* 3 Pastel-Curved Mini Stat Cards */}
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 2,
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                    }}
                  >
                    {/* Completed */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.75}
                      sx={{
                        px: 2.25,
                        py: 1.5,
                        borderRadius: 2,
                        position: 'relative',
                        overflow: 'hidden',
                        background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                        border: '1px solid rgba(16, 185, 129, 0.14)',
                        '&::after': {
                          content: '""',
                          position: 'absolute',
                          right: -18,
                          bottom: -24,
                          width: 90,
                          height: 90,
                          borderRadius: '50%',
                          bgcolor: 'rgba(16, 185, 129, 0.14)',
                          pointerEvents: 'none',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: '#10b981',
                          color: '#ffffff',
                          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                          flexShrink: 0,
                          zIndex: 1,
                        }}
                      >
                        <Iconify icon="solar:check-circle-bold" width={22} />
                      </Box>
                      <Box sx={{ minWidth: 0, zIndex: 1 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>
                          Completed
                        </Typography>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {completedWeightage}%
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>|</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {completedCount} {completedCount === 1 ? 'Task' : 'Tasks'}
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>

                    {/* Allocated */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.75}
                      sx={{
                        px: 2.25,
                        py: 1.5,
                        borderRadius: 2,
                        position: 'relative',
                        overflow: 'hidden',
                        background: 'linear-gradient(135deg, #f0f7ff 0%, #dbeafe 100%)',
                        border: '1px solid rgba(37, 99, 235, 0.14)',
                        '&::after': {
                          content: '""',
                          position: 'absolute',
                          right: -18,
                          bottom: -24,
                          width: 90,
                          height: 90,
                          borderRadius: '50%',
                          bgcolor: 'rgba(37, 99, 235, 0.12)',
                          pointerEvents: 'none',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: alpha('#2563eb', 0.14),
                          color: '#2563eb',
                          flexShrink: 0,
                          zIndex: 1,
                        }}
                      >
                        <Iconify icon={"solar:pie-chart-2-bold" as any} width={22} />
                      </Box>
                      <Box sx={{ minWidth: 0, zIndex: 1 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>
                          Allocated
                        </Typography>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {totalWeightage}%
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>|</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            Weightage
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>

                    {/* Remaining */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.75}
                      sx={{
                        px: 2.25,
                        py: 1.5,
                        borderRadius: 2,
                        position: 'relative',
                        overflow: 'hidden',
                        background: 'linear-gradient(135deg, #faf5ff 0%, #ede9fe 100%)',
                        border: '1px solid rgba(124, 58, 237, 0.14)',
                        '&::after': {
                          content: '""',
                          position: 'absolute',
                          right: -18,
                          bottom: -24,
                          width: 90,
                          height: 90,
                          borderRadius: '50%',
                          bgcolor: 'rgba(124, 58, 237, 0.14)',
                          pointerEvents: 'none',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: alpha('#7c3aed', 0.14),
                          color: '#7c3aed',
                          flexShrink: 0,
                          zIndex: 1,
                        }}
                      >
                        <Iconify icon={"solar:history-bold" as any} width={22} />
                      </Box>
                      <Box sx={{ minWidth: 0, zIndex: 1 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>
                          Remaining
                        </Typography>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {remainingAllocation}%
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>|</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            Weightage
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>
                  </Box>
                </Card>
              )}

              {/* Tasks Table */}
              <Card
                sx={{
                  borderRadius: 2,
                  boxShadow: (themeVar) => themeVar.customShadows?.z8 || '0 4px 20px rgba(0,0,0,0.06)',
                  border: `1px solid ${alpha(theme.palette.grey[500], 0.12)}`,
                }}
              >
                <TableContainer>
                  <Table sx={{ borderCollapse: 'collapse' }}>
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'background.neutral' }}>
                        <TableCell align="center" sx={{ fontWeight: 700, width: 70 }}>S.No</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Task Title</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 120 }}>Weightage</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Assigned To</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 130 }}>Due Date</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 120 }}>Status</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, width: 190 }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {displayedTasks.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                            <Typography variant="body2" color="text.secondary">
                              {currentTab === 'all'
                                ? 'No tasks created for this project yet. Click "+ Add Task" to create one.'
                                : `No ${TABS.find((t) => t.value === currentTab)?.label.toLowerCase() || 'tasks'} found.`}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        displayedTasks
                          .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                          .map((task, idx) => (
                            <TableRow key={task.name} hover>
                              <TableCell align="center">
                                <Box
                                  sx={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: '50%',
                                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                                    color: 'primary.main',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: 13,
                                  }}
                                >
                                  {page * rowsPerPage + idx + 1}
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography
                                  variant="subtitle2"
                                  sx={{ fontWeight: 700, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
                                  onClick={() => {
                                    setSelectedTask(task);
                                    setOpenTaskDetails(true);
                                  }}
                                >
                                  {task.title}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {task.name}
                                  {task.parent_task ? ` • Parent: ${task.parent_task}` : ''}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                  {task.weightage ? `${task.weightage}%` : '-'}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                {!task.assignees?.length ? (
                                  <Typography variant="body2" color="text.secondary">-</Typography>
                                ) : task.assignees.length === 1 ? (
                                  <Tooltip title={task.assignees[0].employee_name || task.assignees[0].user || task.assignees[0].employee}>
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                                      <Avatar
                                        alt={task.assignees[0].employee_name}
                                        src={task.assignees[0].profile_pic}
                                        sx={{
                                          width: 28,
                                          height: 28,
                                          fontSize: 11,
                                          bgcolor: stringToColor(
                                            task.assignees[0].employee_name || task.assignees[0].user || task.assignees[0].employee
                                          ),
                                          color: stringToDarkColor(
                                            task.assignees[0].employee_name || task.assignees[0].user || task.assignees[0].employee
                                          ),
                                          fontWeight: 800,
                                        }}
                                      >
                                        {getInitials(
                                          task.assignees[0].employee_name || task.assignees[0].user || task.assignees[0].employee
                                        )}
                                      </Avatar>
                                      <Typography
                                        variant="body2"
                                        sx={{
                                          fontWeight: 600,
                                          fontSize: '0.825rem',
                                          maxWidth: 120,
                                          color: 'text.primary',
                                        }}
                                        noWrap
                                      >
                                        {task.assignees[0].employee_name}
                                      </Typography>
                                    </Box>
                                  </Tooltip>
                                ) : (
                                  <AvatarGroup
                                    max={3}
                                    sx={{
                                      justifyContent: 'flex-end',
                                      '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 10, border: 'none' },
                                    }}
                                  >
                                    {task.assignees.map((a) => (
                                      <Tooltip key={a.employee} title={a.employee_name || a.user || a.employee}>
                                        <Avatar
                                          alt={a.employee_name}
                                          src={a.profile_pic}
                                          sx={{
                                            bgcolor: stringToColor(a.employee_name || a.user || a.employee),
                                            color: stringToDarkColor(a.employee_name || a.user || a.employee),
                                            fontWeight: 'bold',
                                          }}
                                        >
                                          {getInitials(a.employee_name || a.user || a.employee)}
                                        </Avatar>
                                      </Tooltip>
                                    ))}
                                  </AvatarGroup>
                                )}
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
                                <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                  <IconButton
                                    size="small"
                                    color="info"
                                    onClick={() => {
                                      setSelectedTask(task);
                                      setOpenTaskDetails(true);
                                    }}
                                  >
                                    <Iconify icon="solar:eye-bold" />
                                  </IconButton>
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    onClick={() => {
                                      setEditingTask(task);
                                      setInitialTaskValues(null);
                                      setOpenTaskDialog(true);
                                    }}
                                  >
                                    <Iconify icon="solar:pen-bold" />
                                  </IconButton>
                                  <IconButton size="small" color="error" onClick={() => handleDeleteTask(task.name)}>
                                    <Iconify icon="solar:trash-bin-trash-bold" />
                                  </IconButton>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                <TablePagination
                  component="div"
                  count={displayedTasks.length}
                  page={page}
                  rowsPerPage={rowsPerPage}
                  rowsPerPageOptions={[5, 10, 25]}
                  onPageChange={(_, newPage) => setPage(newPage)}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(0);
                  }}
                />
              </Card>
            </Box>
          </Box>
        </Box>
      </Card>

      <TaskNewEditForm
        open={openTaskDialog}
        onClose={() => {
          setOpenTaskDialog(false);
          setEditingTask(null);
          setInitialTaskValues(null);
        }}
        currentTask={editingTask}
        initialValues={initialTaskValues}
        lockProject
        projectName={project.project_name}
        onSuccess={loadTasks}
      />

      <TaskDetailsDialog
        open={openTaskDetails}
        task={selectedTask}
        onClose={() => {
          setOpenTaskDetails(false);
          setSelectedTask(null);
        }}
        onEdit={() => {
          if (selectedTask) {
            setOpenTaskDetails(false);
            setEditingTask(selectedTask);
            setInitialTaskValues(null);
            setOpenTaskDialog(true);
          }
        }}
        onDelete={() => {
          if (selectedTask) {
            setOpenTaskDetails(false);
            handleDeleteTask(selectedTask.name);
            setSelectedTask(null);
          }
        }}
        onSuccess={() => {
          loadTasks();
          setOpenTaskDetails(false);
        }}
        permissions={taskPermissions}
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
