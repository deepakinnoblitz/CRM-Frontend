import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { IoMdArrowBack } from 'react-icons/io';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import { styled } from '@mui/material/styles';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import Autocomplete from '@mui/material/Autocomplete';
import FormHelperText from '@mui/material/FormHelperText';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useRouter } from 'src/routes/hooks';

import { DashboardContent } from 'src/layouts/dashboard';
import locationData from 'src/assets/data/location_data.json';
import {
  type Tender,
  getTender,
  createTender,
  updateTender,
  type TenderSource,
  fetchTenderSources,
} from 'src/api/tender';

// ----------------------------------------------------------------------

const Android12Switch = styled(Switch)(() => ({
  padding: 8,
  '& .MuiSwitch-track': {
    borderRadius: 22 / 2,
    '&::before, &::after': {
      content: '""',
      position: 'absolute',
      top: '50%',
      transform: 'translateY(-50%)',
      width: 16,
      height: 16,
    },
    '&::before': {
      backgroundImage: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" height="16" width="16" viewBox="0 0 24 24"><path fill="${encodeURIComponent(
        '#fff'
      )}" d="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z"/></svg>')`,
      left: 12,
    },
  },
  '& .MuiSwitch-thumb': {
    boxShadow: 'none',
    width: 16,
    height: 16,
    margin: 2,
  },
}));

const STATUS_OPTIONS: Tender['status'][] = ['To submit', 'Submitted', 'Won', 'Lost', 'Disqualified'];
const STAGE_OPTIONS: Tender['stage'][] = [
  'Pre-bid meeting',
  'Clarification',
  'Reverse auction',
  'Won',
  'Lost',
  'Disqualified',
];

