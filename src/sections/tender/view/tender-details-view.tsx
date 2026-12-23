import { useParams } from 'react-router-dom';
import { IoMdArrowBack } from 'react-icons/io';
import { useState, useEffect, useCallback } from 'react';
import {
  HiOutlineFlag,
  HiOutlineMapPin,
  HiOutlineGlobeAlt,
  HiOutlineCalendarDays,
  HiOutlineDocumentText,
  HiOutlineCurrencyRupee,
  HiOutlineBuildingOffice2,
  HiOutlineChatBubbleLeftRight,
} from 'react-icons/hi2';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import { alpha, useTheme } from '@mui/material/styles';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Tender, getTender, updateTender } from 'src/api/tender';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const TENDER_STAGES: Tender['stage'][] = [
  'Pre-bid meeting',
  'Clarification',
  'Reverse auction',
  'Won',
  'Lost',
  'Disqualified',
];

const STATUS_BADGE_COLORS: Record<string, { bg: string; color: string }> = {
  'To submit': { bg: '#FFAB00', color: '#FFFFFF' },
  Submitted: { bg: '#08a3cd', color: '#FFFFFF' },
  Won: { bg: '#22C55E', color: '#FFFFFF' },
  Lost: { bg: '#637381', color: '#FFFFFF' },
  Disqualified: { bg: '#FF5630', color: '#FFFFFF' },
};

const getClipPath = (index: number, total: number) => {
  if (index === 0) {
    return 'polygon(0% 0%, calc(100% - 14px) 0%, 100% 50%, calc(100% - 14px) 100%, 0% 100%)';
  }
  if (index === total - 1) {
    return 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 14px 50%)';
  }
  return 'polygon(0% 0%, calc(100% - 14px) 0%, 100% 50%, calc(100% - 14px) 100%, 0% 100%, 14px 50%)';
};

function DetailItem({
  label,
  value,
  icon,
}: {
  label: string;
  value?: string | number | null;
  icon?: React.ReactNode;
}) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          display: 'block',
          mb: 0.5,
        }}
      >
        {label}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.75}>
        {icon && (
          <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary', flexShrink: 0 }}>
            {icon}
          </Box>
        )}
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {value !== undefined && value !== null && value !== '' ? value : '-'}
        </Typography>
      </Stack>
    </Box>
  );
}

