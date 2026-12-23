import type { Tender } from 'src/api/tender';

import { useRef, useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Menu from '@mui/material/Menu';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';
import { stringToColor, stringToDarkColor } from 'src/utils/color-utils';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Props = {
  tenders: Tender[];
  statuses: { value: Tender['status']; label: string }[];
  onOpenTender: (tenderId: string) => void;
  onEditTender: (tenderId: string) => void;
  onDeleteTender: (tenderId: string) => void;
  onStatusChange: (tender: Tender, newStatus: Tender['status']) => void;
};

const COLUMN_COLORS: Record<string, string> = {
  'To submit': '#F59E0B',
  Submitted: '#3B82F6',
  Won: '#10B981',
  Lost: '#6366F1',
  Disqualified: '#EF4444',
};

function TenderKanbanCard({
  tender,
  onOpen,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
}: {
  tender: Tender;
  onOpen: VoidFunction;
  onEdit: VoidFunction;
  onDelete: VoidFunction;
  onDragStart: VoidFunction;
  onDragEnd: VoidFunction;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const deptName = tender.department_name || tender.tender_number || 'T';

  return (
    <Card
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      sx={{
        minHeight: 190,
        p: 2,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: (theme) => `0px 4px 12px ${alpha(theme.palette.grey[500], 0.12)}`,
        transition: 'all .25s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: (theme) => theme.customShadows.z20,
        },
      }}
    >
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }} noWrap>
            {tender.tender_number}
          </Typography>

          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setAnchorEl(e.currentTarget);
            }}
            sx={{ color: 'text.disabled', p: 0.5, mt: -0.5, mr: -0.5 }}
          >
            <Iconify icon="eva:more-vertical-fill" width={18} />
          </IconButton>
        </Box>

        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.75 }} noWrap>
          {tender.department_name || '-'}
        </Typography>

        <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, mb: 1.5 }} noWrap>
          Portal : {tender.portal || '-'}
        </Typography>
      </Box>

      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
          <Avatar
            sx={{
              width: 24,
              height: 24,
              fontSize: 12,
              fontWeight: 700,
              bgcolor: stringToColor(deptName),
              color: stringToDarkColor(deptName),
            }}
          >
            {deptName.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }} noWrap>
            {tender.stage}
          </Typography>
        </Stack>
        <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
          {tender.due_date ? fDate(tender.due_date) : ''}
        </Typography>
      </Stack>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            onEdit();
          }}
        >
          <Iconify icon="solar:pen-bold" width={16} sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem
          sx={{ color: 'error.main' }}
          onClick={() => {
            setAnchorEl(null);
            onDelete();
          }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" width={16} sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </Card>
  );
}

export default function TenderKanbanBoard({
  tenders,
  statuses,
  onOpenTender,
  onEditTender,
  onDeleteTender,
  onStatusChange,
}: Props) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [isDown, setIsDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const columns = useMemo(
    () =>
      statuses.map((st) => ({
        id: st.value,
        name: st.label,
        color: COLUMN_COLORS[st.value] || '#4F46E5',
        items: tenders.filter((t) => (t.status || 'To submit') === st.value),
      })),
    [tenders, statuses]
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current || draggedId) return;
    setIsDown(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDown || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    scrollRef.current.scrollLeft = scrollLeft - (x - startX) * 2;
  };

  return (
    <Box
      ref={scrollRef}
      onMouseDown={handleMouseDown}
      onMouseLeave={() => setIsDown(false)}
      onMouseUp={() => setIsDown(false)}
      onMouseMove={handleMouseMove}
      sx={{
        display: 'flex',
        gap: 3,
        overflowX: 'auto',
        pb: 2,
        px: 0.5,
        cursor: isDown ? 'grabbing' : 'grab',
        '&::-webkit-scrollbar': { height: 8 },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 1 },
      }}
    >
      {columns.map((col) => (
        <Box
          key={col.id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverCol(col.id);
          }}
          onDragLeave={() => setDragOverCol(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverCol(null);
            if (!draggedId) return;
            const tender = tenders.find((t) => t.name === draggedId);
            if (tender && tender.status !== col.id) {
              onStatusChange(tender, col.id);
            }
            setDraggedId(null);
          }}
          sx={{
            width: 300,
            minWidth: 300,
            height: 'calc(125vh - 270px)',
            flexShrink: 0,
            bgcolor: dragOverCol === col.id ? alpha(col.color, 0.06) : '#F8FAFC',
            borderRadius: 3,
            p: 1.5,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0px 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid',
            borderColor: dragOverCol === col.id ? col.color : 'rgba(145,158,171,0.12)',
            transition: 'all 0.2s ease',
          }}
        >
          {/* Colored Pill Header */}
          <Box
            sx={{
              bgcolor: col.color,
              px: 2,
              py: 1,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
              flexShrink: 0,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 25,
                  height: 25,
                  borderRadius: '50%',
                  bgcolor: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  color: col.color,
                  fontSize: 13,
                }}
              >
                {col.items.length}
              </Box>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>
                {col.name}
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => router.push('/tenders/new')}
              sx={{ color: '#fff', p: 0.25 }}
            >
              <Iconify icon="mingcute:add-line" width={18} />
            </IconButton>
          </Box>

          {/* Scroll Area */}
          <Stack
            spacing={2}
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              pr: 0.5,
              '&::-webkit-scrollbar': { width: 0.5 },
              '&::-webkit-scrollbar-thumb': {
                background: 'rgba(145,158,171,0.3)',
                borderRadius: 999,
              },
            }}
          >
            {col.items.length === 0 ? (
              <Box
                sx={{
                  flex: 1,
                  minHeight: 180,
                  borderRadius: 2,
                  border: '1.5px dashed',
                  borderColor: 'rgba(145, 158, 171, 0.18)',
                  bgcolor: 'rgba(145, 158, 171, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  px: 2,
                }}
              >
                <Iconify
                  icon="solar:document-text-bold-duotone"
                  width={40}
                  sx={{ color: 'text.disabled', opacity: 0.4, mb: 1 }}
                />
                <Typography
                  variant="subtitle2"
                  sx={{ color: 'text.secondary', fontWeight: 600, opacity: 0.7 }}
                >
                  No Tenders
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.disabled', opacity: 0.6, mt: 0.5 }}
                >
                  No tenders in this status
                </Typography>
              </Box>
            ) : (
              col.items.map((item) => (
                <TenderKanbanCard
                  key={item.name}
                  tender={item}
                  onOpen={() => onOpenTender(item.name)}
                  onEdit={() => onEditTender(item.name)}
                  onDelete={() => onDeleteTender(item.name)}
                  onDragStart={() => setDraggedId(item.name)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverCol(null);
                  }}
                />
              ))
            )}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}
