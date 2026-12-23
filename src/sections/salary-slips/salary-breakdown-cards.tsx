import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Divider from '@mui/material/Divider';
import { alpha } from '@mui/material/styles';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { fNumber, fCurrency } from 'src/utils/format-number';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

function renderCurrency(amount: number) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end' }}>
      <Box component="span" sx={{ fontFamily: "Arial, 'sans-serif'", mr: 0.5, fontSize: '0.95em' }}>
        ₹
      </Box>
      {fNumber(amount || 0)}
    </Box>
  );
}

type ComponentRow = {
  component_name: string;
  amount: number;
};

type StandardRow = {
  component_name: string;
  standard_amount: number;
};

type SnapshotDay = {
  date: string;
  day?: string;
  classified_as?: string;
  status: string;
  hours?: number;
  pay_weight?: number;
};

type Props = {
  earnings: ComponentRow[];
  deductions: ComponentRow[];
  standardEarnings?: StandardRow[];
  standardDeductions?: StandardRow[];
  standardGrossPay?: number;
  earnedGrossPay: number;
  totalDeduction: number;
  lopAmount?: number;
  wfhDays?: number;
  wfhSalaryPercentage?: number;
  extraWorkDays?: number;
  extraWorkAmount?: number;
  sandwichLeaveDays?: number;
  calcSource?: string;
  daysBreakdown?: SnapshotDay[];
  showSnapshot?: boolean;
};