export function TenderCreateEditView({ isEdit = false }: { isEdit?: boolean }) {
  const { id } = useParams();
  const router = useRouter();

  const [portals, setPortals] = useState<TenderSource[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    tender_number?: string;
    portal?: string;
    department_name?: string;
    disqualification_reason?: string;
  }>({});
  const [formData, setFormData] = useState<Partial<Tender>>({
    tender_number: '',
    portal: '',
    department_name: '',
    description: '',
    city: '',
    state: '',
    submitted_price: undefined,
    published_date: '',
    due_date: '',
    submitted_date: '',
    result_date: '',
    status: 'To submit',
    stage: 'Pre-bid meeting',
    disqualification_reason: '',
    clarification_raised: 0,
    comments: '',
  });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  useEffect(() => {
    fetchTenderSources(true).then(setPortals).catch(console.error);
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      getTender(decodeURIComponent(id))
        .then((doc) => setFormData(doc))
        .catch((err) => {
          setSnackbar({ open: true, message: err.message || 'Failed to load tender', severity: 'error' });
        });
    }
  }, [isEdit, id]);

  const indiaData = (locationData as any[]).find((c) => c.country === 'India') || (locationData as any[])[0];
  const stateOptions: string[] = indiaData
    ? [...indiaData.states.map((s: any) => s.name), 'Others']
    : ['Others'];

  const selectedStateObj = indiaData?.states?.find((s: any) => s.name === formData.state);
  const cityOptions: string[] =
    formData.state === 'Others'
      ? ['Others']
      : selectedStateObj
        ? [...selectedStateObj.cities, 'Others']
        : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};
    if (!formData.tender_number?.trim()) newErrors.tender_number = 'Tender Number is required';
    if (!formData.portal) newErrors.portal = 'Please select a portal';
    if (!formData.department_name?.trim()) newErrors.department_name = 'Department Name is required';
    if (
      (formData.status === 'Disqualified' || formData.stage === 'Disqualified') &&
      !formData.disqualification_reason?.trim()
    ) {
      newErrors.disqualification_reason = 'Disqualification Reason is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setSnackbar({
        open: true,
        message: 'Please fill all required fields',
        severity: 'error',
      });
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      if (isEdit && id) {
        const decodedId = decodeURIComponent(id);
        await updateTender(decodedId, formData);
        setSnackbar({ open: true, message: 'Tender updated successfully', severity: 'success' });
        router.push(`/tenders/${encodeURIComponent(decodedId)}/view`);
      } else {
        const created = await createTender(formData);
        setSnackbar({ open: true, message: 'Tender created successfully', severity: 'success' });
        router.push(`/tenders/${encodeURIComponent(created.name)}/view`);
      }
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to save tender', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4">{isEdit ? 'Edit Tender' : 'New Tender'}</Typography>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<IoMdArrowBack size={20} />}
            onClick={() => router.back()}
            sx={{
              borderRadius: 1.5,
              fontWeight: 600,
              textTransform: 'none',
              px: 2.5,
            }}
          >
            Go Back
          </Button>
          <Button
            type="submit"
            form="tender-form"
            variant="contained"
            disabled={submitting}
            sx={{
              borderRadius: 1.5,
              bgcolor: '#08a3cd',
              color: 'common.white',
              '&:hover': { bgcolor: '#068fb3' },
            }}
          >
            {submitting ? <CircularProgress size={20} color="inherit" /> : isEdit ? 'Update Tender' : 'Save Tender'}
          </Button>
        </Stack>
      </Box>

      <Card sx={{ p: 4, mb: 3 }}>
        <form id="tender-form" noValidate onSubmit={handleSubmit}>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Tender Number"
                  value={formData.tender_number || ''}
                  error={Boolean(errors.tender_number)}
                  helperText={errors.tender_number}
                  onChange={(e) => {
                    setFormData({ ...formData, tender_number: e.target.value });
                    if (e.target.value.trim()) setErrors((prev) => ({ ...prev, tender_number: undefined }));
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth required error={Boolean(errors.portal)}>
                  <InputLabel>Portal</InputLabel>
                  <Select
                    label="Portal"
                    value={formData.portal || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, portal: e.target.value });
                      if (e.target.value) setErrors((prev) => ({ ...prev, portal: undefined }));
                    }}
                  >
                    {portals.map((p) => (
                      <MenuItem key={p.name} value={p.name}>
                        {p.source_name || p.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.portal && <FormHelperText>{errors.portal}</FormHelperText>}
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Department Name"
                  value={formData.department_name || ''}
                  error={Boolean(errors.department_name)}
                  helperText={errors.department_name}
                  onChange={(e) => {
                    setFormData({ ...formData, department_name: e.target.value });
                    if (e.target.value.trim()) setErrors((prev) => ({ ...prev, department_name: undefined }));
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Submitted Price"
                  value={formData.submitted_price ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      submitted_price: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Autocomplete
                  freeSolo
                  fullWidth
                  options={stateOptions}
                  value={formData.state || ''}
                  onChange={(_, newValue) =>
                    setFormData({ ...formData, state: newValue || '', city: '' })
                  }
                  onInputChange={(_, newInputValue, reason) => {
                    if (reason === 'input') {
                      setFormData({ ...formData, state: newInputValue });
                    }
                  }}
                  renderInput={(params) => (
                    <TextField {...params} label="State" InputLabelProps={{ shrink: true }} />
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Autocomplete
                  freeSolo
                  fullWidth
                  disabled={!formData.state}
                  options={cityOptions}
                  value={formData.city || ''}
                  onChange={(_, newValue) =>
                    setFormData({ ...formData, city: newValue || '' })
                  }
                  onInputChange={(_, newInputValue, reason) => {
                    if (reason === 'input') {
                      setFormData({ ...formData, city: newInputValue });
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="City"
                      placeholder={!formData.state ? 'Select State First' : ''}
                      InputLabelProps={{ shrink: true }}
                    />
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 12 }}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={formData.status || 'To submit'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Tender['status'] })}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <MenuItem key={opt} value={opt}>
                        {opt}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <DatePicker
                  label="Published Date"
                  format="DD-MM-YYYY"
                  value={formData.published_date ? dayjs(formData.published_date) : null}
                  onChange={(val) => setFormData({ ...formData, published_date: val ? val.format('YYYY-MM-DD') : '' })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <DatePicker
                  label="Due Date"
                  format="DD-MM-YYYY"
                  value={formData.due_date ? dayjs(formData.due_date) : null}
                  onChange={(val) => setFormData({ ...formData, due_date: val ? val.format('YYYY-MM-DD') : '' })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <DatePicker
                  label="Submitted Date"
                  format="DD-MM-YYYY"
                  value={formData.submitted_date ? dayjs(formData.submitted_date) : null}
                  onChange={(val) => setFormData({ ...formData, submitted_date: val ? val.format('YYYY-MM-DD') : '' })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <DatePicker
                  label="Result Date"
                  format="DD-MM-YYYY"
                  value={formData.result_date ? dayjs(formData.result_date) : null}
                  onChange={(val) => setFormData({ ...formData, result_date: val ? val.format('YYYY-MM-DD') : '' })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={
                    <Android12Switch
                      checked={formData.clarification_raised === 1}
                      onChange={(e) => setFormData({ ...formData, clarification_raised: e.target.checked ? 1 : 0 })}
                    />
                  }
                  label="Clarification Raised"
                />
              </Grid>

              {(formData.status === 'Disqualified' || formData.stage === 'Disqualified') && (
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    required
                    multiline
                    rows={2}
                    label="Disqualification Reason"
                    value={formData.disqualification_reason || ''}
                    error={Boolean(errors.disqualification_reason)}
                    helperText={errors.disqualification_reason}
                    onChange={(e) => {
                      setFormData({ ...formData, disqualification_reason: e.target.value });
                      if (e.target.value.trim()) setErrors((prev) => ({ ...prev, disqualification_reason: undefined }));
                    }}
                  />
                </Grid>
              )}

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Comments"
                  value={formData.comments || ''}
                  onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                />
              </Grid>
            </Grid>
          </LocalizationProvider>
        </form>
      </Card>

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
