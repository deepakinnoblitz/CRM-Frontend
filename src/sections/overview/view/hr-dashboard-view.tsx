import { useState, useEffect } from 'react';
import { GrDocumentUser } from "react-icons/gr";
import { HiOutlineDocumentText } from "react-icons/hi2";
import { FaUsers, FaReceipt, FaUserCheck, FaUserXmark } from "react-icons/fa6";

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';

import { useRouter } from 'src/routes/hooks';

import { useDashboardView } from 'src/hooks/dashboard-view-context';

import { DashboardContent } from 'src/layouts/dashboard';
import {
    fetchMonthHolidays,
    fetchAttendanceStats,
    fetchHRDashboardData,
    fetchUpcomingRenewals,
    fetchWeeklyPresentChartData,
    fetchMissingAttendanceChartData,
    fetchWeeklyPresentAbsentChartData
} from 'src/api/dashboard';

import { Loader } from 'src/components/loader';

import { useAuth } from 'src/auth/auth-context';

import { HRKpiCard } from '../hr-kpi-card';
import { HRCalendar } from '../hr-calendar';
import { HRAnnouncements } from '../hr-announcements';
import { HRDashboardTable } from '../hr-dashboard-table';
import { DashboardEomCard } from '../dashboard-eom-card';
import { WeeklyPresentAbsentChart } from '../weekly-present-absent-chart';

// ----------------------------------------------------------------------

