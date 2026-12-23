import type { Call } from 'src/api/dashboard';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';
import { alpha, useTheme } from '@mui/material/styles';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

type Props = {
    calls: Call[];
};

export function ProposalFollowupsWidget({ calls }: Props) {
    const theme = useTheme();
    const navigate = useNavigate();
    const [statusFilter, setStatusFilter] = useState<'Scheduled' | 'Completed'>('Scheduled');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(5);

    const filteredCalls = calls.filter(
        (c) => (c.outgoing_call_status || 'Scheduled') === statusFilter
    );

    const formatTime = (dateStr?: string) => {
        if (!dateStr) return '-';
        try {
            return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch {
            return dateStr;
        }
    };

    return (
        <Card>
            <CardHeader
                title="Today's Proposal Followups"
                action={
                    <Box
                        sx={{
                            display: 'inline-flex',
                            p: 0.4,
                            borderRadius: '30px',
                            bgcolor: alpha(theme.palette.grey[500], 0.08),
                            border: `1px solid ${alpha(theme.palette.grey[500], 0.12)}`,
                        }}
                    >
                        {(['Scheduled', 'Completed'] as const).map((option) => {
                            const isActive = statusFilter === option;
                            return (
                                <ButtonBase
                                    key={option}
                                    disableRipple
                                    onClick={() => {
                                        setStatusFilter(option);
                                        setPage(0);
                                    }}
                                    sx={{
                                        px: 1.75,
                                        py: 0.5,
                                        borderRadius: '30px',
                                        bgcolor: isActive
                                            ? option === 'Scheduled'
                                                ? theme.palette.warning.main
                                                : theme.palette.success.main
                                            : 'transparent',
                                        color: isActive ? 'common.white' : 'text.secondary',
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: isActive ? 700 : 600 }}>
                                        {option}
                                    </Typography>
                                </ButtonBase>
                            );
                        })}
                    </Box>
                }
                sx={{ pb: 2 }}
            />

            <Scrollbar>
                <TableContainer sx={{ minWidth: 500 }}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: 'background.neutral' }}>
                                <TableCell sx={{ fontWeight: 700 }}>Title</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Lead</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Time</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Assigned To</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredCalls.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                        <Stack alignItems="center" spacing={1}>
                                            <Iconify
                                                icon={'solar:phone-calling-rounded-bold-duotone' as any}
                                                width={40}
                                                sx={{ color: 'text.disabled', opacity: 0.35 }}
                                            />
                                            <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                                                No {statusFilter.toLowerCase()} proposal followups today
                                            </Typography>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredCalls
                                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                                    .map((call) => (
                                        <TableRow
                                            key={call.name}
                                            hover
                                            onClick={() => {
                                                if (call.lead_name) {
                                                    navigate(`/leads/${encodeURIComponent(call.lead_name)}/view`);
                                                }
                                            }}
                                            sx={{ cursor: call.lead_name ? 'pointer' : 'default' }}
                                        >
                                            <TableCell>
                                                <Typography variant="subtitle2">{call.title || call.name}</Typography>
                                            </TableCell>
                                            <TableCell>{call.lead_name || '-'}</TableCell>
                                            <TableCell>{formatTime(call.call_start_time)}</TableCell>
                                            <TableCell>{call.call_owner || '-'}</TableCell>
                                            <TableCell>
                                                <Label
                                                    color={call.outgoing_call_status === 'Completed' ? 'success' : 'warning'}
                                                >
                                                    {call.outgoing_call_status || 'Scheduled'}
                                                </Label>
                                            </TableCell>
                                        </TableRow>
                                    ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Scrollbar>

            <TablePagination
                component="div"
                count={filteredCalls.length}
                page={page}
                rowsPerPage={rowsPerPage}
                onPageChange={(_, newPage) => setPage(newPage)}
                onRowsPerPageChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(0);
                }}
                rowsPerPageOptions={[5, 10, 25]}
            />
        </Card>
    );
}
