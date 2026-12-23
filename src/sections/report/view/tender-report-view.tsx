import jsPDF from 'jspdf';
import dayjs from 'dayjs';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import autoTable from 'jspdf-autotable';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Autocomplete from '@mui/material/Autocomplete';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { runReport } from 'src/api/reports';
import { fetchTenderSources } from 'src/api/tender';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const STATUS_OPTIONS = ['To submit', 'Submitted', 'Won', 'Lost', 'Disqualified'];
const STAGE_OPTIONS = ['Pre-bid meeting', 'Clarification', 'Reverse auction', 'Won', 'Lost', 'Disqualified'];
const SORT_OPTIONS = [
  { value: 'modified_desc', label: 'Modified ↓ (Latest)' },
  { value: 'modified_asc', label: 'Modified ↑ (Oldest)' },
  { value: 'due_date_asc', label: 'Due Date ↑ (Earliest)' },
  { value: 'due_date_desc', label: 'Due Date ↓ (Latest)' },
  { value: 'price_desc', label: 'Price ↓ (High to Low)' },
];

const getStatusColor = (status: string): 'default' | 'info' | 'warning' | 'success' | 'error' => {
  switch (status) {
    case 'Won':
      return 'success';
    case 'Submitted':
      return 'info';
    case 'To submit':
      return 'warning';
    case 'Lost':
    case 'Disqualified':
      return 'error';
    default:
      return 'default';
  }
};

