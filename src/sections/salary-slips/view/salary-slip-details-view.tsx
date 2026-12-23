import dayjs from 'dayjs';
import { useParams } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Popover from '@mui/material/Popover';
import Divider from '@mui/material/Divider';
import { alpha } from '@mui/material/styles';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import LoadingButton from '@mui/lab/LoadingButton';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fNumber } from 'src/utils/format-number';

import { getHRSettings } from 'src/api/hr-management';
import { DashboardContent } from 'src/layouts/dashboard';
import {
  deleteSalarySlip,
  submitSalarySlip,
  getSalarySlipWithDetails,
  getSalarySlipDownloadUrl,
  getSalarySlipPermissions,
} from 'src/api/salary-slips';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { ConfirmDialog } from 'src/components/confirm-dialog';

import { useAuth } from 'src/auth/auth-context';

import { SalaryBreakdownCards } from '../salary-breakdown-cards';
import { SalarySlipEditDialog } from '../salary-slip-edit-dialog';

// ----------------------------------------------------------------------

export function SalarySlipDetailsView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [slip, setSlip] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hrSettings, setHRSettings] = useState<any>({
    default_currency: 'INR',
    currency_symbol: '₹',
    default_locale: 'en-IN',
  });
  const [isHR, setIsHR] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  const [openEdit, setOpenEdit] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [popoverState, setPopoverState] = useState<{ el: HTMLButtonElement | null; type: string }>({
    el: null,
    type: '',
  });
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [details, settings, slipPerms] = await Promise.all([
        getSalarySlipWithDetails(id),
        getHRSettings().catch(() => null),
        getSalarySlipPermissions().catch(() => null),
      ]);
      setSlip(details);
      if (settings) setHRSettings(settings);

      const userRoles = user?.roles || [];
      const hasHRRole = userRoles.some((r: string) => ['HR Manager', 'HR', 'System Manager', 'Administrator'].includes(r));
      setIsHR(hasHRRole);
      setCanEdit(hasHRRole || !!slipPerms?.write);
      setCanDelete(hasHRRole || !!slipPerms?.delete);
    } catch (error: any) {
      setSnackbar({
        open: true,
        message: error?.message || 'Failed to load salary slip details',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePopoverOpen = (event: React.MouseEvent<HTMLButtonElement>, type: string) => {
    setPopoverState({ el: event.currentTarget, type });
  };

  const handlePopoverClose = () => {
    setPopoverState((prev) => ({ ...prev, el: null }));
  };

  const handleDownload = () => {
    if (!slip?.name) return;
    const url = getSalarySlipDownloadUrl(slip.name);
    window.open(url, '_blank');
  };

  const handleConfirmSubmit = async () => {
    if (!slip?.name) return;
    setSubmitting(true);
    try {
      await submitSalarySlip(slip.name);
      setSnackbar({ open: true, message: 'Salary slip submitted successfully', severity: 'success' });
      setSubmitOpen(false);
      await loadData();
    } catch (error: any) {
      setSnackbar({ open: true, message: error?.message || 'Failed to submit salary slip', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!slip?.name) return;
    setDeleting(true);
    try {
      await deleteSalarySlip(slip.name);
      setSnackbar({ open: true, message: 'Salary slip deleted successfully', severity: 'success' });
      setDeleteOpen(false);
      router.push('/salary-slips');
    } catch (error: any) {
      setSnackbar({ open: true, message: error?.message || 'Failed to delete salary slip', severity: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (date: string) => {
    if (!date) return '-';
    return dayjs(date).format('DD-MM-YYYY');
  };

  const formatHoursToHrMin = (hours: number) => {
    if (!hours) return '';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h > 0 && m > 0) return `${h}hr ${m}mins`;
    if (h > 0) return `${h}hr`;
    return `${m}mins`;
  };

  const getFilteredBreakdown = () => {
    const bd = slip?.days_breakdown || [];
    switch (popoverState.type) {
      case 'present':
        return bd.filter((d: any) => d.status?.includes('Work') || d.status?.includes('Paid Leave') || d.status?.includes('Holiday'));
      case 'physical':
        return bd.filter((d: any) => d.status?.includes('Work'));
      case 'absent':
        return bd.filter((d: any) => d.status?.includes('Absent') || d.status?.includes('Unpaid Leave'));
      case 'half_day':
        return bd.filter((d: any) => d.status?.includes('(0.5)'));
      case 'holiday':
        return bd.filter((d: any) => d.status?.includes('Holiday'));
      case 'unpaid_leave':
        return bd.filter((d: any) => d.status?.includes('Unpaid Leave'));
      case 'paid_leave':
        return bd.filter((d: any) => d.status?.includes('Paid Leave'));
      case 'lop':
        return bd.filter((d: any) => d.status?.includes('Absent') || d.status?.includes('Unpaid Leave'));
      case 'extra_work':
        return bd.filter((d: any) => (d.is_holiday || d.is_weekend) && d.status?.includes('Work'));
      default:
        return bd;
    }
  };

  const getPopoverTitle = () => {
    switch (popoverState.type) {
      case 'present': return 'Present Days';
      case 'physical': return 'Physical Attendance';
      case 'absent': return 'Absent Days';
      case 'half_day': return 'Half Days';
      case 'holiday': return 'Holidays';
      case 'unpaid_leave': return 'Unpaid Leaves';
      case 'paid_leave': return 'Paid Leaves';
      case 'lop': return 'LOP Days';
      case 'extra_work': return 'Extra Work Days';
      default: return 'Attendance Breakdown';
    }
  };

  const openPopover = Boolean(popoverState.el);
  const filteredBreakdown = getFilteredBreakdown();
  const isDraft = Number(slip?.docstatus || 0) === 0;

  if (loading) {
    return (
      <DashboardContent maxWidth={false}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 360 }}>
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  if (!slip) {
    return (
      <DashboardContent maxWidth={false}>
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Salary Slip not found
          </Typography>
          <Button variant="outlined" onClick={() => router.push('/salary-slips')}>
            Go Back
          </Button>
        </Card>
      </DashboardContent>
    );
  }

  const renderInfoAction = (type: string) =>
    slip.days_breakdown && slip.days_breakdown.length > 0 ? (
      <IconButton size="small" onClick={(e) => handlePopoverOpen(e, type)} sx={{ p: 0.5, color: 'info.main' }}>
        <Iconify icon={'eva:info-outline' as any} width={16} />
      </IconButton>
    ) : undefined;

  return (
    <DashboardContent maxWidth={false}>
      {/* Top Action Bar */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Salary Slip: {slip.name}
        </Typography>

        <Stack direction="row" spacing={1.25} flexWrap="wrap">
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon={'solar:arrow-left-linear' as any} />}
            onClick={() => router.push('/salary-slips')}
          >
            Go Back
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon={'solar:printer-bold' as any} />}
            onClick={handleDownload}
          >
            Print
          </Button>

          {isDraft && canEdit && isHR && (
            <Button
              variant="contained"
              color="warning"
              startIcon={<Iconify icon={'solar:pen-bold' as any} />}
              onClick={() => setOpenEdit(true)}
              sx={{ color: 'common.white' }}
            >
              Edit
            </Button>
          )}

          {isDraft && isHR && (
            <Button
              variant="contained"
              color="success"
              startIcon={<Iconify icon={'solar:check-circle-bold' as any} />}
              onClick={() => setSubmitOpen(true)}
            >
              Submit
            </Button>
          )}

          {isDraft && canDelete && isHR && (
            <Button
              variant="contained"
              color="error"
              startIcon={<Iconify icon={'solar:trash-bin-trash-bold' as any} />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
          )}
        </Stack>
      </Stack>

      <Card sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 2 }}>
        {/* Header Banner */}
        <Box
          sx={{
            p: 2,
            mb: 3,
            textAlign: 'center',
            borderRadius: 2,
            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
            border: (theme) => `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
          }}
        >
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 800, color: 'primary.main', fontSize: '22px' }}>
            SALARY SLIP
          </Typography>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Period: {formatDate(slip.pay_period_start)} — {formatDate(slip.pay_period_end)}
          </Typography>
        </Box>

        {/* Employee Details */}
        <Box sx={{ mb: 4 }}>
          <Box
            sx={{
              borderRadius: 1.5,
              display: 'grid',
              overflow: 'hidden',
              bgcolor: 'background.paper',
              border: (theme) => `1px solid ${theme.palette.divider}`,
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            }}
          >
            <SubHeader title="Employee Information" />
            <InfoRow label="Employee Name" value={slip.employee_name || '-'} />
            <InfoRow label="Employee ID" value={slip.employee_id || slip.employee || '-'} />
            <Box />

            <SubHeader title="Contact Details" />
            <InfoRow label="Official Email" value={slip.email || '-'} />
            <InfoRow label="Personal Email" value={slip.personal_email || '-'} />
            <InfoRow label="Employee Phone Number" value={slip.phone_number || '-'} />

            <SubHeader title="Job Details" />
            <InfoRow label="Department" value={slip.department || '-'} />
            <InfoRow label="Designation" value={slip.designation || '-'} />
            <InfoRow label="Date of Joining" value={formatDate(slip.date_of_joining)} />

            <SubHeader title="Bank Details" />
            <InfoRow label="Account Name" value={slip.bank_account_name || '-'} />
            <InfoRow label="Account No" value={slip.account_number || '-'} />
            <InfoRow label="Bank Name" value={slip.bank_name || '-'} />
            <InfoRow label="Branch" value={slip.branch || '-'} />
            <InfoRow label="IFSC" value={slip.ifsc_code || '-'} />
            <Box />
          </Box>
        </Box>

        {/* Attendance Summary */}
        <Box sx={{ mb: 4 }}>
          <SectionHeader title="Attendance Summary" icon="solar:calendar-date-bold" color="warning.main" />
          <Box
            sx={{
              p: 3,
              borderRadius: 2,
              display: 'grid',
              gap: 3,
              bgcolor: (theme) => alpha(theme.palette.warning.main, 0.04),
              border: (theme) => `1px solid ${alpha(theme.palette.warning.main, 0.12)}`,
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            }}
          >
            <InfoRow label="Pay Period Days" value={slip.total_days_in_period || 0} />
            <Box />
            <Box sx={{ gridColumn: { md: 'span 2' } }}>
              <InfoRow label="Calculation Base (Month)" value={slip.total_working_days || 0} />
            </Box>
            <Divider sx={{ gridColumn: '1 / -1', my: 1 }} />

            <InfoRow label="No of Present Days" value={slip.actual_present_days || 0} action={renderInfoAction('present')} />
            <InfoRow label="Physical Attendance" value={slip.physical_attendance_days || 0} action={renderInfoAction('physical')} />
            <InfoRow label="No of Absent" value={slip.lop_days || 0} action={renderInfoAction('absent')} />
            <InfoRow label="No of Half Day" value={slip.half_day_count || 0} action={renderInfoAction('half_day')} />
            <InfoRow label="Holidays Found" value={slip.holiday_count || 0} action={renderInfoAction('holiday')} />
            <InfoRow label="No of Unpaid Leave" value={slip.no_of_leave || 0} action={renderInfoAction('unpaid_leave')} />
            <InfoRow label="No of Paid Leave" value={slip.no_of_paid_leave || 0} action={renderInfoAction('paid_leave')} />
            <InfoRow label="LOP Days" value={slip.lop_days || 0} action={renderInfoAction('lop')} />
            <InfoRow label="Extra Work Days" value={slip.extra_work_days || 0} action={renderInfoAction('extra_work')} />
            <InfoRow
              label="Extra Work Pay"
              value={`${hrSettings.currency_symbol}${fNumber(slip.extra_work_amount || 0, { locale: hrSettings.default_locale })}`}
            />
          </Box>
        </Box>

        {/* Calculation Logic & Breakdown */}
        <Box sx={{ mb: 4 }}>
          <SectionHeader title="Calculation Logic & Breakdown" icon="solar:programming-bold" color="info.main" />

          <Box
            sx={{
              p: 2,
              mb: 2,
              borderRadius: 2,
              display: 'grid',
              gap: 1,
              bgcolor: (theme) => alpha(theme.palette.info.main, 0.04),
              border: (theme) => `1px solid ${alpha(theme.palette.info.main, 0.12)}`,
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            }}
          >
            <InfoRow label="Calc Source" value={slip.calc_source || 'Attendance'} />
            <InfoRow label="Holiday Handling" value={slip.holiday_handling?.includes('Exclude') ? 'Excluded' : 'Included'} />
            <InfoRow label="Monthly Base" value={`${slip.total_working_days || 0} Days`} />
          </Box>

          <Box
            sx={{
              p: 3,
              borderRadius: 2.5,
              position: 'relative',
              overflow: 'hidden',
              bgcolor: (theme) => alpha(theme.palette.info.main, 0.03),
              border: (theme) => `1px solid ${alpha(theme.palette.info.main, 0.1)}`,
            }}
          >
            <Stack spacing={2} sx={{ position: 'relative', zIndex: 1 }}>
              <Typography variant="overline" sx={{ color: 'info.main', fontWeight: 900, fontSize: 14 }}>
                Prorated Salary Formula
              </Typography>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2.5 }}>
                <FormulaChip
                  label="Gross Pay"
                  value={`${hrSettings.currency_symbol}${fNumber(slip.grand_gross_pay ?? slip.gross_pay ?? 0)}`}
                  color="success"
                  currencySymbol={hrSettings.currency_symbol}
                />
                <Typography variant="h5" sx={{ color: 'text.disabled', fontWeight: 300 }}>÷</Typography>
                <FormulaChip label="Working Days" value={`${slip.total_working_days || 0}`} color="info" />
                <Typography variant="h5" sx={{ color: 'text.disabled', fontWeight: 300 }}>×</Typography>
                <FormulaChip label="LOP Days" value={`${slip.lop_days || 0}`} color="error" />
                <Typography variant="h5" sx={{ px: 1, color: 'text.primary', fontWeight: 300 }}>=</Typography>
                <Box
                  sx={{
                    px: 3,
                    py: 1.5,
                    borderRadius: 1.5,
                    bgcolor: (theme) => alpha(theme.palette.error.main, 0.08),
                    border: (theme) => `1px solid ${alpha(theme.palette.error.main, 0.2)}`,
                  }}
                >
                  <Typography variant="subtitle1" sx={{ color: 'error.main', fontWeight: 900, display: 'flex', alignItems: 'center' }}>
                    LOP:
                    <Box component="span" sx={{ fontFamily: "Arial, 'sans-serif'", ml: 1, mr: 0.5 }}>
                      {hrSettings.currency_symbol}
                    </Box>
                    {fNumber(slip.lop || 0)}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </Box>
        </Box>

        <Divider sx={{ my: 4, borderStyle: 'dashed' }} />

        {/* Earnings & Deductions Cards */}
        <Box sx={{ mb: 4 }}>
          <SalaryBreakdownCards
            earnings={slip.earnings || []}
            deductions={slip.deductions || []}
            standardEarnings={slip.standard_earnings || []}
            standardDeductions={slip.standard_deductions || []}
            standardGrossPay={slip.standard_gross_pay}
            earnedGrossPay={slip.grand_gross_pay ?? slip.gross_pay ?? 0}
            totalDeduction={slip.total_deduction || 0}
            lopAmount={slip.lop || 0}
            wfhDays={slip.wfh_days || 0}
            wfhSalaryPercentage={slip.wfh_salary_percentage ?? 60}
            extraWorkDays={slip.extra_work_days || 0}
            extraWorkAmount={slip.extra_work_amount || 0}
            sandwichLeaveDays={slip.sandwich_leave_days || 0}
            calcSource={slip.calc_source}
            daysBreakdown={slip.days_breakdown || []}
            showSnapshot={false}
          />
        </Box>

        {/* Net Salary Payable */}
        <Box
          sx={{
            p: 3,
            mt: 1,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: 'common.white',
            background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            boxShadow: (theme) => `0 8px 24px -4px ${alpha(theme.palette.primary.main, 0.4)}`,
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, letterSpacing: 1 }}>
              NET SALARY PAYABLE
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.72, fontWeight: 500 }}>
              (Gross Earnings - Total Deductions)
            </Typography>
          </Box>
          <Typography variant="h3" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center' }}>
            <Box component="span" sx={{ fontFamily: "Arial, 'sans-serif'", mr: 1, fontSize: '0.7em', color: 'common.white' }}>
              {hrSettings.currency_symbol}
            </Box>
            {fNumber(slip.grand_net_pay ?? slip.net_pay ?? 0, { locale: hrSettings.default_locale })}
          </Typography>
        </Box>
      </Card>

      {/* Attendance Popover */}
      <Popover
        open={openPopover}
        anchorEl={popoverState.el}
        onClose={handlePopoverClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { p: 2, width: 400, maxHeight: 400 } }}
        disableScrollLock
      >
        <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>
          {getPopoverTitle()}
        </Typography>
        <Scrollbar>
          <Stack spacing={1.5}>
            {filteredBreakdown.length > 0 ? (
              filteredBreakdown.map((day: any, idx: number) => {
                let colorStr = 'text.secondary';
                if (day.status?.includes('Work') && day.status?.includes('Absent')) colorStr = 'warning.main';
                else if (day.status?.includes('Absent')) colorStr = 'error.main';
                else if (day.status?.includes('Work')) colorStr = 'success.main';
                else if (day.status?.includes('Holiday')) colorStr = 'info.main';
                else if (day.status?.includes('Leave')) colorStr = 'warning.main';

                return (
                  <Box
                    key={idx}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      py: 1,
                      px: 1.5,
                      borderRadius: 1,
                      '&:hover': { bgcolor: 'action.hover' },
                      ...(idx !== filteredBreakdown.length - 1 && {
                        borderBottom: (theme) => `1px dashed ${theme.palette.divider}`,
                      }),
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {dayjs(day.date).format('DD-MM-YYYY - dddd')}
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                      <Typography
                        variant="caption"
                        sx={{
                          color: colorStr,
                          fontWeight: 700,
                          px: 1,
                          py: 0.25,
                          borderRadius: 0.5,
                          bgcolor: (theme) =>
                            alpha(
                              theme.palette[colorStr.replace('.main', '') as 'success' | 'info' | 'warning' | 'error']?.main ||
                                theme.palette.text.secondary,
                              0.12
                            ),
                        }}
                      >
                        {day.status?.replaceAll('(1.0)', 'Full Day').replaceAll('(0.5)', 'Half Day').replace('Work', 'Present')}
                      </Typography>
                      {day.hours ? (
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                          {formatHoursToHrMin(day.hours)}
                        </Typography>
                      ) : null}
                    </Box>
                  </Box>
                );
              })
            ) : (
              <Typography variant="caption" sx={{ color: 'text.disabled', fontStyle: 'italic', textAlign: 'center', display: 'block', mt: 1 }}>
                No days found for this category
              </Typography>
            )}
          </Stack>
        </Scrollbar>
      </Popover>

      <SalarySlipEditDialog
        key={slip?.name || 'edit'}
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        slip={slip}
        onSuccess={async (message) => {
          setSnackbar({ open: true, message, severity: 'success' });
          await loadData();
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Salary Slip"
        content="Are you sure you want to delete this salary slip? This action cannot be undone."
        action={
          <LoadingButton variant="contained" color="error" loading={deleting} onClick={handleConfirmDelete}>
            Delete
          </LoadingButton>
        }
      />

      <ConfirmDialog
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        title="Submit Salary Slip"
        content="Are you sure you want to submit this salary slip? This action is permanent and will finalize the slip."
        icon="solar:check-circle-bold"
        iconColor="success.main"
        action={
          <LoadingButton variant="contained" color="success" loading={submitting} onClick={handleConfirmSubmit}>
            Submit
          </LoadingButton>
        }
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function SectionHeader({ title, icon, color = 'text.secondary' }: { title: string; icon: string; color?: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
      <Iconify icon={icon as any} width={22} sx={{ mr: 1.5, color }} />
      <Typography variant="subtitle1" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {title}
      </Typography>
    </Box>
  );
}

function InfoRow({ label, value, action }: { label: string; value: string | number; action?: React.ReactNode }) {
  return (
    <Box sx={{ px: 2.5, py: 2 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontWeight: 500, fontSize: '14px' }}>
        {label}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.5}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {value}
        </Typography>
        {action}
      </Stack>
    </Box>
  );
}

function SubHeader({ title }: { title: string }) {
  return (
    <Box
      sx={{
        gridColumn: '1 / -1',
        bgcolor: 'rgb(245 245 245 / 56%)',
        py: 1.5,
        px: 2.5,
        borderBottom: (theme) => `1px solid ${alpha(theme.palette.divider, 0.4)}`,
      }}
    >
      <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: 13 }}>
        {title}
      </Typography>
    </Box>
  );
}

function FormulaChip({
  label,
  value,
  color,
  currencySymbol,
}: {
  label: string;
  value: string;
  color: 'success' | 'info' | 'error' | 'primary';
  currencySymbol?: string;
}) {
  const isCurrency = value.startsWith(currencySymbol || '');
  const displayValue = isCurrency ? value.replace(currencySymbol || '', '') : value;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        px: 2.5,
        py: 1.25,
        minWidth: 100,
        borderRadius: 2,
        bgcolor: 'background.paper',
        border: (theme) => `1px solid ${alpha(theme.palette[color].main, 0.2)}`,
        boxShadow: (theme) => `0 4px 12px -4px ${alpha(theme.palette[color].main, 0.15)}`,
      }}
    >
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', mb: 0.5 }}>
        {label}
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 800, color: `${color}.main`, display: 'flex', alignItems: 'center' }}>
        {isCurrency && (
          <Box component="span" sx={{ fontFamily: "Arial, 'sans-serif'", mr: 0.5, fontSize: '0.9em' }}>
            {currencySymbol}
          </Box>
        )}
        {displayValue}
      </Typography>
    </Box>
  );
}
