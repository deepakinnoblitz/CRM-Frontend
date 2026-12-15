import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';
import { IoFilter } from 'react-icons/io5';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import TableContainer from '@mui/material/TableContainer';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useDashboardView } from 'src/hooks/dashboard-view-context';

import { fDate } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { fetchTenderDashboardStats, type TenderDashboardStats } from 'src/api/dashboard';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { useAuth } from 'src/auth/auth-context';

import { AnalyticsWidgetSummary } from '../analytics-widget-summary';
import { AnalyticsCurrentVisits } from '../analytics-current-visits';

// ----------------------------------------------------------------------

export function TenderDashboardView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setProjectOverviewSlot } = useDashboardView();

  const [stats, setStats] = useState<TenderDashboardStats>({
    to_submit: 0,
    submitted: 0,
    won: 0,
    lost: 0,
    disqualified: 0,
    disqualified_list: [],
    tenders_by_stage: [],
    tenders_by_portal: [],
    charts: {
      categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      to_submit: [0, 0, 0, 0, 0, 0, 0],
      submitted: [0, 0, 0, 0, 0, 0, 0],
      won: [0, 0, 0, 0, 0, 0, 0],
      lost: [0, 0, 0, 0, 0, 0, 0],
      disqualified: [0, 0, 0, 0, 0, 0, 0],
    },
  });

  const [dateFilter, setDateFilter] = useState<string>('Filter');
  const [customStartDate, setCustomStartDate] = useState<Dayjs | null>(dayjs().subtract(7, 'day'));
  const [customEndDate, setCustomEndDate] = useState<Dayjs | null>(dayjs());

  useEffect(() => {
    const loadData = async () => {
      let start_date: string | undefined;
      let end_date: string | undefined;

      if (dateFilter === 'Last 7 Days') {
        start_date = dayjs().subtract(7, 'day').format('YYYY-MM-DD');
        end_date = dayjs().format('YYYY-MM-DD');
      } else if (dateFilter === 'Last Month') {
        start_date = dayjs().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
        end_date = dayjs().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
      } else if (dateFilter === 'Custom' && customStartDate && customEndDate) {
        start_date = customStartDate.format('YYYY-MM-DD');
        end_date = customEndDate.format('YYYY-MM-DD');
      }

      const data = await fetchTenderDashboardStats(start_date, end_date);
      setStats(data);
    };

    loadData();
  }, [dateFilter, customStartDate, customEndDate]);

  const getPercentChange = (series: number[] = []) => {
    if (series.length < 2) return 0;
    const today = series[series.length - 1];
    const yesterday = series[series.length - 2];
    if (yesterday === 0) return today > 0 ? 100 : 0;
    return Math.round(((today - yesterday) / yesterday) * 100);
  };

  return (
    <DashboardContent maxWidth="xl">
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          mb: { xs: 3, md: 5 },
          mt: 5,
        }}
      >
        <Typography variant="h4">
          Hi, {user?.full_name || 'User'}, Welcome back 👋
        </Typography>

        <Stack direction="row" spacing={2} alignItems="center">
          {dateFilter === 'Custom' && (
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DatePicker
                label="Start Date"
                value={customStartDate}
                onChange={(newValue) => setCustomStartDate(newValue)}
                slotProps={{ textField: { size: 'small', sx: { width: 180 } } }}
                format="DD-MM-YYYY"
              />
              <DatePicker
                label="End Date"
                value={customEndDate}
                onChange={(newValue) => setCustomEndDate(newValue)}
                slotProps={{ textField: { size: 'small', sx: { width: 180 } } }}
                format="DD-MM-YYYY"
              />
            </LocalizationProvider>
          )}

          <FormControl size="small">
            <Select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              IconComponent={() => null}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', gap: 1 }}>
                  <Box sx={{ position: 'relative', display: 'flex' }}>
                    <IoFilter size={20} color="#7C4DFF" />
                    {selected !== 'Filter' && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: -2,
                          right: -2,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: 'error.main',
                          border: '1.5px solid white',
                        }}
                      />
                    )}
                  </Box>
                  <Typography sx={{ color: '#2A2A35', fontWeight: 600, fontSize: 15, letterSpacing: '-0.2px', ml: 0.5 }}>
                    {selected}
                  </Typography>
                </Box>
              )}
              sx={{
                minWidth: 110,
                height: 40,
                borderRadius: '20px',
                bgcolor: 'common.white',
                boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.04), inset 0px 2px 4px rgba(255, 255, 255, 0.8)',
                transition: 'all 0.2s ease-in-out',
                '& .MuiSelect-select': {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  py: 1,
                  px: 2,
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#F1F3F5',
                  borderWidth: '2px',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#E9ECEF',
                  borderWidth: '2px',
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#E9ECEF',
                  borderWidth: '2px',
                },
                '&:hover': {
                  transform: 'translateY(-1px)',
                  boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.06), inset 0px 2px 4px rgba(255, 255, 255, 0.9)',
                },
              }}
            >
              <MenuItem value="Filter">Filter</MenuItem>
              <MenuItem value="All Time">All Time</MenuItem>
              <MenuItem value="Last 7 Days">Last 7 Days</MenuItem>
              <MenuItem value="Last Month">Last Month</MenuItem>
              <MenuItem value="Custom">Custom</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Box>

      <div ref={setProjectOverviewSlot} />

      <Grid container spacing={3}>
        {/* Row 1: To submit & Submitted */}
        <Grid size={{ xs: 12, sm: 6, md: 6 }}>
          <Box onClick={() => navigate('/tenders?status=To%20submit')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="To Submit"
              percent={getPercentChange(stats.charts?.to_submit)}
              total={stats.to_submit || 0}
              color="warning"
              icon={<img alt="To Submit" src={`${import.meta.env.BASE_URL}assets/icons/glass/proposals.png`} height={45} width={70} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.to_submit || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 6 }}>
          <Box onClick={() => navigate('/tenders?status=Submitted')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="Submitted"
              percent={getPercentChange(stats.charts?.submitted)}
              total={stats.submitted || 0}
              color="info"
              icon={<img alt="Submitted" src={`${import.meta.env.BASE_URL}assets/icons/glass/proposal-sent.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.submitted || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        {/* Row 2: Won, Lost, Disqualified */}
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Box onClick={() => navigate('/tenders?status=Won')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="Won"
              percent={getPercentChange(stats.charts?.won)}
              total={stats.won || 0}
              color="success"
              icon={<img alt="Won" src={`${import.meta.env.BASE_URL}assets/icons/glass/proposal-approved.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.won || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Box onClick={() => navigate('/tenders?status=Lost')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="Lost"
              percent={getPercentChange(stats.charts?.lost)}
              total={stats.lost || 0}
              color="secondary"
              icon={<img alt="Lost" src={`${import.meta.env.BASE_URL}assets/icons/glass/leads.png`} height={45} width={50} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.lost || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Box onClick={() => navigate('/tenders?status=Disqualified')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="Disqualified"
              percent={getPercentChange(stats.charts?.disqualified)}
              total={stats.disqualified || 0}
              color="error"
              icon={<img alt="Disqualified" src={`${import.meta.env.BASE_URL}assets/icons/glass/proposal-rejected.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.disqualified || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        {/* Disqualified + Reason */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader title="Disqualified Tenders & Reasons" sx={{ pb: 2 }} />
            <Scrollbar>
              <TableContainer sx={{ minWidth: 600 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'background.neutral' }}>
                      <TableCell sx={{ fontWeight: 700 }}>Tender Number</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Portal</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Result Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Disqualification Reason</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(stats.disqualified_list || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                          <Stack alignItems="center" spacing={1}>
                            <Iconify
                              icon={'solar:document-text-bold-duotone' as any}
                              width={40}
                              sx={{ color: 'text.disabled', opacity: 0.35 }}
                            />
                            <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                              No disqualified tenders found
                            </Typography>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ) : (
                      (stats.disqualified_list || []).map((row) => (
                        <TableRow
                          key={row.name}
                          hover
                          onClick={() => navigate(`/tenders/${encodeURIComponent(row.name)}/view`)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell>
                            <Typography variant="subtitle2">{row.tender_number}</Typography>
                          </TableCell>
                          <TableCell>{row.department_name || '-'}</TableCell>
                          <TableCell>{row.portal || '-'}</TableCell>
                          <TableCell>{row.result_date ? fDate(row.result_date) : '-'}</TableCell>
                          <TableCell>{row.disqualification_reason || '-'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
          </Card>
        </Grid>

        {/* Tenders by Stage & Tenders by Portal */}
        <Grid size={{ xs: 12, md: 6 }}>
          <AnalyticsCurrentVisits
            title="Tenders by Stage"
            emptyTitle="No tenders found"
            emptyDescription="Create a tender in Tender Register to track stages."
            emptyIcon="solar:document-text-bold-duotone"
            chart={{
              series: (stats.tenders_by_stage || []).map((item) => ({
                label: item.status,
                value: item.count,
              })),
            }}
            sx={{ height: 1 }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <AnalyticsCurrentVisits
            title="Tenders by Portal"
            emptyTitle="No tenders found"
            emptyDescription="Create a tender in Tender Register to view portal breakdown."
            emptyIcon="solar:document-text-bold-duotone"
            chart={{
              series: (stats.tenders_by_portal || []).map((item) => ({
                label: item.status,
                value: item.count,
              })),
            }}
            sx={{ height: 1 }}
          />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
