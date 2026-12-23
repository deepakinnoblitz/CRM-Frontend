import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { FaClock, FaFolderOpen, FaCircleCheck, FaBusinessTime } from 'react-icons/fa6';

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
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { fetchProjectManagements } from 'src/api/project-management';
import { type TaskManager, fetchTaskManagerList } from 'src/api/task-manager';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { HRKpiCard } from './hr-kpi-card';

// ----------------------------------------------------------------------

export type WeeklyHoursSummary = {
  total_login_hours: number;
  weekly_target_hours: number;
  balance_hours: number;
  working_days: number;
  holiday_days: number;
};

type Props = {
  employeeId?: string;
  weeklyHoursSummary?: WeeklyHoursSummary;
};

const ONGOING_STATUSES = new Set(['Open', 'In Progress', 'Reopen', 'On Hold']);

export function EmployeeProjectSummarySection({ employeeId, weeklyHoursSummary }: Props) {
  const theme = useTheme();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskManager[]>([]);
  const [projectNameMap, setProjectNameMap] = useState<Record<string, string>>({});
  const [filterTab, setFilterTab] = useState<'all' | 'ongoing' | 'due_soon' | 'completed'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [list, projectsRes] = await Promise.all([
          fetchTaskManagerList(),
          fetchProjectManagements({ page: 1, page_size: 200 }).catch(() => ({ data: [] })),
        ]);
        const filtered = employeeId
          ? list.filter(
              (t: any) =>
                t.assigned_to === employeeId ||
                t.employee === employeeId ||
                (Array.isArray(t.assignees) &&
                  t.assignees.some(
                    (a: any) => a.employee === employeeId || a.user === employeeId || a.name === employeeId
                  ))
            )
          : list;
        if (active) {
          const pMap: Record<string, string> = {};
          (projectsRes.data || []).forEach((p: any) => {
            if (p.name) pMap[p.name] = p.project_name || p.name;
          });
          setProjectNameMap(pMap);
          setTasks(filtered);
        }
      } catch (err) {
        console.error('Failed to load employee project summary:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [employeeId]);

  const today = dayjs().startOf('day');

  const isDueSoonOrOverdue = (task: TaskManager) => {
    if (!task.due_date || task.status === 'Completed') return false;
    const diff = dayjs(task.due_date).startOf('day').diff(today, 'day');
    return diff <= 7;
  };

  const ongoingTasks = tasks.filter((t) => ONGOING_STATUSES.has(t.status || 'Open'));
  const completedTasks = tasks.filter((t) => t.status === 'Completed');
  const dueSoonTasks = tasks.filter(isDueSoonOrOverdue);
  const activeProjectsCount = new Set(
    ongoingTasks.map((t) => t.project).filter(Boolean)
  ).size;

  const filteredTasks = tasks.filter((t) => {
    if (filterTab === 'ongoing') return ONGOING_STATUSES.has(t.status || 'Open');
    if (filterTab === 'due_soon') return isDueSoonOrOverdue(t);
    if (filterTab === 'completed') return t.status === 'Completed';
    return true;
  });

  const pagedTasks = filteredTasks.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const totalLoginHours = weeklyHoursSummary?.total_login_hours ?? 0;
  const balanceHours = weeklyHoursSummary?.balance_hours ?? 0;
  const targetHours = weeklyHoursSummary?.weekly_target_hours ?? 0;
  const workingDays = weeklyHoursSummary?.working_days ?? 0;

  const getStatusColor = (status?: string): 'success' | 'info' | 'warning' | 'error' | 'default' => {
    if (status === 'Completed') return 'success';
    if (status === 'In Progress') return 'info';
    if (status === 'On Hold' || status === 'Reopen') return 'warning';
    return 'default';
  };

  const getPriorityColor = (priority?: string): 'error' | 'warning' | 'info' | 'default' => {
    if (priority === 'Urgent' || priority === 'High') return 'error';
    if (priority === 'Medium') return 'warning';
    if (priority === 'Low') return 'info';
    return 'default';
  };

  return (
    <Card
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 2.5,
        border: `1px solid ${alpha(theme.palette.grey[500], 0.16)}`,
        boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.08)',
      }}
    >
      <Stack spacing={3}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          spacing={1.5}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
              Project Summary
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
              Track your ongoing tasks & projects, completed tasks, due dates, and weekly login hours
            </Typography>
          </Box>
          <Button
            variant="outlined"
            color="primary"
            size="small"
            endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={16} />}
            onClick={() => router.push('/task-manager')}
            sx={{ borderRadius: 99, px: 2, fontWeight: 600 }}
          >
            View My Tasks
          </Button>
        </Stack>

        {/* 4 KPI Cards */}
        <Box
          sx={{
            display: 'grid',
            gap: 2.5,
            gridTemplateColumns: {
              xs: 'repeat(1, 1fr)',
              sm: 'repeat(2, 1fr)',
              lg: 'repeat(4, 1fr)',
            },
          }}
        >
          <HRKpiCard
            title="Ongoing Tasks"
            total={ongoingTasks.length}
            loading={loading}
            colorVariant="blue"
            icon={<FaFolderOpen size={12} />}
            badgeIcon="solar:folder-bold"
            badgeLabel={`${activeProjectsCount} Project${activeProjectsCount === 1 ? '' : 's'}`}
            subLabel="In progress"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-ongoing-projects.png`}
            onClick={() => {
              setFilterTab('ongoing');
              setPage(0);
            }}
          />

          <HRKpiCard
            title="Completed Tasks"
            total={completedTasks.length}
            loading={loading}
            colorVariant="emerald"
            icon={<FaCircleCheck size={12} />}
            badgeIcon="solar:check-circle-bold"
            badgeLabel="Delivered"
            subLabel="Closed tasks"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-completed-projects.png`}
            onClick={() => {
              setFilterTab('completed');
              setPage(0);
            }}
          />

          <HRKpiCard
            title="Due Dates"
            total={dueSoonTasks.length}
            loading={loading}
            colorVariant="amber"
            icon={<FaClock size={12} />}
            badgeIcon="solar:alarm-bold"
            badgeLabel="Due Soon"
            subLabel="Within 7 days"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-deadline-near.png`}
            onClick={() => {
              setFilterTab('due_soon');
              setPage(0);
            }}
          />

          <HRKpiCard
            title="Hours This Week"
            total={`${totalLoginHours}h`}
            loading={false}
            colorVariant="purple"
            icon={<FaBusinessTime size={12} />}
            badgeIcon="solar:clock-circle-bold"
            badgeLabel={`Bal: ${balanceHours}h`}
            subLabel={`Target: ${targetHours}h (${workingDays}d)`}
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/pm-avg-completion.png`}
            onClick={() => router.push('/daily-log')}
          />
        </Box>

        {/* Tabbed Task & Project Summary Table */}
        <Card
          sx={{
            borderRadius: 2.5,
            border: `1px solid ${alpha(theme.palette.grey[500], 0.14)}`,
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            overflow: 'hidden',
          }}
        >
          <Box sx={{ px: 2.5, pt: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
            <Tabs
              value={filterTab}
              onChange={(_, v) => {
                setFilterTab(v);
                setPage(0);
              }}
            >
              <Tab label={`All (${tasks.length})`} value="all" />
              <Tab label={`Ongoing (${ongoingTasks.length})`} value="ongoing" />
              <Tab label={`Due Dates (${dueSoonTasks.length})`} value="due_soon" />
              <Tab label={`Completed (${completedTasks.length})`} value="completed" />
            </Tabs>
          </Box>

          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: 'background.neutral' }}>
                  <TableCell sx={{ fontWeight: 700, width: 64 }}>S.No</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Task</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Project</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Priority</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Time To Go</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={28} />
                    </TableCell>
                  </TableRow>
                ) : pagedTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <Typography variant="body2" color="text.secondary">
                        No tasks found for this filter.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedTasks.map((row, idx) => {
                    const dueDiff = row.due_date
                      ? dayjs(row.due_date).startOf('day').diff(today, 'day')
                      : null;
                    const isOverdue = dueDiff !== null && dueDiff < 0 && row.status !== 'Completed';

                    const getTimeToGo = () => {
                      if (row.status === 'Completed') {
                        return { label: 'Completed', color: 'success' as const };
                      }
                      if (!row.due_date) {
                        return { label: '-', color: 'default' as const };
                      }
                      const dueTarget = row.due_time
                        ? dayjs(`${row.due_date} ${row.due_time}`)
                        : dayjs(row.due_date).endOf('day');
                      const diffMinutes = dueTarget.diff(dayjs(), 'minute');
                      if (diffMinutes < 0) {
                        const absMins = Math.abs(diffMinutes);
                        const days = Math.floor(absMins / (60 * 24));
                        if (days >= 1) return { label: `${days}d overdue`, color: 'error' as const };
                        const hrs = Math.floor(absMins / 60);
                        const mins = absMins % 60;
                        return { label: `${hrs}h ${mins}m overdue`, color: 'error' as const };
                      }
                      const days = Math.floor(diffMinutes / (60 * 24));
                      if (days >= 1) {
                        return { label: `${days}d to go`, color: days <= 2 ? ('warning' as const) : ('info' as const) };
                      }
                      const hrs = Math.floor(diffMinutes / 60);
                      const mins = diffMinutes % 60;
                      return { label: `${hrs}h ${mins}m to go`, color: 'warning' as const };
                    };

                    const timeToGo = getTimeToGo();
                    const projectTitle = row.project ? projectNameMap[row.project] || row.project : '-';

                    return (
                      <TableRow
                        key={row.name}
                        hover
                        onClick={() => router.push('/task-manager')}
                        sx={{
                          cursor: 'pointer',
                          '& td': { borderBottom: (t) => `1px solid ${t.palette.divider}` },
                        }}
                      >
                        <TableCell>{page * rowsPerPage + idx + 1}</TableCell>
                        <TableCell>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {row.title || row.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {projectTitle}
                          </Typography>
                          {row.project && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {row.project}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Typography variant="body2">
                              {row.due_date ? fDate(row.due_date) : '-'}
                            </Typography>
                            {isOverdue && (
                              <Label color="error" sx={{ fontSize: 10 }}>
                                Overdue
                              </Label>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          {row.priority ? (
                            <Label color={getPriorityColor(row.priority)}>{row.priority}</Label>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          <Label color={getStatusColor(row.status)}>{row.status || 'Open'}</Label>
                        </TableCell>
                        <TableCell>
                          {timeToGo.label === '-' ? (
                            '-'
                          ) : (
                            <Box
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.75,
                                px: 1.25,
                                py: 0.45,
                                borderRadius: 99,
                                bgcolor: (t) => {
                                  const mainColor =
                                    timeToGo.color === 'default'
                                      ? t.palette.grey[500]
                                      : t.palette[timeToGo.color].main;
                                  return alpha(mainColor, 0.1);
                                },
                                border: (t) => {
                                  const mainColor =
                                    timeToGo.color === 'default'
                                      ? t.palette.grey[500]
                                      : t.palette[timeToGo.color].main;
                                  return `1px solid ${alpha(mainColor, 0.28)}`;
                                },
                                color: (t) =>
                                  timeToGo.color === 'default'
                                    ? t.palette.text.secondary
                                    : t.palette[timeToGo.color].dark,
                              }}
                            >
                              <Iconify
                                icon={
                                  (row.status === 'Completed'
                                    ? 'solar:check-circle-bold'
                                    : 'solar:clock-circle-bold') as any
                                }
                                width={15}
                              />
                              <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1 }}>
                                {timeToGo.label}
                              </Typography>
                            </Box>
                          )}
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
            count={filteredTasks.length}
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
      </Stack>
    </Card>
  );
}
