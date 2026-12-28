import { useState, useEffect } from 'react';
import { IoMdArrowBack } from 'react-icons/io';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { fDate, fDateTime, fDecimalHours } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { getHRDoc, getHRSettings } from 'src/api/hr-management';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { HRKpiCard } from '../hr-kpi-card';
import { EmployeeDailyLogDetailsContent } from '../employee-daily-log-details-dialog';

// ----------------------------------------------------------------------

const STATUS_DISPLAY_MAP: Record<string, string> = {
    Available: 'Active',
    Busy: 'In client meeting',
    'Do Not Disturb': 'Team discussion',
    Break: 'Lunch Break',
    Away: 'Break',
    Offline: 'Offline - Logout',
    Inactive: 'Offline - Logout',
};

export function EmployeeDailyLogDetailsView() {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();

    const initialSession = (location.state as { session?: any } | null)?.session || null;

    const [detailedSession, setDetailedSession] = useState<any>(initialSession);
    const [employeeDoc, setEmployeeDoc] = useState<any>(null);
    const [hrSettings, setHrSettings] = useState<any>(null);
    const [loading, setLoading] = useState(!initialSession);
    const [currentTab, setCurrentTab] = useState('details');

    useEffect(() => {
        getHRSettings()
            .then((settings) => setHrSettings(settings))
            .catch((err) => console.error('Error fetching HR settings:', err));
    }, []);

    useEffect(() => {
        const fetchSession = async () => {
            if (!id) return;
            try {
                if (!detailedSession) {
                    setLoading(true);
                }
                const response = await fetch(
                    `/api/method/company.company.presence_api.get_session_detail?name=${encodeURIComponent(id)}`
                );
                const result = await response.json();
                if (result.message) {
                    setDetailedSession(result.message);
                }
            } catch (error) {
                console.error('Error fetching session details:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSession();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        if (!detailedSession?.employee) return;
        getHRDoc('Employee', detailedSession.employee)
            .then((doc) => setEmployeeDoc(doc))
            .catch((empErr) => console.error('Error fetching employee details:', empErr));
    }, [detailedSession?.employee]);

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/daily-log');
        }
    };

    const isOffline = detailedSession && ['Offline', 'Inactive'].includes(detailedSession.status);

    const presentThreshold = Number(hrSettings?.present_threshold) || 5.0;
    const halfDayThreshold = Number(hrSettings?.half_day_threshold) || 3.0;
    const totalWorkHours = Number(detailedSession?.total_work_hours || 0);

    const attendanceStatus = (() => {
        if (totalWorkHours >= presentThreshold) {
            return { label: 'Present', color: 'success' as const, borderColor: '#22C55E' };
        }
        if (totalWorkHours >= halfDayThreshold) {
            return { label: 'Half Day', color: 'warning' as const, borderColor: '#F59E0B' };
        }
        return { label: 'Absent', color: 'error' as const, borderColor: '#EF4444' };
    })();

    const activityStatus = isOffline
        ? { label: 'Inactive', color: 'default' as const, borderColor: '#919EAB' }
        : { label: 'Active', color: 'success' as const, borderColor: '#22C55E' };

    const formattedLogoutTime = (() => {
        if (!detailedSession) return '-';
        if (detailedSession.logout_time) return fDateTime(detailedSession.logout_time, 'h:mm:ss A');
        return isOffline ? 'Logout' : 'Active';
    })();

    const getPastelBg = (name: string) => {
        const colors = ['#E2F0CB', '#B5EAD7', '#C7CEEA', '#FFDAC1', '#FFB7B2', '#FF9AA2'];
        let hash = 0;
        for (let i = 0; i < name.length; i += 1) hash = name.charCodeAt(i) + ((hash * 31) - hash);
        return colors[Math.abs(hash) % colors.length];
    };

    const getPastelText = (name: string) => {
        const textColors = ['#4F7942', '#2D5A27', '#3F51B5', '#BF360C', '#C62828', '#AD1457'];
        let hash = 0;
        for (let i = 0; i < name.length; i += 1) hash = name.charCodeAt(i) + ((hash * 31) - hash);
        return textColors[Math.abs(hash) % textColors.length];
    };

    return (
        <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mb: { xs: 2, md: 3 } }}
            >
                <Typography variant="h4">
                    {detailedSession
                        ? `Details for ${detailedSession.employee_name || 'Employee'} - ${fDate(detailedSession.login_date, 'DD MMM YYYY')}`
                        : 'Daily Log Details'}
                </Typography>
                <Button
                    variant="outlined"
                    color="inherit"
                    startIcon={<IoMdArrowBack size={20} />}
                    onClick={handleBack}
                    sx={{
                        borderRadius: 1.5,
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 2.5,
                        '&:hover': {
                            bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
                            borderColor: 'text.primary',
                        },
                    }}
                >
                    Go Back
                </Button>
            </Stack>

            {loading ? (
                <Card sx={{ p: 6, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <CircularProgress />
                </Card>
            ) : !detailedSession ? (
                <Card sx={{ p: 6, textAlign: 'center' }}>
                    <Typography variant="body1" color="text.secondary">
                        Session details not found.
                    </Typography>
                </Card>
            ) : (
                <Card sx={{ p: 4, overflowX: 'hidden' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {/* Header Info - Matching Employee Profile Style */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 2 }}>
                            <Box
                                sx={{
                                    width: 100,
                                    height: 100,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    overflow: 'hidden',
                                    border: (theme) => `3px solid ${theme.palette.background.paper}`,
                                    boxShadow: (theme) =>
                                        `0 8px 24px ${theme.palette.mode === 'light' ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.4)'}`,
                                    flexShrink: 0,
                                    position: 'relative',
                                    bgcolor: (employeeDoc?.profile_picture || detailedSession.profile_picture)
                                        ? 'transparent'
                                        : getPastelBg(employeeDoc?.employee_name || detailedSession.employee_name || ''),
                                }}
                            >
                                {(employeeDoc?.profile_picture || detailedSession.profile_picture) ? (
                                    <Box
                                        component="img"
                                        src={employeeDoc?.profile_picture || detailedSession.profile_picture}
                                        sx={{ width: 1, height: 1, objectFit: 'cover' }}
                                    />
                                ) : (
                                    <Typography
                                        variant="h3"
                                        sx={{
                                            fontWeight: 800,
                                            fontFamily: 'inherit',
                                            color: getPastelText(employeeDoc?.employee_name || detailedSession.employee_name || ''),
                                        }}
                                    >
                                        {(employeeDoc?.employee_name || detailedSession.employee_name || '?').charAt(0).toUpperCase()}
                                    </Typography>
                                )}
                            </Box>

                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>
                                    {employeeDoc?.employee_name || detailedSession.employee_name || 'Employee'}
                                </Typography>
                                {(() => {
                                    const des = (employeeDoc?.designation || detailedSession.designation || '').trim();
                                    const dep = (employeeDoc?.department || detailedSession.department || '').trim();
                                    const validDes = des && des !== '-';
                                    const validDep = dep && dep !== '-';

                                    if (!validDes && !validDep) return null;

                                    const text = validDes && validDep ? `${des} at ${dep}` : validDes || dep;
                                    return (
                                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                            {text}
                                        </Typography>
                                    );
                                })()}
                                <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.disabled', fontWeight: 700 }}>
                                    ID: {detailedSession.employee || '-'}
                                </Typography>
                            </Box>

                            <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                                <Label
                                    variant="soft"
                                    color={attendanceStatus.color}
                                    sx={{
                                        textTransform: 'uppercase',
                                        fontWeight: 700,
                                        px: 1.5,
                                        py: 0.75,
                                        borderRadius: 1,
                                        border: `1px solid ${alpha(attendanceStatus.borderColor, 0.32)}`,
                                    }}
                                >
                                    {attendanceStatus.label}
                                </Label>
                                <Label
                                    variant="soft"
                                    color={activityStatus.color}
                                    sx={{
                                        textTransform: 'uppercase',
                                        fontWeight: 700,
                                        px: 1.5,
                                        py: 0.75,
                                        borderRadius: 1,
                                        border: `1px solid ${alpha(activityStatus.borderColor, 0.32)}`,
                                    }}
                                >
                                    {activityStatus.label}
                                </Label>
                            </Stack>
                        </Box>

                        <Tabs
                            value={currentTab}
                            onChange={(_event, newValue) => setCurrentTab(newValue)}
                            sx={{
                                px: 2,
                                borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
                                '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' },
                                '& .MuiTab-root': {
                                    py: 2,
                                    minHeight: 48,
                                    fontWeight: 700,
                                    fontSize: '0.875rem',
                                    color: 'text.secondary',
                                    '&.Mui-selected': { color: 'primary.main' },
                                    '& .MuiTab-iconWrapper': { mr: '10px !important' },
                                },
                            }}
                        >
                            <Tab
                                value="details"
                                label="Timeline Overview"
                                icon={<Iconify icon={"solar:chart-2-bold" as any} width={18} />}
                                iconPosition="start"
                            />
                            <Tab
                                value="location"
                                label="Location Tracking"
                                icon={<Iconify icon={"solar:map-point-bold" as any} width={18} />}
                                iconPosition="start"
                            />
                        </Tabs>

                        <Box sx={{ px: 2 }}>
                            {currentTab === 'details' && (
                                <Box
                                    display="grid"
                                    gridTemplateColumns={{
                                        xs: 'repeat(1, 1fr)',
                                        sm: 'repeat(2, 1fr)',
                                        lg: 'repeat(4, 1fr)',
                                    }}
                                    gap={2.5}
                                    sx={{ mb: 4 }}
                                >
                                    <HRKpiCard
                                        title="Login Time"
                                        total={detailedSession.login_time ? fDateTime(detailedSession.login_time, 'h:mm:ss A') : '-'}
                                        colorVariant="blue"
                                        icon={<Iconify icon={"solar:login-3-bold" as any} width={14} />}
                                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/daily-log-login.png`}
                                        valueFontSize={{ xs: '1.1rem', sm: '1.2rem' }}
                                        hideFooter
                                    />

                                    <HRKpiCard
                                        title="Logout Time"
                                        total={formattedLogoutTime}
                                        colorVariant="teal"
                                        icon={<Iconify icon={"solar:logout-3-bold" as any} width={14} />}
                                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/daily-log-logout.png`}
                                        valueFontSize={{ xs: '1.1rem', sm: '1.2rem' }}
                                        hideFooter
                                    />

                                    <HRKpiCard
                                        title="Total Work Hours"
                                        total={detailedSession.total_work_hours ? fDecimalHours(detailedSession.total_work_hours) : '0 secs'}
                                        colorVariant="emerald"
                                        icon={<Iconify icon={"solar:clock-circle-bold" as any} width={14} />}
                                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/daily-log-work-hours.png`}
                                        valueFontSize={{ xs: '1.1rem', sm: '1.2rem' }}
                                        hideFooter
                                    />

                                    <HRKpiCard
                                        title="Break Hours"
                                        total={detailedSession.total_break_hours ? fDecimalHours(detailedSession.total_break_hours) : '0 secs'}
                                        colorVariant="purple"
                                        icon={<Iconify icon={"solar:cup-hot-bold" as any} width={14} />}
                                        illustrationSrc={`${import.meta.env.BASE_URL}assets/icons/daily-log-break-hours.png`}
                                        valueFontSize={{ xs: '1.1rem', sm: '1.2rem' }}
                                        hideFooter
                                    />
                                </Box>
                            )}

                            <EmployeeDailyLogDetailsContent
                                detailedSession={detailedSession}
                                currentTab={currentTab}
                                hideSummary
                            />
                        </Box>
                    </Box>
                </Card>
            )}
        </DashboardContent>
    );
}
