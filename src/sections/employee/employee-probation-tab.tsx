import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';
import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import {
  confirmProbationOk,
  saveProbationReview,
  fetchEmailTemplates,
  markProbationNotOkAndExit,
  type EmployeeProbationDetails,
  fetchEmployeeProbationDetails,
} from 'src/api/probation';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { CustomSwitch } from 'src/sections/email-settings/view/email-settings-view';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

type Props = {
  employeeId: string;
  readOnly?: boolean;
  onUpdated?: () => void;
  onLoaded?: (details: EmployeeProbationDetails) => void;
};

export function EmployeeProbationTab({ employeeId, readOnly = false, onUpdated, onLoaded }: Props) {
  const router = useRouter();
  const { user } = useAuth();

  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  const canManage =
    !readOnly &&
    (user?.roles || []).some((role: string) =>
      ['hr', 'hr recruiter', 'administrator', 'system manager'].includes(role.toLowerCase())
    );

  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<EmployeeProbationDetails | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Add Review Dialog
  const [openReview, setOpenReview] = useState(false);
  const [reviewMonth, setReviewMonth] = useState<number>(1);
  const [reviewDate, setReviewDate] = useState<Dayjs | null>(dayjs());
  const [performanceRating, setPerformanceRating] = useState('Meets Expectations');
  const [reviewOutcome, setReviewOutcome] = useState('Satisfactory');
  const [warningIssued, setWarningIssued] = useState(false);
  const [warningRemarks, setWarningRemarks] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Probation OK Confirmation Dialog
  const [openConfirmOk, setOpenConfirmOk] = useState(false);
  const [sendMail, setSendMail] = useState(false);
  const [emailTemplates, setEmailTemplates] = useState<Array<{ name: string; subject?: string }>>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [customSubject, setCustomSubject] = useState('');

  // Probation Not OK / Exit Status Dialog (No automated email)
  const [openExitDialog, setOpenExitDialog] = useState(false);
  const [exitStatus, setExitStatus] = useState<'Left' | 'Terminated'>('Left');
  const [relievingDate, setRelievingDate] = useState<Dayjs | null>(dayjs());

  const loadDetails = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchEmployeeProbationDetails(employeeId);
      setDetails(res);
      onLoadedRef.current?.(res);
      const reviewedMonths = new Set((res.reviews || []).map((r) => Number(r.review_month)));
      const totalMonths = res.settings?.default_probation_months || 3;
      for (let m = 1; m <= totalMonths; m += 1) {
        if (!reviewedMonths.has(m)) {
          setReviewMonth(m);
          break;
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load probation details');
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleOpenConfirmOk = async () => {
    setOpenConfirmOk(true);
    setSendMail(false);
    setSelectedTemplate('');
    setCustomSubject('');
    if (emailTemplates.length === 0) {
      const templates = await fetchEmailTemplates();
      setEmailTemplates(templates);
    }
  };

  const handleSaveReview = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await saveProbationReview({
        employee: employeeId,
        review_month: reviewMonth,
        review_date: reviewDate ? reviewDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        performance_rating: performanceRating,
        review_outcome: reviewOutcome,
        warning_issued: warningIssued ? 1 : 0,
        warning_remarks: warningRemarks,
        remarks,
      });
      setOpenReview(false);
      setWarningIssued(false);
      setWarningRemarks('');
      setRemarks('');
      setSuccessMsg(`Month ${reviewMonth} probation review saved.`);
      await loadDetails();
      onUpdated?.();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmOk = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await confirmProbationOk({
        employee: employeeId,
        send_mail: sendMail ? 1 : 0,
        email_template: sendMail ? selectedTemplate : undefined,
        custom_subject: sendMail && customSubject ? customSubject : undefined,
      });
      setOpenConfirmOk(false);
      setSuccessMsg(
        res?.mail_sent
          ? 'Probation confirmed as OK and confirmation mail sent.'
          : 'Probation confirmed as OK (no email sent).'
      );
      await loadDetails();
      onUpdated?.();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to confirm probation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmExit = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await markProbationNotOkAndExit({
        employee: employeeId,
        new_status: exitStatus,
        relieving_date: relievingDate ? relievingDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      });
      setOpenExitDialog(false);
      setSuccessMsg(`Employee marked as ${exitStatus} (no automated email sent).`);
      await loadDetails();
      onUpdated?.();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update employee status');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!details) {
    return <Alert severity="error">{errorMsg || 'Unable to load probation details.'}</Alert>;
  }

  const { employee, settings, reviews } = details;

  if (employee.skip_probation) {
    return (
      <Alert severity="info">
        Probation is skipped for this employee.
      </Alert>
    );
  }
  const totalMonths = settings?.default_probation_months || 3;
  const maxWarnings = settings?.max_probation_warnings || 3;
  const reviewedMonths = new Set(reviews.map((r) => Number(r.review_month)));
  const availableMonths = Array.from({ length: totalMonths }, (_, i) => i + 1).filter(
    (m) => !reviewedMonths.has(m)
  );

  const statusColor =
    employee.probation_status === 'Probation OK'
      ? 'success'
      : employee.probation_status === 'Probation Not OK'
        ? 'error'
        : 'warning';

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Stack spacing={3}>
        {errorMsg && (
          <Alert severity="error" onClose={() => setErrorMsg('')}>
            {errorMsg}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')}>
            {successMsg}
          </Alert>
        )}

        {/* Probation Summary */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Probation Status
              </Typography>
              <Box sx={{ mt: 0.75 }}>
                <Label variant="soft" color={statusColor}>
                  {employee.probation_status}
                </Label>
              </Box>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Probation End Date ({totalMonths} Months)
              </Typography>
              <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 700 }}>
                {employee.probation_end_date ? fDate(employee.probation_end_date) : '-'}
              </Typography>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Monthly Reviews
              </Typography>
              <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 700 }}>
                {reviews.length} / {totalMonths} Completed
              </Typography>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Warnings Issued
              </Typography>
              <Typography
                variant="subtitle1"
                sx={{
                  mt: 0.5,
                  fontWeight: 700,
                  color: employee.warning_count > 0 ? 'error.main' : 'text.primary',
                }}
              >
                {employee.warning_count} / {maxWarnings}
              </Typography>
            </Card>
          </Grid>
        </Grid>

        {/* Policy Info */}
        <Alert severity={employee.probation_status === 'Probation OK' ? 'success' : 'info'}>
          {employee.probation_status === 'Probation OK'
            ? 'Probation confirmed. Paid/restricted leaves and Offer Letter generation are enabled.'
            : employee.probation_status === 'Probation Not OK'
              ? 'Probation marked Not OK. Offer Letter remains blocked; Training Certificate or Relieving/Termination Letter can be generated.'
              : `Employee is in ${totalMonths}-month probation. Restricted leaves and Offer Letter generation are blocked until Probation OK is confirmed.`}
        </Alert>

        {/* Action Toolbar (Hidden in Read-Only Detail View) */}
        {canManage && (
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            {availableMonths.length > 0 && employee.probation_status !== 'Probation OK' && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={() => setOpenReview(true)}
                sx={{ bgcolor: '#08a3cd', '&:hover': { bgcolor: '#068fb3' } }}
              >
                Add Monthly Review
              </Button>
            )}

            {employee.probation_status !== 'Probation OK' && (
              <Button
                variant="contained"
                color="success"
                startIcon={<Iconify icon="solar:check-circle-bold" />}
                onClick={handleOpenConfirmOk}
              >
                Confirm Probation OK
              </Button>
            )}

            {employee.probation_status !== 'Probation OK' && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<Iconify icon="solar:close-circle-bold" />}
                onClick={() => setOpenExitDialog(true)}
              >
                Probation Not OK / Relieve
              </Button>
            )}

            {employee.probation_status === 'Probation Not OK' && (
              <Button
                variant="outlined"
                color="primary"
                startIcon={<Iconify icon="solar:document-text-bold" />}
                onClick={() => router.push('/hr-document-generation/new')}
              >
                Generate Training / Relieving Letter
              </Button>
            )}
          </Stack>
        )}

        {/* Monthly Reviews Table */}
        <Card variant="outlined">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Month</TableCell>
                  <TableCell>Review Date</TableCell>
                  <TableCell>Rating</TableCell>
                  <TableCell>Outcome</TableCell>
                  <TableCell>Warning</TableCell>
                  <TableCell>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reviews.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No monthly probation reviews recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  reviews.map((rev) => (
                    <TableRow key={rev.name} hover>
                      <TableCell>
                        <Typography variant="subtitle2">Month {rev.review_month}</Typography>
                      </TableCell>
                      <TableCell>{rev.review_date ? fDate(rev.review_date) : '-'}</TableCell>
                      <TableCell>{rev.performance_rating}</TableCell>
                      <TableCell>
                        <Label
                          variant="soft"
                          color={
                            rev.review_outcome === 'Probation OK' || rev.review_outcome === 'Satisfactory'
                              ? 'success'
                              : 'error'
                          }
                        >
                          {rev.review_outcome}
                        </Label>
                      </TableCell>
                      <TableCell>
                        {rev.warning_issued ? (
                          <Label variant="soft" color="error">
                            Warning{rev.warning_remarks ? `: ${rev.warning_remarks}` : ''}
                          </Label>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{rev.remarks || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* Add Monthly Review Dialog (New Leave Type Style) */}
        <Dialog
          open={openReview}
          onClose={() => setOpenReview(false)}
          fullWidth
          maxWidth="sm"
          PaperProps={{ sx: { borderRadius: 2, boxShadow: (t) => t.customShadows.z24 } }}
        >
          <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Add Monthly Probation Review</Typography>
            <Iconify icon="mingcute:close-line" onClick={() => setOpenReview(false)} sx={{ cursor: 'pointer', color: 'text.disabled' }} />
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr' }} gap={3}>
                <FormControl fullWidth>
                  <InputLabel shrink>Review Month</InputLabel>
                  <Select
                    label="Review Month"
                    value={reviewMonth}
                    onChange={(e) => setReviewMonth(Number(e.target.value))}
                  >
                    {availableMonths.map((m) => (
                      <MenuItem key={m} value={m}>
                        Month {m}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <DatePicker
                  label="Review Date"
                  value={reviewDate}
                  onChange={(newVal) => setReviewDate(newVal)}
                  format="DD-MM-YYYY"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputLabelProps: { shrink: true },
                    },
                  }}
                />

                <FormControl fullWidth>
                  <InputLabel shrink>Performance Rating</InputLabel>
                  <Select
                    label="Performance Rating"
                    value={performanceRating}
                    onChange={(e) => setPerformanceRating(e.target.value)}
                  >
                    <MenuItem value="Exceeds Expectations">Exceeds Expectations</MenuItem>
                    <MenuItem value="Meets Expectations">Meets Expectations</MenuItem>
                    <MenuItem value="Needs Improvement">Needs Improvement</MenuItem>
                    <MenuItem value="Unsatisfactory">Unsatisfactory</MenuItem>
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel shrink>Review Outcome</InputLabel>
                  <Select
                    label="Review Outcome"
                    value={reviewOutcome}
                    onChange={(e) => setReviewOutcome(e.target.value)}
                  >
                    <MenuItem value="Satisfactory">Satisfactory</MenuItem>
                    <MenuItem value="Needs Improvement">Needs Improvement</MenuItem>
                    <MenuItem value="Probation Not OK">Probation Not OK</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {employee.warning_count < maxWarnings && (
                <FormControlLabel
                  control={
                    <CustomSwitch
                      checked={warningIssued}
                      onChange={(e) => setWarningIssued(e.target.checked)}
                    />
                  }
                  label={`Issue Warning (${employee.warning_count}/${maxWarnings} used)`}
                  sx={{ m: 0, '& .MuiFormControlLabel-label': { ml: 1 } }}
                />
              )}

              {warningIssued && (
                <TextField
                  fullWidth
                  label="Warning Remarks"
                  value={warningRemarks}
                  onChange={(e) => setWarningRemarks(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              )}

              <TextField
                fullWidth
                multiline
                rows={3}
                label="Review Remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Box>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 2 }}>
            <Button
              fullWidth
              size="large"
              variant="contained"
              onClick={handleSaveReview}
              disabled={submitting}
              sx={{ bgcolor: '#08a3cd', '&:hover': { bgcolor: '#068fb3' } }}
            >
              {submitting ? 'Saving...' : 'Save Review'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Probation OK Confirmation Dialog (New Leave Type Style) */}
        <Dialog
          open={openConfirmOk}
          onClose={() => setOpenConfirmOk(false)}
          fullWidth
          maxWidth="sm"
          PaperProps={{ sx: { borderRadius: 2, boxShadow: (t) => t.customShadows.z24 } }}
        >
          <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Confirm Probation OK</Typography>
            <Iconify icon="mingcute:close-line" onClick={() => setOpenConfirmOk(false)} sx={{ cursor: 'pointer', color: 'text.disabled' }} />
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Alert severity="info">
                Confirming <strong>Probation OK</strong> will unlock restricted leaves and Offer Letter
                generation for <strong>{employee.employee_name}</strong>.
              </Alert>

              <FormControlLabel
                control={
                  <CustomSwitch checked={sendMail} onChange={(e) => setSendMail(e.target.checked)} />
                }
                label="Send Probation Confirmation Mail"
                sx={{ m: 0, '& .MuiFormControlLabel-label': { ml: 1 } }}
              />

              {sendMail && (
                <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr' }} gap={3}>
                  <FormControl fullWidth>
                    <InputLabel shrink>Email Template</InputLabel>
                    <Select
                      label="Email Template"
                      value={selectedTemplate}
                      onChange={(e) => setSelectedTemplate(e.target.value)}
                      displayEmpty
                    >
                      <MenuItem value="" disabled>
                        Select Email Template
                      </MenuItem>
                      {emailTemplates.map((tpl) => (
                        <MenuItem key={tpl.name} value={tpl.name}>
                          {tpl.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    label="Custom Subject (Optional)"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Box>
              )}
            </Box>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 2 }}>
            <Button
              fullWidth
              size="large"
              variant="contained"
              onClick={handleConfirmOk}
              disabled={submitting || (sendMail && !selectedTemplate)}
              sx={{ bgcolor: '#08a3cd', '&:hover': { bgcolor: '#068fb3' } }}
            >
              {submitting ? 'Confirming...' : sendMail ? 'Confirm & Send Mail' : 'Confirm Only'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Probation Not OK / Exit Status Dialog (New Leave Type Style, No Automated Email) */}
        <Dialog
          open={openExitDialog}
          onClose={() => setOpenExitDialog(false)}
          fullWidth
          maxWidth="sm"
          PaperProps={{ sx: { borderRadius: 2, boxShadow: (t) => t.customShadows.z24 } }}
        >
          <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Probation Not OK — Update Employee Status</Typography>
            <Iconify icon="mingcute:close-line" onClick={() => setOpenExitDialog(false)} sx={{ cursor: 'pointer', color: 'text.disabled' }} />
          </DialogTitle>

          <DialogContent dividers>
            <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Alert severity="warning">
                This will mark probation as <strong>Probation Not OK</strong> and update employee
                status to <strong>{exitStatus}</strong>. <strong>No automated email</strong> will be
                sent.
              </Alert>

              <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr' }} gap={3}>
                <FormControl fullWidth>
                  <InputLabel shrink>New Employee Status</InputLabel>
                  <Select
                    label="New Employee Status"
                    value={exitStatus}
                    onChange={(e) => setExitStatus(e.target.value as 'Left' | 'Terminated')}
                  >
                    <MenuItem value="Left">Left</MenuItem>
                    <MenuItem value="Terminated">Terminated</MenuItem>
                  </Select>
                </FormControl>

                <DatePicker
                  label="Relieving Date"
                  value={relievingDate}
                  onChange={(newVal) => setRelievingDate(newVal)}
                  format="DD-MM-YYYY"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputLabelProps: { shrink: true },
                    },
                  }}
                />
              </Box>
            </Box>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 2 }}>
            <Button
              fullWidth
              size="large"
              variant="contained"
              color="error"
              onClick={handleConfirmExit}
              disabled={submitting}
            >
              {submitting ? 'Updating...' : `Mark ${exitStatus}`}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </LocalizationProvider>
  );
}
