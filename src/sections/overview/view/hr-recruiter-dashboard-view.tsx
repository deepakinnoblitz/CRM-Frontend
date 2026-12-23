import { useState, useEffect, useCallback } from 'react';
import {
  FaUsers,
  FaUserPlus,
  FaBriefcase,
  FaUserCheck,
  FaShareNodes,
  FaCalendarCheck,
} from 'react-icons/fa6';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useDashboardView } from 'src/hooks/dashboard-view-context';

import { fDate } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { type HRRecruiterDashboardData, fetchHRRecruiterDashboardData } from 'src/api/dashboard';

import { Label } from 'src/components/label';
import { Loader } from 'src/components/loader';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { Chart, useChart } from 'src/components/chart';

import { useAuth } from 'src/auth/auth-context';

import { HRKpiCard } from '../hr-kpi-card';
import { AnalyticsCurrentVisits } from '../analytics-current-visits';

// ----------------------------------------------------------------------

const DEFAULT_DATA: HRRecruiterDashboardData = {
  open_job_openings: 0,
  total_applicants: 0,
  pending_referrals: 0,
  scheduled_interviews: 0,
  shortlisted_applicants: 0,
  new_joiners_count: 0,
  interview_pipeline: [],
  upcoming_interviews: [],
  outcomes: { selected: 0, hold: 0, rejected: 0 },
  outcome_candidates: [],
  new_joiners_list: [],
};

function IndexBadge({ index }: { index: number }) {
  return (
    <Box
      sx={{
        width: 28,
        height: 28,
        display: 'flex',
        borderRadius: '50%',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: (t) => alpha(t.palette.primary.main, 0.08),
        color: 'primary.main',
        typography: 'subtitle2',
        fontWeight: 800,
        border: (t) => `1px solid ${alpha(t.palette.primary.main, 0.16)}`,
      }}
    >
      {index + 1}
    </Box>
  );
}