export function HRDashboardView() {
    const router = useRouter();
    const { user } = useAuth();
    const { setProjectOverviewSlot } = useDashboardView();
    const [loading, setLoading] = useState(true);
    const [chartLoading, setChartLoading] = useState(false);
    const [data, setData] = useState<any>({
        announcements: [],
        total_employees: 0,
        pending_leaves: 0,
        pending_request: 0,
        pending_reimbursements: 0,
        present_today: 0,
        absent_today: 0,
        attendance_source: 'Attendance',
        today_is_holiday: false,
        missing_attendance: 0,
        todays_leaves: [],
        todays_birthdays: [],
        holidays: [],
        pending_leaves_list: [],
        pending_requests_list: [],
        missing_attendance_chart: [],
        weekly_present_chart: [],
        weekly_present_absent: []
    });

    const [attendanceFilter, setAttendanceFilter] = useState('Last 7 Days');
    const [attendanceDates, setAttendanceDates] = useState<{ from: string; to: string }>({
        from: '',
        to: ''
    });

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [
                    hrData,
                    stats,
                    holidays,
                    renewals,
                    missingAttendanceChart,
                    weeklyPresentChart,
                    weeklyPresentAbsent
                ] = await Promise.all([
                    fetchHRDashboardData(),
                    fetchAttendanceStats('today'),
                    fetchMonthHolidays(),
                    fetchUpcomingRenewals(),
                    fetchMissingAttendanceChartData(),
                    fetchWeeklyPresentChartData(),
                    fetchWeeklyPresentAbsentChartData()
                ]);

                console.log('Holidays data received:', holidays);

                setData({
                    ...hrData,
                    holidays,
                    renewals,
                    present_today: stats?.present || 0,
                    missing_attendance: stats?.missing || 0,
                    missing_attendance_chart: missingAttendanceChart,
                    weekly_present_chart: weeklyPresentChart,
                    weekly_present_absent: weeklyPresentAbsent
                });
            } catch (error) {
                console.error('Failed to load HR dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    if (loading) {
        return (
            <DashboardContent maxWidth="xl">
                <Box
                    sx={{
                        height: '70vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'column',
                    }}
                >
                    <Loader />
                </Box>
            </DashboardContent>
        );
    }

    const handleAttendanceFilterChange = async (filter: string, from?: string, to?: string) => {
        setAttendanceFilter(filter);
        if (from && to) {
            setAttendanceDates({ from, to });
        }
        setChartLoading(true);
        try {
            const weeklyPresentAbsent = await fetchWeeklyPresentAbsentChartData({
                filter_type: filter,
                from_date: from,
                to_date: to
            });
            setData((prev: any) => ({ ...prev, weekly_present_absent: weeklyPresentAbsent }));
        } catch (error) {
            console.error('Failed to update attendance chart:', error);
        } finally {
            setChartLoading(false);
        }
    };

    const handleMonthChange = async (date: Date) => {
        try {
            const holidays = await fetchMonthHolidays(date.getMonth() + 1, date.getFullYear());
            setData((prev: any) => ({ ...prev, holidays }));
        } catch (error) {
            console.error('Failed to update holidays:', error);
        }
    };

    const hasCrmOrSalesRole = user?.roles?.some((role: string) => {
        const r = role.toLowerCase();
        return r.includes('crm and sales');
    });

    const isHrOnlyWithTaskAccess = !hasCrmOrSalesRole && user?.roles?.some((role: string) => role.toLowerCase().includes('task manager'));

    const attendanceSource = data.attendance_source || 'Attendance';
    const attendanceRoute = attendanceSource === 'Daily Log' ? '/daily-log' : '/attendance';
    const totalEmployees = data.total_employees || 0;
    const presentToday = data.present_today || 0;
    const absentToday = data.absent_today || 0;
    const presentPct = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;
    const absentPct = totalEmployees > 0 ? Math.round((absentToday / totalEmployees) * 100) : 0;

    return (
        <DashboardContent maxWidth="xl">
            <Typography variant="h4" sx={{ mb: { xs: 3, md: 2 }, mt: 3 }}>
                Hi, {user?.full_name || 'HR User'}, Welcome back 👋
            </Typography>

            <div ref={setProjectOverviewSlot} />

            <DashboardEomCard />

            <Grid container spacing={3} sx={{ mt: 2 }}>
                {/* Announcements */}
                <Grid size={{ xs: 12 }}>
                    <HRAnnouncements
                        title="Latest Announcements"
                        list={data.announcements}
                    />
                </Grid>

                {/* Summary Widgets - Row 1 */}
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Total Employees"
                        total={totalEmployees}
                        loading={loading}
                        colorVariant="blue"
                        icon={<FaUsers />}
                        badgeIcon="solar:users-group-rounded-bold"
                        badgeLabel="Active"
                        subLabel="Company directory"
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-total-employees.png`}
                        onClick={() => router.push('/employee')}
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Today Present"
                        total={presentToday}
                        loading={loading}
                        colorVariant="emerald"
                        icon={<FaUserCheck />}
                        badgeIcon="solar:check-circle-bold"
                        badgeLabel={`${presentPct}%`}
                        subLabel={`via ${attendanceSource}`}
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-today-present.png`}
                        onClick={() => router.push(attendanceRoute)}
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Today Absent"
                        total={absentToday}
                        loading={loading}
                        colorVariant="rose"
                        icon={<FaUserXmark />}
                        badgeIcon="solar:close-circle-bold"
                        badgeLabel={data.today_is_holiday ? 'Holiday' : `${absentPct}%`}
                        subLabel={`via ${attendanceSource}`}
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-today-absent.png`}
                        onClick={() => router.push(attendanceRoute)}
                    />
                </Grid>

                {/* Summary Widgets - Row 2 */}
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Pending Leave Applications"
                        total={data.pending_leaves || 0}
                        loading={loading}
                        colorVariant="amber"
                        icon={<GrDocumentUser />}
                        badgeIcon="solar:calendar-mark-bold"
                        badgeLabel={`${data.pending_leaves || 0} Pending`}
                        subLabel="Awaiting approval"
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-leaves.png`}
                        onClick={() => router.push('/leaves')}
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Pending Request Applications"
                        total={data.pending_request || 0}
                        loading={loading}
                        colorVariant="teal"
                        icon={<HiOutlineDocumentText />}
                        badgeIcon="solar:document-text-bold"
                        badgeLabel={`${data.pending_request || 0} Pending`}
                        subLabel="Awaiting review"
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-requests.png`}
                        onClick={() => router.push('/requests')}
                    />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <HRKpiCard
                        title="Pending Reimbursement"
                        total={data.pending_reimbursements || 0}
                        loading={loading}
                        colorVariant="purple"
                        icon={<FaReceipt />}
                        badgeIcon="solar:wallet-money-bold"
                        badgeLabel={`${data.pending_reimbursements || 0} Pending`}
                        subLabel="Awaiting settlement"
                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/hr-pending-reimbursements.png`}
                        onClick={() => router.push('/reimbursement-claims')}
                    />
                </Grid>

                {/* Weekly Present/Absent Chart */}
                <Grid size={{ xs: 12 }}>
                    <WeeklyPresentAbsentChart
                        title="Weekly Present / Absent"
                        data={data.weekly_present_absent}
                        filter={attendanceFilter}
                        loading={loading || chartLoading}
                        onFilterChange={handleAttendanceFilterChange}
                    />
                </Grid>

                {/* Missing Attendance Chart */}
                {/* <Grid size={{ xs: 12, md: 6 }}>
                    <MissingAttendanceChart
                        title="Missing Attendance"
                        subheader="Last 7 days"
                        data={data.missing_attendance_chart}
                    />
                </Grid> */}

                {/* Weekly Present Count Chart */}
                {/* <Grid size={{ xs: 12, md: 6 }}>
                    <WeeklyPresentChart
                        title="Weekly Present Count"
                        subheader="Current week (Mon-Sun)"
                        data={data.weekly_present_chart}
                    />
                </Grid> */}


                {/* Today's Leaves */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <HRDashboardTable
                        title="Today's Leave"
                        tableData={data.todays_leaves}
                        loading={loading}
                        headLabel={[
                            { id: 'index', label: 'S.No' },
                            { id: 'employee_name', label: 'Employee Name' },
                            { id: 'employee', label: 'Employee ID' },
                        ]}
                        emptyMessage="No leave today"
                    />
                </Grid>

                {/* Today's Birthdays */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <HRDashboardTable
                        title="Today's Birthdays"
                        tableData={data.todays_birthdays}
                        loading={loading}
                        headLabel={[
                            { id: 'index', label: 'S.No' },
                            { id: 'employee_name', label: 'Employee Name' },
                            { id: 'employee', label: 'Employee ID' },
                        ]}
                        emptyMessage="No birthdays today"
                    />
                </Grid>

                {/* Pending Leave Applications */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <HRDashboardTable
                        title="Pending Leave Applications"
                        tableData={data.pending_leaves_list}
                        totalCount={data.pending_leaves}
                        loading={loading}
                        viewAllPath="/leaves"
                        headLabel={[
                            { id: 'index', label: 'S.No' },
                            { id: 'employee_name', label: 'Employee Name' },
                            { id: 'leave_type', label: 'Type' },
                            { id: 'total_days', label: 'Days' },
                        ]}
                        emptyMessage="No pending leaves"
                    />
                </Grid>

                {/* Pending Request Applications */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <HRDashboardTable
                        title="Pending Request Applications"
                        tableData={data.pending_requests_list}
                        totalCount={data.pending_request}
                        loading={loading}
                        viewAllPath="/requests"
                        headLabel={[
                            { id: 'index', label: 'S.No' },
                            { id: 'employee_name', label: 'Employee Name' },
                            { id: 'subject', label: 'Subject' },
                        ]}
                        emptyMessage="No pending requests"
                    />
                </Grid>

                {/* Upcoming Renewals */}
                {/* <Grid size={{ xs: 12 }}>
                    <HRDashboardTable
                        title="Upcoming Renewals"
                        tableData={data.renewals || []}
                        headLabel={[
                            { id: 'index', label: 'S.No' },
                            { id: 'item_name', label: 'Item Name' },
                            { id: 'category', label: 'Category' },
                            { id: 'renewal_date', label: 'Renewal Date' },
                            { id: 'amount', label: 'Amount' },
                            { id: 'status', label: 'Status' },
                        ]}
                        emptyMessage="No upcoming renewals"
                    />
                </Grid> */}

                {/* Holiday Calendar */}
                <Grid size={{ xs: 12 }}>
                    <HRCalendar
                        title="Monthly Calendar"
                        subheader="Upcoming holidays for this month"
                        onDateChange={handleMonthChange}
                        events={(() => {
                            const mappedEvents = (data.holidays || []).map((h: any) => ({
                                title: h.description,
                                start: h.date || h.holiday_date,
                                color: '#FF4842'
                            }));
                            console.log('Mapped holiday events:', mappedEvents);
                            return mappedEvents;
                        })()}
                    />
                </Grid>
            </Grid>
        </DashboardContent>
    );
}