export function TenderDetailsView() {
  const { id } = useParams();
  const theme = useTheme();
  const router = useRouter();
  const decodedId = id ? decodeURIComponent(id) : '';

  const [tender, setTender] = useState<Tender | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<Tender['stage']>('Pre-bid meeting');
  const [disqualifyDialogOpen, setDisqualifyDialogOpen] = useState(false);
  const [disqualifyReason, setDisqualifyReason] = useState('');
  const [updatingStage, setUpdatingStage] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const loadTender = useCallback(async () => {
    if (!decodedId) return;
    try {
      setLoading(true);
      const doc = await getTender(decodedId);
      setTender(doc);
      setSelectedStage(doc.stage || 'Pre-bid meeting');
      setDisqualifyReason(doc.disqualification_reason || '');
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to load tender', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [decodedId]);

  useEffect(() => {
    loadTender();
  }, [loadTender]);

  const applyStageUpdate = async (targetStage: Tender['stage'], reason?: string) => {
    if (!tender) return;
    try {
      setUpdatingStage(true);
      const payload: Partial<Tender> = { stage: targetStage };
      if (targetStage === 'Won' || targetStage === 'Lost' || targetStage === 'Disqualified') {
        payload.status = targetStage;
      }
      if (targetStage === 'Disqualified') {
        payload.disqualification_reason = (reason || '').trim();
      }
      await updateTender(tender.name, payload);
      setDisqualifyDialogOpen(false);
      setSnackbar({ open: true, message: `Stage updated to ${targetStage}`, severity: 'success' });
      await loadTender();
    } catch (error: any) {
      setSnackbar({ open: true, message: error.message || 'Failed to update stage', severity: 'error' });
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleStageUpdateClick = () => {
    if (!tender || !selectedStage || selectedStage === tender.stage) return;
    if (selectedStage === 'Disqualified') {
      setDisqualifyDialogOpen(true);
      return;
    }
    applyStageUpdate(selectedStage);
  };

  if (loading) {
    return (
      <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
          <CircularProgress sx={{ color: '#08a3cd' }} />
        </Box>
      </DashboardContent>
    );
  }

  if (!tender) {
    return (
      <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
        <Typography variant="h6">Tender not found</Typography>
      </DashboardContent>
    );
  }

  const currentStage = tender.stage || 'Pre-bid meeting';
  const currentIndex = TENDER_STAGES.indexOf(currentStage);
  const badgeStyle = STATUS_BADGE_COLORS[tender.status] || { bg: '#637381', color: '#FFFFFF' };
  const locationText = [tender.city, tender.state].filter(Boolean).join(', ');

  return (
    <DashboardContent maxWidth={false} sx={{ mt: 2 }}>
      {/* Top Bar */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Tender Profile</Typography>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<IoMdArrowBack size={20} />}
            onClick={() => router.push('/tenders')}
            sx={{ borderRadius: 1.5, fontWeight: 600, textTransform: 'none', px: 2.5 }}
          >
            Go Back
          </Button>
          <Button
            variant="contained"
            startIcon={<Iconify icon="solar:pen-bold" />}
            onClick={() => router.push(`/tenders/${encodeURIComponent(tender.name)}/edit`)}
            sx={{
              borderRadius: 1.5,
              bgcolor: '#08a3cd',
              color: 'common.white',
              '&:hover': { bgcolor: '#068fb3' },
            }}
          >
            Edit
          </Button>
        </Stack>
      </Box>

      {/* Chevron Stage Tracker Bar */}
      <Card
        sx={{
          mb: 3,
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: { xs: 'wrap', md: 'nowrap' },
          gap: 2,
          borderRadius: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            overflowX: 'auto',
            flexGrow: 1,
            py: 0.5,
            px: 0.5,
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {TENDER_STAGES.map((stage, index) => {
            const isCurrent = stage === currentStage;
            const isPendingSelection = selectedStage === stage && !isCurrent;
            const isVisited = currentIndex > index && !['Won', 'Lost', 'Disqualified'].includes(stage);

            let bgcolor = '#F4F6F8';
            let textColor = '#454F5B';

            if (isCurrent) {
              bgcolor =
                stage === 'Disqualified' || stage === 'Lost'
                  ? '#FF5630'
                  : stage === 'Won'
                    ? '#22C55E'
                    : '#2081C3';
              textColor = '#FFFFFF';
            } else if (isPendingSelection) {
              bgcolor = '#82C3EC';
              textColor = '#0E4870';
            } else if (isVisited) {
              bgcolor = '#B8F0CE';
              textColor = '#116B3A';
            }

            return (
              <Tooltip
                key={stage}
                title={
                  isCurrent
                    ? 'Current Stage'
                    : isPendingSelection
                      ? 'Selected (Click Update Stage to save)'
                      : isVisited
                        ? 'Completed Stage'
                        : 'Click to select stage'
                }
              >
                <Box
                  onClick={() => setSelectedStage(stage)}
                  sx={{
                    height: isCurrent ? 52 : 44,
                    display: 'flex',
                    flex: isCurrent ? '1.2 1 0' : '1 1 0',
                    minWidth: isCurrent ? 120 : 108,
                    alignItems: 'center',
                    justifyContent: 'center',
                    px: isCurrent ? 1.5 : 1,
                    ml: index === 0 ? 0 : '-10px',
                    cursor: 'pointer',
                    userSelect: 'none',
                    clipPath: getClipPath(index, TENDER_STAGES.length),
                    borderRadius:
                      index === 0
                        ? '8px 0 0 8px'
                        : index === TENDER_STAGES.length - 1
                          ? '0 8px 8px 0'
                          : 0,
                    bgcolor,
                    color: textColor,
                    fontWeight: isCurrent || isPendingSelection ? 800 : 600,
                    fontSize: isCurrent ? 12.5 : 11.5,
                    lineHeight: 1.15,
                    textAlign: 'center',
                    transition: 'all 0.2s',
                    position: 'relative',
                    zIndex: isCurrent ? TENDER_STAGES.length + 2 : TENDER_STAGES.length - index,
                    '&:hover': { opacity: 0.88 },
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 'inherit',
                      fontSize: 'inherit',
                      lineHeight: 'inherit',
                      zIndex: 1,
                      pl: index === 0 ? 0 : 1,
                      pr: index === TENDER_STAGES.length - 1 ? 0 : 1,
                    }}
                  >
                    {stage}
                  </Typography>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        <Button
          variant="contained"
          disabled={!selectedStage || selectedStage === currentStage || updatingStage}
          onClick={handleStageUpdateClick}
          sx={{
            height: 36,
            borderRadius: 1.5,
            fontWeight: 700,
            textTransform: 'none',
            bgcolor: '#2081C3',
            color: 'common.white',
            minWidth: 130,
            '&:hover': { bgcolor: '#1a699f' },
            '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
          }}
        >
          {updatingStage ? <CircularProgress size={20} color="inherit" /> : 'Update Stage'}
        </Button>
      </Card>

      {/* Premium Header Banner (exact match to Lead Profile) */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          gap: 2.5,
          px: 3,
          py: 3.5,
          borderRadius: 2.5,
          mb: 3,
          background:
            theme.palette.mode === 'light'
              ? 'linear-gradient(135deg, #F6FAFE 0%, #EDF4FB 100%)'
              : alpha(theme.palette.primary.main, 0.08),
          border: `1px solid ${theme.palette.mode === 'light' ? '#E2EAF5' : alpha(theme.palette.primary.main, 0.16)}`,
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            right: -250,
            bottom: -250,
            width: 600,
            height: 600,
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.65)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            right: -180,
            bottom: -180,
            width: 460,
            height: 460,
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.45)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            right: -110,
            bottom: -110,
            width: 320,
            height: 320,
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        <Box sx={{ flexGrow: 1, minWidth: 0, position: 'relative', zIndex: 1, ml: 1 }}>
          <Typography
            variant="h5"
            sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: -0.4, lineHeight: 1.2, mb: 1.5, ml: 1 }}
            noWrap
          >
            {tender.tender_number}
          </Typography>

          <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75, ml: 1 }}>
            <HiOutlineBuildingOffice2 size={20} style={{ color: '#637381', flexShrink: 0 }} />
            <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600, fontSize: 13 }} noWrap>
              {tender.department_name} • {tender.portal}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ pt: 0.5 }}>
            {locationText && (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  px: 2,
                  py: 0.75,
                  borderRadius: 50,
                  bgcolor: '#ffffff',
                  boxShadow: (themeVar) => `0 2px 8px ${alpha(themeVar.palette.grey[500], 0.08)}`,
                  border: (themeVar) => `1px solid ${alpha(themeVar.palette.grey[500], 0.06)}`,
                }}
              >
                <HiOutlineMapPin size={15} style={{ color: '#1B3D74' }} />
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color: '#2E3A59',
                    fontSize: '12px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {locationText}
                </Typography>
              </Stack>
            )}
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              sx={{
                px: 2,
                py: 0.75,
                borderRadius: 50,
                bgcolor: '#ffffff',
                boxShadow: (themeVar) => `0 2px 8px ${alpha(themeVar.palette.grey[500], 0.08)}`,
                border: (themeVar) => `1px solid ${alpha(themeVar.palette.grey[500], 0.06)}`,
              }}
            >
              <HiOutlineFlag size={14} style={{ color: '#2081C3' }} />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: '#2E3A59',
                  fontSize: '12px',
                  whiteSpace: 'nowrap',
                }}
              >
                Stage: {currentStage}
              </Typography>
            </Stack>
          </Stack>
        </Box>

        <Box sx={{ textAlign: 'right', flexShrink: 0, position: 'relative', zIndex: 1 }}>
          <Box
            sx={{
              display: 'inline-flex',
              px: 2,
              py: 0.6,
              borderRadius: '999px',
              bgcolor: badgeStyle.bg,
              color: badgeStyle.color,
              fontWeight: 800,
              fontSize: '0.75rem',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}
          >
            {tender.status}
          </Box>
          <Stack direction="row" alignItems="center" justifyContent="flex-end" sx={{ mt: 1.5 }}>
            <Typography variant="caption" sx={{ color: '#334155', fontWeight: 700, fontSize: '12px' }}>
              ID: {tender.name}
            </Typography>
          </Stack>
          {(tender.published_date || tender.creation) && (
            <Stack direction="row" alignItems="center" spacing={0.75} justifyContent="flex-end" sx={{ mt: 0.75 }}>
              <HiOutlineCalendarDays size={15} style={{ color: '#64748B' }} />
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, fontSize: '12px' }}>
                {fDate(tender.published_date || tender.creation)}
              </Typography>
            </Stack>
          )}
        </Box>
      </Box>

      {/* Details Card (exact match to Lead Profile) */}
      <Card
        sx={{
          borderRadius: 2.5,
          border: `1px solid ${theme.palette.mode === 'light' ? '#E2EAF5' : alpha(theme.palette.primary.main, 0.16)}`,
          bgcolor: 'background.paper',
          boxShadow: 'none',
        }}
      >
        <Box sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <Box sx={{ margin: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
                <HiOutlineDocumentText size={18} style={{ color: '#2081C3' }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                  Tender & Portal Details
                </Typography>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gap: 3,
                  gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                }}
              >
                <DetailItem label="Portal" value={tender.portal} icon={<HiOutlineGlobeAlt size={16} />} />
                <DetailItem label="Department Name" value={tender.department_name} icon={<HiOutlineBuildingOffice2 size={16} />} />
                <DetailItem
                  label="Submitted Price"
                  value={tender.submitted_price ? `₹${Number(tender.submitted_price).toLocaleString()}` : '-'}
                  icon={<HiOutlineCurrencyRupee size={16} />}
                />
                <DetailItem
                  label="Clarification Raised"
                  value={tender.clarification_raised ? 'Yes' : 'No'}
                  icon={<HiOutlineChatBubbleLeftRight size={16} />}
                />
                <DetailItem
                  label="Published Date"
                  value={tender.published_date ? fDate(tender.published_date) : '-'}
                  icon={<HiOutlineCalendarDays size={16} />}
                />
                <DetailItem
                  label="Due Date"
                  value={tender.due_date ? fDate(tender.due_date) : '-'}
                  icon={<HiOutlineCalendarDays size={16} />}
                />
                <DetailItem
                  label="Submitted Date"
                  value={tender.submitted_date ? fDate(tender.submitted_date) : '-'}
                  icon={<HiOutlineCalendarDays size={16} />}
                />
                <DetailItem
                  label="Result Date"
                  value={tender.result_date ? fDate(tender.result_date) : '-'}
                  icon={<HiOutlineCalendarDays size={16} />}
                />
                <DetailItem
                  label="Location"
                  value={locationText || '-'}
                  icon={<HiOutlineMapPin size={16} />}
                />
              </Box>
            </Box>

            <Divider />

            <Box sx={{ margin: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
                <HiOutlineDocumentText size={18} style={{ color: '#2081C3' }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                  Description & Remarks
                </Typography>
              </Stack>

              <Stack spacing={2.5}>
                {tender.disqualification_reason && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1.5,
                      bgcolor: alpha('#FF5630', 0.08),
                      border: `1px solid ${alpha('#FF5630', 0.24)}`,
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="error.main"
                      sx={{ fontWeight: 800, textTransform: 'uppercase', display: 'block', mb: 0.5 }}
                    >
                      Disqualification Reason
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.primary', whiteSpace: 'pre-line', fontWeight: 500 }}>
                      {tender.disqualification_reason}
                    </Typography>
                  </Box>
                )}

                <Box>
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}
                  >
                    Description
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                    {tender.description || '-'}
                  </Typography>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}
                  >
                    Comments
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                    {tender.comments || '-'}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Box>
        </Box>
      </Card>

      <Dialog open={disqualifyDialogOpen} onClose={() => setDisqualifyDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Disqualification Reason</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            required
            multiline
            rows={3}
            label="Disqualification Reason"
            value={disqualifyReason}
            onChange={(e) => setDisqualifyReason(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDisqualifyDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            disabled={updatingStage}
            onClick={() => {
              if (!disqualifyReason.trim()) {
                setSnackbar({ open: true, message: 'Disqualification Reason is required', severity: 'error' });
                return;
              }
              applyStageUpdate('Disqualified', disqualifyReason);
            }}
          >
            {updatingStage ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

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