export function HRRecruiterDashboardView() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { setProjectOverviewSlot } = useDashboardView();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<HRRecruiterDashboardData>(DEFAULT_DATA);

  const [outcomeTab, setOutcomeTab] = useState<'all' | 'Accepted' | 'Hold' | 'Rejected'>('all');
  const [interviewsPage, setInterviewsPage] = useState(0);
  const [interviewsRowsPerPage, setInterviewsRowsPerPage] = useState(5);
  const [outcomesPage, setOutcomesPage] = useState(0);
  const [outcomesRowsPerPage, setOutcomesRowsPerPage] = useState(5);
  const [joinersPage, setJoinersPage] = useState(0);
  const [joinersRowsPerPage, setJoinersRowsPerPage] = useState(5);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchHRRecruiterDashboardData();
      setData(res || DEFAULT_DATA);
    } catch (error) {
      console.error('Failed to load HR Recruiter dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pipelineCounts = data.interview_pipeline.map((p) => p.count || 0);
  const maxPipeline = Math.max(...pipelineCounts, 0);
  const pipelineYMax = maxPipeline === 0 ? 5 : Math.ceil((maxPipeline * 1.35) / 5) * 5;
  const hasPipelineData = pipelineCounts.some((c) => c > 0);

  const pipelineChartOptions = useChart({
    chart: {
      type: 'bar',
      toolbar: { show: false },
      background: 'transparent',
    },
    colors: ['#00A76F'],
    plotOptions: {
      bar: {
        borderRadius: 7,
        borderRadiusApplication: 'end',
        columnWidth: '45%',
        dataLabels: { position: 'top' },
      },
    },
    stroke: { show: false },
    fill: { type: 'solid', opacity: 1 },
    dataLabels: {
      enabled: true,
      offsetY: -22,
      style: {
        fontSize: '12px',
        fontWeight: 800,
        colors: ['#00A76F'],
      },
      background: { enabled: false },
    },
    xaxis: {
      categories: data.interview_pipeline.map((p) => p.stage),
      labels: {
        rotate: -25,
        style: {
          colors: theme.palette.text.secondary,
          fontSize: '11px',
          fontWeight: 500,
          fontFamily: theme.typography.fontFamily,
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      max: pipelineYMax,
      title: {
        text: 'Candidates',
        offsetX: -5,
        style: {
          color: theme.palette.text.disabled,
          fontSize: '11px',
          fontWeight: 600,
          fontFamily: theme.typography.fontFamily,
        },
      },
      labels: {
        padding: 16,
        formatter: (val: number) => Math.round(val).toString(),
        style: {
          colors: theme.palette.text.secondary,
          fontSize: '11px',
          fontFamily: theme.typography.fontFamily,
        },
      },
    },
    grid: {
      borderColor: alpha(theme.palette.grey[500], 0.16),
      strokeDashArray: 4,
    },
  });

  if (loading && data === DEFAULT_DATA) {
    return (
      <DashboardContent maxWidth="xl">
        <Box sx={{ height: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader />
        </Box>
      </DashboardContent>
    );
  }

  const filteredOutcomeCandidates = data.outcome_candidates.filter((c) => {
    if (outcomeTab === 'all') return true;
    return c.status === outcomeTab;
  });

  const paginatedInterviews = data.upcoming_interviews.slice(
    interviewsPage * interviewsRowsPerPage,
    interviewsPage * interviewsRowsPerPage + interviewsRowsPerPage
  );
  const paginatedOutcomes = filteredOutcomeCandidates.slice(
    outcomesPage * outcomesRowsPerPage,
    outcomesPage * outcomesRowsPerPage + outcomesRowsPerPage
  );
  const paginatedJoiners = data.new_joiners_list.slice(
    joinersPage * joinersRowsPerPage,
    joinersPage * joinersRowsPerPage + joinersRowsPerPage
  );

  const getStatusColor = (status: string): 'success' | 'warning' | 'error' | 'info' | 'default' => {
    if (status === 'Accepted' || status === 'Selected') return 'success';
    if (status === 'Hold' || status === 'On Hold' || status === 'Rescheduled') return 'warning';
    if (status === 'Rejected' || status === 'Cancelled' || status === 'No-Show') return 'error';
    if (status === 'Scheduled' || status === 'In Progress' || status === 'Shortlisted') return 'info';
    return 'default';
  };

  return (
    <DashboardContent maxWidth="xl">
      {/* Header Row */}
      <Typography variant="h4" sx={{ mb: { xs: 3, md: 4 }, mt: 4 }}>
        Hi, {user?.full_name || 'Recruiter'}, Welcome back 👋
      </Typography>

      <div ref={setProjectOverviewSlot} />

      {/* 6 KPI Cards (2 rows x 3 columns) */}
      <Grid container spacing={3}>
        {/* Row 1 */}
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="Job Openings"
            total={data.open_job_openings || 0}
            loading={loading}
            colorVariant="blue"
            icon={<FaBriefcase />}
            badgeIcon="solar:case-minimalistic-bold"
            badgeLabel="Open"
            subLabel="Hiring positions"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-requests.png`}
            onClick={() => router.push('/job-openings')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="Total Applicants"
            total={data.total_applicants || 0}
            loading={loading}
            colorVariant="purple"
            icon={<FaUsers />}
            badgeIcon="solar:users-group-rounded-bold"
            badgeLabel="Candidates"
            subLabel="Applicant pool"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-total-employees.png`}
            onClick={() => router.push('/job-applicants')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="Pending Employee Referrals"
            total={data.pending_referrals || 0}
            loading={loading}
            colorVariant="teal"
            icon={<FaShareNodes />}
            badgeIcon="solar:user-plus-bold"
            badgeLabel={`${data.pending_referrals || 0} Pending`}
            subLabel="Awaiting review"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-reimbursements.png`}
            onClick={() => router.push('/employee-referrals?view=hr')}
          />
        </Grid>

        {/* Row 2 */}
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="Scheduled Interviews"
            total={data.scheduled_interviews || 0}
            loading={loading}
            colorVariant="amber"
            icon={<FaCalendarCheck />}
            badgeIcon="solar:calendar-mark-bold"
            badgeLabel="Scheduled"
            subLabel="Active interviews"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-leaves.png`}
            onClick={() => router.push('/interviews')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="Shortlisted Applicants"
            total={data.shortlisted_applicants || 0}
            loading={loading}
            colorVariant="indigo"
            icon={<FaUserCheck />}
            badgeIcon="solar:verified-check-bold"
            badgeLabel="Shortlisted"
            subLabel="Ready for next round"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-today-present.png`}
            onClick={() => router.push('/interviews')}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <HRKpiCard
            title="New Joiners"
            total={data.new_joiners_count || 0}
            loading={loading}
            colorVariant="emerald"
            icon={<FaUserPlus />}
            badgeIcon="solar:user-check-bold"
            badgeLabel="This Month"
            subLabel="Onboarded staff"
            illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-today-present.png`}
            onClick={() => router.push('/employee')}
          />
        </Grid>
      </Grid>

      {/* Charts Row (HR Dashboard style) */}
      <Grid container spacing={3} sx={{ mt: 3 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card
            sx={{
              height: '100%',
              border: `1px solid ${alpha(theme.palette.grey[500], 0.08)}`,
              boxShadow: (theme as any).customShadows?.card,
            }}
          >
            <CardHeader
              title="Interview Pipeline"
              subheader="Stage-wise breakdown of all interviews"
              titleTypographyProps={{ variant: 'h6' }}
              action={loading ? <CircularProgress size={20} sx={{ mr: 1, mt: 1 }} /> : undefined}
              sx={{ mb: 1 }}
            />

            <Box sx={{ p: 3, pt: 1 }}>
              {hasPipelineData ? (
                <Chart
                  type="bar"
                  series={[{ name: 'Candidates', data: pipelineCounts }]}
                  options={pipelineChartOptions}
                  sx={{ height: 310 }}
                />
              ) : (
                <Box
                  sx={{
                    height: 310,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1.5,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.grey[500], 0.04),
                    border: `1.5px dashed ${alpha(theme.palette.grey[500], 0.18)}`,
                  }}
                >
                  <Box
                    sx={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: alpha(theme.palette.primary.main, 0.5),
                    }}
                  >
                    <Iconify icon={'solar:chart-bold-duotone' as any} width={32} />
                  </Box>
                  <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                    No interview pipeline data
                  </Typography>
                  <Typography variant="body2" color="text.disabled">
                    Interviews across stages will appear here
                  </Typography>
                </Box>
              )}
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <AnalyticsCurrentVisits
            title="Selected, Hold & Rejected"
            subheader="Candidate outcome distribution"
            emptyTitle="No Outcome Data"
            emptyDescription="No candidates in Selected, Hold, or Rejected status"
            sx={{ height: '100%' }}
            chart={{
              colors: ['#00A76F', '#F59E0B', '#E11D48'],
              series: [
                { label: 'Selected', value: data.outcomes?.selected || 0 },
                { label: 'Hold', value: data.outcomes?.hold || 0 },
                { label: 'Rejected', value: data.outcomes?.rejected || 0 },
              ],
            }}
          />
        </Grid>
      </Grid>

      {/* Lists Row (HRDashboardTable style) */}
      <Grid container spacing={3} sx={{ mt: 3 }}>
        {/* Upcoming Interview Pipeline */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardHeader
              title={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="h6">Upcoming Interview Pipeline</Typography>
                  <Chip label={data.upcoming_interviews.length} size="small" color="info" />
                </Stack>
              }
              action={
                <Button
                  component={RouterLink}
                  href="/interviews"
                  size="small"
                  color="inherit"
                  endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}
                >
                  View all
                </Button>
              }
              sx={{ mb: 2 }}
            />

            <TableContainer sx={{ overflow: 'unset', flexGrow: 1 }}>
              <Scrollbar>
                <Table sx={{ minWidth: 460 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>S.No</TableCell>
                      <TableCell>Candidate</TableCell>
                      <TableCell>Position</TableCell>
                      <TableCell>Scheduled On</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedInterviews.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                          No scheduled interviews found
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedInterviews.map((row, idx) => (
                        <TableRow
                          key={row.name}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => router.push('/interviews')}
                        >
                          <TableCell>
                            <IndexBadge index={interviewsPage * interviewsRowsPerPage + idx} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="subtitle2" noWrap>
                              {row.applicant_name || row.job_applicant}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {row.name}
                            </Typography>
                          </TableCell>
                          <TableCell>{row.designation || row.job_applied || '-'}</TableCell>
                          <TableCell>{row.scheduled_on ? fDate(row.scheduled_on) : '-'}</TableCell>
                          <TableCell>
                            <Label variant="soft" color={getStatusColor(row.overall_status)}>
                              {row.overall_status}
                            </Label>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Scrollbar>
            </TableContainer>

            <TablePagination
              page={interviewsPage}
              component="div"
              count={data.upcoming_interviews.length}
              rowsPerPage={interviewsRowsPerPage}
              onPageChange={(_, p) => setInterviewsPage(p)}
              rowsPerPageOptions={[5, 10, 25]}
              onRowsPerPageChange={(e) => {
                setInterviewsRowsPerPage(parseInt(e.target.value, 10));
                setInterviewsPage(0);
              }}
            />
          </Card>
        </Grid>

        {/* Candidate Outcomes */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardHeader
              title={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="h6">Candidate Outcomes</Typography>
                  <Chip label={filteredOutcomeCandidates.length} size="small" color="primary" />
                </Stack>
              }
              action={
                <Button
                  component={RouterLink}
                  href="/job-applicants"
                  size="small"
                  color="inherit"
                  endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}
                >
                  View all
                </Button>
              }
              sx={{ mb: 1 }}
            />

            <Box sx={{ px: 2.5, mb: 1.5, borderBottom: `1px solid ${alpha(theme.palette.grey[500], 0.12)}` }}>
              <Tabs
                value={outcomeTab}
                onChange={(_, v) => {
                  setOutcomeTab(v);
                  setOutcomesPage(0);
                }}
              >
                <Tab label={`All (${data.outcome_candidates.length})`} value="all" />
                <Tab label={`Selected (${data.outcomes?.selected || 0})`} value="Accepted" />
                <Tab label={`Hold (${data.outcomes?.hold || 0})`} value="Hold" />
                <Tab label={`Rejected (${data.outcomes?.rejected || 0})`} value="Rejected" />
              </Tabs>
            </Box>

            <TableContainer sx={{ overflow: 'unset', flexGrow: 1 }}>
              <Scrollbar>
                <Table sx={{ minWidth: 420 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>S.No</TableCell>
                      <TableCell>Applicant</TableCell>
                      <TableCell>Job Title</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedOutcomes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                          No candidates in this status
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedOutcomes.map((row, idx) => (
                        <TableRow
                          key={row.name}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => router.push('/job-applicants')}
                        >
                          <TableCell>
                            <IndexBadge index={outcomesPage * outcomesRowsPerPage + idx} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="subtitle2" noWrap>
                              {row.applicant_name}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {row.email_id}
                            </Typography>
                          </TableCell>
                          <TableCell>{row.job_title || '-'}</TableCell>
                          <TableCell>
                            <Label variant="soft" color={getStatusColor(row.status)}>
                              {row.status === 'Accepted' ? 'Selected' : row.status}
                            </Label>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Scrollbar>
            </TableContainer>

            <TablePagination
              page={outcomesPage}
              component="div"
              count={filteredOutcomeCandidates.length}
              rowsPerPage={outcomesRowsPerPage}
              onPageChange={(_, p) => setOutcomesPage(p)}
              rowsPerPageOptions={[5, 10, 25]}
              onRowsPerPageChange={(e) => {
                setOutcomesRowsPerPage(parseInt(e.target.value, 10));
                setOutcomesPage(0);
              }}
            />
          </Card>
        </Grid>
      </Grid>

      {/* New Joiners Table (HRDashboardTable style) */}
      <Card sx={{ mt: 3 }}>
        <CardHeader
          title={
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h6">New Joiners (This Month)</Typography>
              <Chip label={data.new_joiners_list.length} size="small" color="success" />
            </Stack>
          }
          action={
            <Button
              component={RouterLink}
              href="/employee"
              size="small"
              color="inherit"
              endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}
            >
              View all
            </Button>
          }
          sx={{ mb: 2 }}
        />

        <TableContainer sx={{ overflow: 'unset' }}>
          <Scrollbar>
            <Table sx={{ minWidth: 500 }}>
              <TableHead>
                <TableRow>
                  <TableCell>S.No</TableCell>
                  <TableCell>Employee</TableCell>
                  <TableCell>Designation</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Joining Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedJoiners.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No new joiners in this period
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedJoiners.map((emp, idx) => (
                    <TableRow key={emp.name} hover>
                      <TableCell>
                        <IndexBadge index={joinersPage * joinersRowsPerPage + idx} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2">{emp.employee_name}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {emp.name}
                        </Typography>
                      </TableCell>
                      <TableCell>{emp.designation || '-'}</TableCell>
                      <TableCell>{emp.department || '-'}</TableCell>
                      <TableCell>{emp.date_of_joining ? fDate(emp.date_of_joining) : '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Scrollbar>
        </TableContainer>

        <TablePagination
          page={joinersPage}
          component="div"
          count={data.new_joiners_list.length}
          rowsPerPage={joinersRowsPerPage}
          onPageChange={(_, p) => setJoinersPage(p)}
          rowsPerPageOptions={[5, 10, 25]}
          onRowsPerPageChange={(e) => {
            setJoinersRowsPerPage(parseInt(e.target.value, 10));
            setJoinersPage(0);
          }}
        />
      </Card>
    </DashboardContent>
  );
}