export function SalaryBreakdownCards({
  earnings = [],
  deductions = [],
  standardEarnings = [],
  standardDeductions = [],
  standardGrossPay,
  earnedGrossPay,
  totalDeduction,
  lopAmount = 0,
  wfhDays = 0,
  wfhSalaryPercentage = 60,
  extraWorkDays = 0,
  extraWorkAmount = 0,
  sandwichLeaveDays = 0,
  calcSource,
  daysBreakdown = [],
  showSnapshot = true,
}: Props) {
  const stdEarningMap = new Map(
    standardEarnings.map((item) => [item.component_name, Number(item.standard_amount || 0)])
  );
  const stdDeductionMap = new Map(
    standardDeductions.map((item) => [item.component_name, Number(item.standard_amount || 0)])
  );

  const computedStandardGross =
    typeof standardGrossPay === 'number' && standardGrossPay > 0
      ? standardGrossPay
      : standardEarnings.reduce((sum, item) => sum + Number(item.standard_amount || 0), 0);

  return (
    <Stack spacing={3}>
      <Grid container spacing={3}>
        {/* EARNINGS Card */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              p: 3,
              height: '100%',
              borderRadius: 2,
              bgcolor: alpha('#00A76F', 0.03),
              border: `1px solid ${alpha('#00A76F', 0.2)}`,
              boxShadow: 'none',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
              <Iconify icon="solar:wad-of-money-bold" width={20} sx={{ color: '#00A76F' }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, letterSpacing: 0.4 }}>
                EARNINGS
              </Typography>
            </Stack>

            <Grid container sx={{ pb: 1.25, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  COMPONENT
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  STANDARD
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  EARNED
                </Typography>
              </Grid>
            </Grid>

            <Stack spacing={1.5} sx={{ py: 2 }}>
              {earnings.map((row, idx) => {
                const stdAmt = stdEarningMap.get(row.component_name);
                return (
                  <Grid container key={`${row.component_name}-${idx}`} alignItems="center">
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="body2" sx={{ color: 'text.primary' }}>
                        {row.component_name}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {stdAmt && stdAmt > 0 ? renderCurrency(stdAmt) : '—'}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {renderCurrency(row.amount || 0)}
                      </Typography>
                    </Grid>
                  </Grid>
                );
              })}
            </Stack>

            <Divider sx={{ mb: 1.75 }} />

            <Grid container alignItems="center">
              <Grid size={{ xs: 6 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#00A76F' }}>
                  Gross Earnings
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  {computedStandardGross > 0 ? renderCurrency(computedStandardGross) : '—'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#00A76F' }}>
                  {renderCurrency(earnedGrossPay || 0)}
                </Typography>
              </Grid>
            </Grid>
          </Card>
        </Grid>

        {/* DEDUCTIONS Card */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              p: 3,
              height: '100%',
              borderRadius: 2,
              bgcolor: alpha('#FF5630', 0.03),
              border: `1px solid ${alpha('#FF5630', 0.2)}`,
              boxShadow: 'none',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
              <Iconify icon="solar:bill-list-bold" width={20} sx={{ color: '#FF5630' }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, letterSpacing: 0.4 }}>
                DEDUCTIONS
              </Typography>
            </Stack>

            <Grid container sx={{ pb: 1.25, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  COMPONENT
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  STANDARD
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  ACTUAL
                </Typography>
              </Grid>
            </Grid>

            <Stack spacing={1.5} sx={{ py: 2 }}>
              {deductions.length === 0 && !(lopAmount > 0) ? (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  No component deductions
                </Typography>
              ) : (
                <>
                  {deductions.map((row, idx) => {
                    const stdAmt = stdDeductionMap.get(row.component_name);
                    return (
                      <Grid container key={`${row.component_name}-${idx}`} alignItems="center">
                        <Grid size={{ xs: 6 }}>
                          <Typography variant="body2" sx={{ color: 'text.primary' }}>
                            {row.component_name}
                          </Typography>
                        </Grid>
                        <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            {stdAmt && stdAmt > 0 ? renderCurrency(stdAmt) : '—'}
                          </Typography>
                        </Grid>
                        <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                            {renderCurrency(row.amount || 0)}
                          </Typography>
                        </Grid>
                      </Grid>
                    );
                  })}
                  {lopAmount > 0 && (
                    <Grid container alignItems="center">
                      <Grid size={{ xs: 6 }}>
                        <Typography variant="body2" sx={{ color: 'text.primary' }}>
                          Loss of Pay (LOP)
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          —
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#FF5630' }}>
                          {renderCurrency(lopAmount)}
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </>
              )}
            </Stack>

            <Divider sx={{ mb: 1.75 }} />

            <Grid container alignItems="center">
              <Grid size={{ xs: 6 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#FF5630' }}>
                  Total Deductions
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  —
                </Typography>
              </Grid>
              <Grid size={{ xs: 3 }} sx={{ textAlign: 'right' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#FF5630' }}>
                  {renderCurrency(totalDeduction || 0)}
                </Typography>
              </Grid>
            </Grid>
          </Card>
        </Grid>
      </Grid>

      {/* Settings & Attendance Snapshot Summary */}
      {showSnapshot && (
        <Card variant="outlined" sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={1.5}
            sx={{ mb: daysBreakdown.length > 0 ? 2 : 0 }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Attendance & Settings Snapshot
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {calcSource && <Chip size="small" label={`Source: ${calcSource}`} variant="outlined" />}
              <Chip
                size="small"
                color="info"
                label={`WFH (${wfhSalaryPercentage}%): ${wfhDays}d`}
              />
              <Chip
                size="small"
                color="success"
                label={`Extra Work: ${extraWorkDays}d (${fCurrency(extraWorkAmount)})`}
              />
              <Chip
                size="small"
                color={sandwichLeaveDays > 0 ? 'error' : 'default'}
                label={`Sandwich LOP: ${sandwichLeaveDays}d`}
              />
            </Stack>
          </Stack>

          {daysBreakdown.length > 0 && (
            <TableContainer sx={{ maxHeight: 280 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Day</TableCell>
                    <TableCell>Classification</TableCell>
                    <TableCell>Hours</TableCell>
                    <TableCell align="right">Pay Weight</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {daysBreakdown.map((d) => (
                    <TableRow key={d.date} hover>
                      <TableCell>{d.date}</TableCell>
                      <TableCell>{d.day || '-'}</TableCell>
                      <TableCell>
                        <Label
                          variant="soft"
                          color={
                            d.classified_as?.includes('Extra Work') || d.classified_as === 'Present'
                              ? 'success'
                              : d.classified_as?.includes('WFH')
                                ? 'info'
                                : d.classified_as?.includes('Sandwich') || d.classified_as === 'Absent'
                                  ? 'error'
                                  : 'default'
                          }
                        >
                          {d.classified_as || d.status}
                        </Label>
                      </TableCell>
                      <TableCell>{d.hours ?? 0}h</TableCell>
                      <TableCell align="right">{d.pay_weight ?? '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      )}
    </Stack>
  );
}