export function TenderReportView() {
  const router = useRouter();
  const [reportData, setReportData] = useState<any[]>([]);
  const [summary, setSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [fromDate, setFromDate] = useState<dayjs.Dayjs | null>(null);
  const [toDate, setToDate] = useState<dayjs.Dayjs | null>(null);
  const [portal, setPortal] = useState('all');
  const [status, setStatus] = useState('all');
  const [stage, setStage] = useState('all');
  const [sortBy, setSortBy] = useState('modified_desc');

  const [portalOptions, setPortalOptions] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    fetchTenderSources()
      .then((res) => setPortalOptions(res.map((p) => p.name).filter(Boolean)))
      .catch(console.error);
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Record<string, any> = { sort_by: sortBy };
      if (fromDate) filters.from_date = fromDate.format('YYYY-MM-DD');
      if (toDate) filters.to_date = toDate.format('YYYY-MM-DD');
      if (portal !== 'all') filters.portal = portal;
      if (status !== 'all') filters.status = status;
      if (stage !== 'all') filters.stage = stage;

      const res = await runReport('Tender', filters);
      setReportData(res.result || []);
      setSummary(res.report_summary || []);
      setPage(0);
    } catch (error) {
      console.error('Failed to fetch tender report:', error);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, portal, status, stage, sortBy]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleReset = () => {
    setFromDate(null);
    setToDate(null);
    setPortal('all');
    setStatus('all');
    setStage('all');
    setSortBy('modified_desc');
    setSelected([]);
  };

  const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setSelected(reportData.map((n) => n.name));
      return;
    }
    setSelected([]);
  };

  const handleSelectRow = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleExportExcel = async () => {
    const rowsToExport =
      selected.length > 0 ? reportData.filter((r) => selected.includes(r.name)) : reportData;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Tender Report');

    worksheet.columns = [
      { header: 'Tender Number', key: 'tender_number', width: 22 },
      { header: 'Portal', key: 'portal', width: 20 },
      { header: 'Department', key: 'department_name', width: 24 },
      { header: 'Stage', key: 'stage', width: 18 },
      { header: 'Status', key: 'status', width: 16 },
      { header: 'Due Date', key: 'due_date', width: 15 },
      { header: 'Submitted Price', key: 'submitted_price', width: 18 },
      { header: 'City', key: 'city', width: 16 },
      { header: 'State', key: 'state', width: 16 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };

    rowsToExport.forEach((row) => {
      worksheet.addRow({
        tender_number: row.tender_number || row.name,
        portal: row.portal || '',
        department_name: row.department_name || '',
        stage: row.stage || '',
        status: row.status || '',
        due_date: row.due_date ? fDate(row.due_date) : '',
        submitted_price: row.submitted_price || 0,
        city: row.city || '',
        state: row.state || '',
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, `Tender_Report_${dayjs().format('YYYY-MM-DD')}.xlsx`);
  };

  const handleExportPdf = () => {
    const rowsToExport =
      selected.length > 0 ? reportData.filter((r) => selected.includes(r.name)) : reportData;

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(16);
    doc.text('Tender Report', 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${dayjs().format('DD-MM-YYYY')}`, 14, 22);

    autoTable(doc, {
      startY: 28,
      head: [['Tender Number', 'Portal', 'Department', 'Stage', 'Status', 'Due Date', 'Submitted Price']],
      body: rowsToExport.map((row) => [
        row.tender_number || row.name || '-',
        row.portal || '-',
        row.department_name || '-',
        row.stage || '-',
        row.status || '-',
        row.due_date ? fDate(row.due_date) : '-',
        row.submitted_price ? String(row.submitted_price) : '-',
      ]),
      headStyles: { fillColor: [24, 119, 242] },
    });

    doc.save(`Tender_Report_${dayjs().format('YYYY-MM-DD')}.pdf`);
  };

  const summaryItems =
    summary.length > 0
      ? summary
      : [
          { label: 'Total Tenders', value: reportData.length, indicator: 'blue' },
          {
            label: 'Submitted',
            value: reportData.filter((r) => r.status === 'Submitted').length,
            indicator: 'orange',
          },
          {
            label: 'Won',
            value: reportData.filter((r) => r.status === 'Won').length,
            indicator: 'green',
          },
        ];

  return (
    <DashboardContent maxWidth={false}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={4}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Tender Report
        </Typography>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<Iconify icon={'eva:refresh-fill' as any} />}
            onClick={fetchReport}
          >
            Refresh
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon={'solar:restart-bold' as any} />}
            onClick={handleReset}
          >
            Reset
          </Button>
        </Stack>
      </Stack>

      <Stack spacing={3}>
        {/* Filter Card */}
        <Card
          sx={{
            py: 2.5,
            px: 2,
            display: 'flex',
            columnGap: 2,
            rowGap: 1.5,
            flexWrap: 'wrap',
            alignItems: 'center',
            bgcolor: 'background.neutral',
            border: (t) => `1px solid ${t.palette.divider}`,
          }}
        >
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="From Date"
              value={fromDate}
              onChange={setFromDate}
              format="DD-MM-YYYY"
              slotProps={{
                textField: {
                  size: 'small',
                  sx: { width: 160, '& .MuiInputBase-root': { height: 48, alignItems: 'center' } },
                },
              }}
            />
            <DatePicker
              label="To Date"
              value={toDate}
              onChange={setToDate}
              format="DD-MM-YYYY"
              slotProps={{
                textField: {
                  size: 'small',
                  sx: { width: 160, '& .MuiInputBase-root': { height: 48, alignItems: 'center' } },
                },
              }}
            />
          </LocalizationProvider>

          <Autocomplete
            size="small"
            sx={{ minWidth: 200 }}
            options={['All Portals', ...portalOptions]}
            getOptionLabel={(option) => option || 'All Portals'}
            value={portal === 'all' || !portal ? 'All Portals' : portal}
            onChange={(_, newValue) => setPortal(!newValue || newValue === 'All Portals' ? 'all' : newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Portals"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                    '&:hover': { bgcolor: 'action.hover' },
                  },
                }}
              />
            )}
          />

          <Autocomplete
            size="small"
            sx={{ minWidth: 180 }}
            options={['All Statuses', ...STATUS_OPTIONS]}
            getOptionLabel={(option) => option || 'All Statuses'}
            value={status === 'all' || !status ? 'All Statuses' : status}
            onChange={(_, newValue) => setStatus(!newValue || newValue === 'All Statuses' ? 'all' : newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Statuses"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                    '&:hover': { bgcolor: 'action.hover' },
                  },
                }}
              />
            )}
          />

          <Autocomplete
            size="small"
            sx={{ minWidth: 190 }}
            options={['All Stages', ...STAGE_OPTIONS]}
            getOptionLabel={(option) => option || 'All Stages'}
            value={stage === 'all' || !stage ? 'All Stages' : stage}
            onChange={(_, newValue) => setStage(!newValue || newValue === 'All Stages' ? 'all' : newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Stages"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                    '&:hover': { bgcolor: 'action.hover' },
                  },
                }}
              />
            )}
          />

          <Autocomplete
            size="small"
            disableClearable
            sx={{ minWidth: 200 }}
            options={SORT_OPTIONS}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.value === value.value}
            value={SORT_OPTIONS.find((opt) => opt.value === sortBy) || SORT_OPTIONS[0]}
            onChange={(_, newValue) => setSortBy(newValue.value)}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Sort By"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    bgcolor: 'background.neutral',
                    '&:hover': { bgcolor: 'action.hover' },
                  },
                }}
              />
            )}
          />

          <Box sx={{ flexGrow: 1 }} />

          <Stack direction="row" spacing={1} sx={{ ml: { md: 'auto' } }}>
            <Button
              variant="contained"
              startIcon={<Iconify icon={'solar:export-bold' as any} />}
              onClick={handleExportExcel}
              disabled={reportData.length === 0}
              sx={{
                bgcolor: '#0ea5e9',
                color: 'common.white',
                '&:hover': { bgcolor: '#0284c7' },
                height: 40,
                px: 3,
              }}
            >
              Export Excel
            </Button>
            <Button
              variant="contained"
              startIcon={<Iconify icon={'solar:file-download-bold' as any} />}
              onClick={handleExportPdf}
              disabled={reportData.length === 0}
              sx={{
                bgcolor: '#f43f5e',
                color: 'common.white',
                '&:hover': { bgcolor: '#e11d48' },
                height: 40,
                px: 3,
              }}
            >
              Export PDF
            </Button>
          </Stack>
        </Card>

        {/* Summary KPIs */}
        <Box
          sx={{
            display: 'grid',
            gap: 3,
            gridTemplateColumns: {
              xs: 'repeat(1, 1fr)',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
            },
          }}
        >
          {summaryItems.map((item, idx) => (
            <SummaryCard key={idx} item={item} />
          ))}
        </Box>

        {/* Table Card */}
        <Card>
          <TableContainer sx={{ position: 'relative', overflow: 'unset' }}>
            <Scrollbar>
              <Table size="medium" stickyHeader sx={{ borderCollapse: 'collapse' }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f4f6f8' }}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        indeterminate={selected.length > 0 && selected.length < reportData.length}
                        checked={reportData.length > 0 && selected.length === reportData.length}
                        onChange={handleSelectAllClick}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Tender Number</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Portal</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Department</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Stage</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Due Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Submitted Price</TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        position: 'sticky',
                        right: 0,
                        bgcolor: '#f4f6f8',
                        zIndex: 11,
                      }}
                    >
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 10 }}>
                        <CircularProgress sx={{ color: '#08a3cd' }} />
                      </TableCell>
                    </TableRow>
                  ) : reportData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 10 }}>
                        <Stack spacing={1} alignItems="center">
                          <Iconify icon={'eva:slash-outline' as any} width={48} sx={{ color: 'text.disabled' }} />
                          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                            No data found
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ) : (
                    reportData
                      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                      .map((row) => (
                        <TableRow
                          key={row.name}
                          hover
                          selected={selected.includes(row.name)}
                          sx={{
                            '& td, & th': { borderBottom: (t) => `1px solid ${t.palette.divider}` },
                            '&:last-child td, &:last-child th': { borderBottom: 0 },
                          }}
                        >
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={selected.includes(row.name)}
                              onChange={() => handleSelectRow(row.name)}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{row.tender_number || row.name}</TableCell>
                          <TableCell>{row.portal || '-'}</TableCell>
                          <TableCell>{row.department_name || '-'}</TableCell>
                          <TableCell>{row.stage ? <Label color="info">{row.stage}</Label> : '-'}</TableCell>
                          <TableCell>
                            {row.status ? <Label color={getStatusColor(row.status)}>{row.status}</Label> : '-'}
                          </TableCell>
                          <TableCell>{row.due_date ? fDate(row.due_date) : '-'}</TableCell>
                          <TableCell>{row.submitted_price ? fCurrency(row.submitted_price) : '-'}</TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              position: 'sticky',
                              right: 0,
                              bgcolor: 'background.paper',
                              boxShadow: '-2px 0 4px rgba(145, 158, 171, 0.08)',
                            }}
                          >
                            <IconButton
                              color="info"
                              onClick={() => router.push(`/tenders/${encodeURIComponent(row.name)}/view`)}
                            >
                              <Iconify icon="solar:eye-bold" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </Scrollbar>
          </TableContainer>

          <TablePagination
            component="div"
            count={reportData.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50]}
          />
        </Card>
      </Stack>
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function SummaryCard({ item }: { item: any }) {
  const theme = useTheme();

  const getIndicatorColor = (indicator?: string) => {
    switch (indicator?.toLowerCase()) {
      case 'green':
        return theme.palette.success.main;
      case 'orange':
        return theme.palette.warning.main;
      case 'blue':
        return theme.palette.info.main;
      case 'red':
        return theme.palette.error.main;
      default:
        return theme.palette.primary.main;
    }
  };

  const getIcon = (label: string) => {
    const t = label.toLowerCase();
    if (t.includes('total')) return 'solar:target-bold-duotone';
    if (t.includes('won')) return 'solar:cup-star-bold-duotone';
    return 'solar:document-text-bold-duotone';
  };

  const color = getIndicatorColor(item.indicator);

  return (
    <Card
      sx={{
        p: 3,
        boxShadow: 'none',
        position: 'relative',
        overflow: 'hidden',
        bgcolor: alpha(color, 0.04),
        border: `1px solid ${alpha(color, 0.1)}`,
        transition: theme.transitions.create(['transform', 'box-shadow']),
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: `0 12px 24px -4px ${alpha(color, 0.12)}`,
        },
      }}
    >
      <Stack direction="row" alignItems="center" spacing={2.5}>
        <Box
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            display: 'flex',
            borderRadius: 1.5,
            alignItems: 'center',
            justifyContent: 'center',
            color,
            bgcolor: alpha(color, 0.1),
          }}
        >
          <Iconify icon={getIcon(item.label) as any} width={28} />
        </Box>

        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 700, mb: 0.5 }}>
            {item.label}
          </Typography>
          <Typography variant="h4" sx={{ color: 'text.primary', fontWeight: 800 }}>
            {item.value?.toLocaleString()}
          </Typography>
        </Box>
      </Stack>

      <Box
        sx={{
          top: -16,
          right: -16,
          width: 80,
          height: 80,
          opacity: 0.08,
          position: 'absolute',
          borderRadius: '50%',
          bgcolor: color,
        }}
      />
    </Card>
  );
}
