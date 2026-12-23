import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';
import { IoFilter } from 'react-icons/io5';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useDashboardView } from 'src/hooks/dashboard-view-context';

import { DashboardContent } from 'src/layouts/dashboard';
import {
  fetchTodayActivities,
  type TodayActivities,
  type TelecallingCalendarEvent,
  fetchTelecallingDashboardStats,
  fetchTelecallingCalendarEvents,
  type TelecallingDashboardStats,
} from 'src/api/dashboard';

import { CustomCalendar } from 'src/sections/events/components/custom-calendar';

import { useAuth } from 'src/auth/auth-context';

import { TodayActivitiesWidget } from '../today-activities-widget';
import { AnalyticsWidgetSummary } from '../analytics-widget-summary';
import { AnalyticsCurrentVisits } from '../analytics-current-visits';
import { ProposalFollowupsWidget } from '../proposal-followups-widget';

// ----------------------------------------------------------------------

export function TelecallingDashboardView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setProjectOverviewSlot } = useDashboardView();

  const [dateFilter, setDateFilter] = useState<string>('Filter');
  const [customStartDate, setCustomStartDate] = useState<Dayjs | null>(dayjs().subtract(7, 'day'));
  const [customEndDate, setCustomEndDate] = useState<Dayjs | null>(dayjs());

  const [stats, setStats] = useState<TelecallingDashboardStats>({
    all_leads: 0,
    average_followup: 0,
    cold_needed_later: 0,
    hot_leads: 0,
    proposal_followups: 0,
    leads_by_status: [],
    charts: {
      categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      all_leads: [0, 0, 0, 0, 0, 0, 0],
      hot_leads: [0, 0, 0, 0, 0, 0, 0],
      average_followup: [0, 0, 0, 0, 0, 0, 0],
      cold_needed_later: [0, 0, 0, 0, 0, 0, 0],
      proposal_followups: [0, 0, 0, 0, 0, 0, 0],
    },
  });

  const [activities, setActivities] = useState<TodayActivities>({
    calls: [],
    meetings: [],
    proposal_followups: [],
  });

  const [calendarEvents, setCalendarEvents] = useState<TelecallingCalendarEvent[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('All');
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());

  const getPercentChange = (series: number[] = []) => {
    if (series.length < 2) return 0;
    const today = series[series.length - 1];
    const yesterday = series[series.length - 2];
    if (yesterday === 0) return today > 0 ? 100 : 0;
    return Math.round(((today - yesterday) / yesterday) * 100);
  };

  useEffect(() => {
    const loadStats = async () => {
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

      const statsData = await fetchTelecallingDashboardStats(start_date, end_date);
      setStats(statsData);
    };

    loadStats();
  }, [dateFilter, customStartDate, customEndDate]);

  useEffect(() => {
    const loadActivitiesAndCalendar = async () => {
      setCalendarLoading(true);
      try {
        const [activitiesData, eventsData] = await Promise.all([
          fetchTodayActivities(),
          fetchTelecallingCalendarEvents(),
        ]);
        setActivities(activitiesData);
        setCalendarEvents(eventsData);
      } finally {
        setCalendarLoading(false);
      }
    };

    loadActivitiesAndCalendar();
  }, []);

  const formattedCalendarEvents = calendarEvents
    .filter((ev) => {
      if (eventTypeFilter === 'All') return true;
      if (eventTypeFilter === 'Call' || eventTypeFilter === 'Calls') return ev.doctype === 'Calls';
      if (eventTypeFilter === 'Meeting' || eventTypeFilter === 'Meetings') return ev.doctype === 'Meeting';
      return true;
    })
    .map((ev) => ({
      ...ev,
      subject: ev.title,
      starts_on: ev.start,
      ends_on: ev.end,
      reference_doctype: ev.doctype,
    }));

  return (
    <DashboardContent maxWidth="xl">
      {/* Header matching CRM & Sales CombinedDashboardView */}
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
        {/* Row 1: Telecalling Summary Widgets (All leads, Hot, Average, Cold) */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box onClick={() => navigate('/leads')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title="All leads"
              percent={getPercentChange(stats.charts?.all_leads)}
              total={stats.all_leads || 0}
              icon={<img alt="All leads" src={`${import.meta.env.BASE_URL}assets/icons/glass/leads.png`} height={45} width={50} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.all_leads || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box onClick={() => navigate('/leads?quality=Hot')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title={
                <Box component="span">
                  <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>Hot Lead</Box>
                  <Box component="span" sx={{ fontWeight: 400, opacity: 0.72 }}>: high priority</Box>
                </Box>
              }
              percent={getPercentChange(stats.charts?.hot_leads)}
              total={stats.hot_leads || 0}
              color="error"
              icon={<img alt="Hot leads" src={`${import.meta.env.BASE_URL}assets/icons/glass/hot-leads.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.hot_leads || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box onClick={() => navigate('/leads?quality=Average')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title={
                <Box component="span">
                  <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>Average</Box>
                  <Box component="span" sx={{ fontWeight: 400, opacity: 0.72 }}>: follow up</Box>
                </Box>
              }
              percent={getPercentChange(stats.charts?.average_followup)}
              total={stats.average_followup || 0}
              color="warning"
              icon={<img alt="Average follow up" src={`${import.meta.env.BASE_URL}assets/icons/glass/average-leads.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.average_followup || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box onClick={() => navigate('/leads?quality=Cold')} sx={{ cursor: 'pointer' }}>
            <AnalyticsWidgetSummary
              title={
                <Box component="span">
                  <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>Cold</Box>
                  <Box component="span" sx={{ fontWeight: 400, opacity: 0.72 }}>: needed later</Box>
                </Box>
              }
              percent={getPercentChange(stats.charts?.cold_needed_later)}
              total={stats.cold_needed_later || 0}
              color="info"
              icon={<img alt="Cold needed later" src={`${import.meta.env.BASE_URL}assets/icons/glass/cold-leads.png`} height={48} width={48} />}
              chart={{
                categories: stats.charts?.categories || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                series: stats.charts?.cold_needed_later || [0, 0, 0, 0, 0, 0, 0],
              }}
            />
          </Box>
        </Grid>

        {/* Row 2: Today Calls & Today Meetings */}
        <Grid size={{ xs: 12 }}>
          <TodayActivitiesWidget
            calls={activities?.calls || []}
            meetings={activities?.meetings || []}
          />
        </Grid>

        {/* Row 2b: Today's Proposal Followups */}
        <Grid size={{ xs: 12 }}>
          <ProposalFollowupsWidget calls={activities?.proposal_followups || []} />
        </Grid>

        {/* Row 3: Leads by Status Pie Chart (Full Width) */}
        <Grid size={{ xs: 12 }}>
          <AnalyticsCurrentVisits
            title="Leads by Status"
            emptyTitle="No leads found"
            emptyDescription="Get started by creating a new lead."
            emptyIcon="solar:users-group-rounded-bold-duotone"
            chart={{
              series: (stats?.leads_by_status || []).map((item) => ({
                label: item.status,
                value: item.count,
              })),
            }}
          />
        </Grid>

        {/* Row 4: CRM Events CustomCalendar (full width, no 290px sidebar offset) */}
        <Grid size={{ xs: 12 }}>
          <Card sx={{ borderRadius: '16px', overflow: 'hidden', minHeight: 680 }}>
            <CustomCalendar
              events={formattedCalendarEvents}
              loading={calendarLoading}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              eventTypeFilter={eventTypeFilter}
              onFilterChange={setEventTypeFilter}
              sidebarOffset={0}
              onEventClick={(event) => {
                const leadName = event?.extendedProps?.lead_name || event?.lead_name;
                if (leadName) {
                  navigate(`/leads/${encodeURIComponent(leadName)}/view`);
                }
              }}
            />
          </Card>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
