import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { FaClock, FaFolderOpen, FaCircleCheck, FaChartColumn } from 'react-icons/fa6';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Autocomplete from '@mui/material/Autocomplete';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { getDoctypeList } from 'src/api/leads';
import { type TaskManager, fetchTaskManagerList } from 'src/api/task-manager';
import { type ProjectManagement, fetchProjectManagements } from 'src/api/project-management';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

import { HRKpiCard } from './hr-kpi-card';

// ----------------------------------------------------------------------

type ProjectRowWithStats = ProjectManagement & {
  allocatedWeightage: number;
  completedWeightage: number;
  totalTasks: number;
  completedTasks: number;
  daysLeft: number | null;
  isDeadlineNear: boolean;
};

export function ProjectManagementDashboardSection() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();

  const hasProjectManagerRole = Boolean(
    user?.roles?.some((r: string) => r.toLowerCase() === 'project manager')
  );

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ProjectRowWithStats[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterTab, setFilterTab] = useState<'all' | 'ongoing' | 'deadline_near' | 'completed'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    if (!hasProjectManagerRole) return;

    let active = true;
    setLoading(true);

    Promise.all([
      fetchProjectManagements({ page: 1, page_size: 200 }),
      fetchTaskManagerList(),
      getDoctypeList('Project Category', ['name', 'category_name']).catch(() => []),
    ])
      .then(([projRes, tasks, cats]) => {
        if (!active) return;
        const catNames = (cats || [])
          .map((c: any) => c.category_name || c.name)
          .filter(Boolean);
        setCategoryOptions(Array.from(new Set(catNames)));

        const tasksByProject: Record<string, TaskManager[]> = {};
        tasks.forEach((t) => {
          if (t.project) {
            if (!tasksByProject[t.project]) tasksByProject[t.project] = [];
            tasksByProject[t.project].push(t);
          }
        });

        const today = dayjs().startOf('day');
        const enriched: ProjectRowWithStats[] = (projRes.data || []).map((proj) => {
          const projTasks = tasksByProject[proj.name] || [];
          const allocatedWeightage = projTasks.reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);
          const completedList = projTasks.filter(
            (t) => t.status === 'Completed' || (t.status as string) === 'Closed'
          );
          const completedWeightage = completedList.reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);
          const daysLeft = proj.delivery_due_date
            ? dayjs(proj.delivery_due_date).startOf('day').diff(today, 'day')
            : null;
          const status = proj.status || 'Ongoing';
          const isDeadlineNear =
            status !== 'Completed' && status !== 'Cancelled' && daysLeft !== null && daysLeft <= 7;

          return {
            ...proj,
            status,
            allocatedWeightage,
            completedWeightage,
            totalTasks: projTasks.length,
            completedTasks: completedList.length,
            daysLeft,
            isDeadlineNear,
          };
        });

        setRows(enriched);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });

    // eslint-disable-next-line consistent-return
    return () => {
      active = false;
    };
  }, [hasProjectManagerRole]);

  if (!hasProjectManagerRole) {
    return null;
  }

  const categoryRows =
    selectedCategory === 'all'
      ? rows
      : rows.filter((r) => r.project_category === selectedCategory);

  const ongoingCount = categoryRows.filter((r) => r.status === 'Ongoing' || r.status === 'Open').length;
  const deadlineNearCount = categoryRows.filter((r) => r.isDeadlineNear).length;
  const completedCount = categoryRows.filter((r) => r.status === 'Completed').length;
  const avgCompletion =
    categoryRows.length > 0
      ? Math.round(categoryRows.reduce((sum, r) => sum + Math.min(100, r.completedWeightage), 0) / categoryRows.length)
      : 0;

  const filteredRows = categoryRows.filter((r) => {
    if (filterTab === 'ongoing') return r.status === 'Ongoing' || r.status === 'Open';
    if (filterTab === 'deadline_near') return r.isDeadlineNear;
    if (filterTab === 'completed') return r.status === 'Completed';
    return true;
  });

  const paginatedRows = filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Card
      sx={{
        p: 3,
        mb: 3,
        border: (t) => `1px solid ${alpha(t.palette.grey[500], 0.08)}`,
        boxShadow: (t) => t.customShadows?.card,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Project Management Overview
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Track ongoing projects, upcoming deadlines, task weightages, and completion progress
          </Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
          <Autocomplete
            size="small"
            sx={{ minWidth: { xs: '100%', sm: 240 }, width: { sm: 240 } }}
            options={['All Categories', ...categoryOptions]}
            getOptionLabel={(opt) => opt || 'All Categories'}
            value={selectedCategory === 'all' ? 'All Categories' : selectedCategory}
            onChange={(_, val) => {
              setSelectedCategory(!val || val === 'All Categories' ? 'all' : val);
              setPage(0);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Categories"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: 40,
                    borderRadius: 99,
                    px: 1.5,
                    color: 'text.primary',
                    fontWeight: 500,
                    fontSize: '0.875rem',
                    bgcolor: 'common.white',
                    '& fieldset': {
                      borderColor: (t) => alpha(t.palette.grey[500], 0.32),
                    },
                    '&:hover': {
                      bgcolor: 'background.neutral',
                    },
                    '&:hover fieldset': {
                      borderColor: (t) => t.palette.grey[500],
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#08a3cd',
                    },
                    '& .MuiSvgIcon-root': {
                      color: 'text.secondary',
                    },
                  },
                }}
              />
            )}
          />
          <Button
            size="small"
            variant="outlined"
            endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={16} />}
            onClick={() => router.push('/projects')}
            sx={{
              height: 40,
              px: 2.25,
              borderRadius: 99,
              fontWeight: 700,
              color: '#08a3cd',
              borderColor: alpha('#08a3cd', 0.35),
              bgcolor: alpha('#08a3cd', 0.06),
              '&:hover': {
                bgcolor: alpha('#08a3cd', 0.12),
                borderColor: '#08a3cd',
              },
            }}
          >
            View All Projects
          </Button>
        </Stack>
      </Stack>

      {/* Summary KPI Cards */}
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          mb: 3,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
        }}
      >
        <HRKpiCard
          title="Ongoing Projects"
          total={ongoingCount}
          loading={loading}
          colorVariant="blue"
          icon={<FaFolderOpen />}
          badgeIcon="solar:folder-with-files-bold"
          badgeLabel="Active"
          subLabel="In progress"
          illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-ongoing-projects.png`}
          onClick={() => {
            setFilterTab('ongoing');
            setPage(0);
          }}
        />
        <HRKpiCard
          title="Deadline Near"
          total={deadlineNearCount}
          loading={loading}
          colorVariant="amber"
          icon={<FaClock />}
          badgeIcon="solar:alarm-bold"
          badgeLabel="Due Soon"
          subLabel="Within 7 days"
          illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-deadline-near.png`}
          onClick={() => {
            setFilterTab('deadline_near');
            setPage(0);
          }}
        />
        <HRKpiCard
          title="Completed Projects"
          total={completedCount}
          loading={loading}
          colorVariant="emerald"
          icon={<FaCircleCheck />}
          badgeIcon="solar:check-circle-bold"
          badgeLabel="Delivered"
          subLabel="Closed"
          illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-completed-projects.png`}
          onClick={() => {
            setFilterTab('completed');
            setPage(0);
          }}
        />
        <HRKpiCard
          title="Avg. Completion"
          total={`${avgCompletion}%`}
          loading={loading}
          colorVariant="purple"
          icon={<FaChartColumn />}
          badgeIcon="solar:chart-2-bold-duotone"
          badgeLabel={`${categoryRows.length} Projects`}
          subLabel="Overall progress"
          illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-avg-completion.png`}
          onClick={() => {
            setFilterTab('all');
            setPage(0);
          }}
        />
      </Box>

      {/* Project Overview Table */}
      <Card
        sx={{
          borderRadius: 2.5,
          boxShadow: (t) => t.customShadows?.card,
          border: (t) => `1px solid ${alpha(t.palette.grey[500], 0.12)}`,
          overflow: 'hidden',
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2.5 }}>
          <Tabs
            value={filterTab}
            onChange={(_, val) => {
              setFilterTab(val);
              setPage(0);
            }}
          >
            <Tab value="all" label={`All (${categoryRows.length})`} />
            <Tab value="ongoing" label={`Ongoing (${ongoingCount})`} />
            <Tab value="deadline_near" label={`Deadline Near (${deadlineNearCount})`} />
            <Tab value="completed" label={`Completed (${completedCount})`} />
          </Tabs>
        </Box>

        <TableContainer>
          <Table sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: 'background.neutral' }}>
                <TableCell align="center" sx={{ fontWeight: 700, width: 65 }}>S.No</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Project</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Delivery Due Date</TableCell>
                <TableCell sx={{ fontWeight: 700, width: 170 }}>Task Weightage</TableCell>
                <TableCell sx={{ fontWeight: 700, width: 220 }}>Project Completion</TableCell>
                <TableCell sx={{ fontWeight: 700, width: 130 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <CircularProgress size={28} sx={{ color: '#08a3cd' }} />
                  </TableCell>
                </TableRow>
              ) : paginatedRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No projects found for this filter.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRows.map((row, idx) => {
                  const completionWidth = Math.min(100, Math.max(0, row.completedWeightage));
                  return (
                    <TableRow
                      key={row.name}
                      hover
                      onClick={() => router.push(`/projects/${encodeURIComponent(row.name)}/view`)}
                      sx={{ cursor: 'pointer' }}
                    >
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
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {row.project_name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {row.name}
                          {row.client_name ? ` • ${row.client_name}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {row.delivery_due_date ? fDate(row.delivery_due_date) : '-'}
                          </Typography>
                          {row.isDeadlineNear && (
                            <Label color={row.daysLeft !== null && row.daysLeft < 0 ? 'error' : 'warning'}>
                              {row.daysLeft !== null && row.daysLeft < 0
                                ? 'Overdue'
                                : row.daysLeft === 0
                                  ? 'Due Today'
                                  : `${row.daysLeft}d left`}
                            </Label>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {row.allocatedWeightage}%{' '}
                          <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                            / 100%
                          </Box>
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {row.completedTasks} / {row.totalTasks} Tasks Done
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                          <Box
                            sx={{
                              flex: 1,
                              height: 8,
                              borderRadius: 4,
                              bgcolor: alpha(theme.palette.grey[500], 0.16),
                              overflow: 'hidden',
                            }}
                          >
                            <Box
                              sx={{
                                width: `${completionWidth}%`,
                                height: '100%',
                                borderRadius: 4,
                                background:
                                  completionWidth >= 100
                                    ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                                    : 'linear-gradient(90deg, #0072ff 0%, #00c6ff 100%)',
                              }}
                            />
                          </Box>
                          <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 36 }}>
                            {row.completedWeightage}%
                          </Typography>
                        </Stack>
                      </TableCell>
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
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={filteredRows.length}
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
    </Card>
  );
}
