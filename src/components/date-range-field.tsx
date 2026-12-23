import type { Dayjs } from 'dayjs';
import type { PickersDayProps } from '@mui/x-date-pickers/PickersDay';

import { useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { FaArrowRight, FaRegCalendar } from 'react-icons/fa6';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Popover from '@mui/material/Popover';
import { alpha } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import { PickersDay } from '@mui/x-date-pickers/PickersDay';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';

// ----------------------------------------------------------------------

type Props = {
  label?: string;
  placeholder?: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
  onChange: (start: Dayjs | null, end: Dayjs | null) => void;
};

function RangeDay(
  props: PickersDayProps & {
    startDate: Dayjs | null;
    endDate: Dayjs | null;
  }
) {
  const { day, startDate, endDate, outsideCurrentMonth, ...other } = props;

  const isStart = Boolean(!outsideCurrentMonth && startDate && day.isSame(startDate, 'day'));
  const isEnd = Boolean(!outsideCurrentMonth && endDate && day.isSame(endDate, 'day'));
  const isBetween = Boolean(
    !outsideCurrentMonth &&
      startDate &&
      endDate &&
      day.isAfter(startDate, 'day') &&
      day.isBefore(endDate, 'day')
  );
  const hasRange = Boolean(startDate && endDate && !startDate.isSame(endDate, 'day'));
  const isWeekStart = day.day() === 0;
  const isWeekEnd = day.day() === 6;

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 36,
        ...((isBetween || (hasRange && (isStart || isEnd))) && {
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            bottom: 0,
            bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
            zIndex: 0,
            ...(isBetween && {
              left: 0,
              right: 0,
              borderTopLeftRadius: isWeekStart ? 18 : 0,
              borderBottomLeftRadius: isWeekStart ? 18 : 0,
              borderTopRightRadius: isWeekEnd ? 18 : 0,
              borderBottomRightRadius: isWeekEnd ? 18 : 0,
            }),
            ...(isStart && !isEnd && {
              left: '50%',
              right: 0,
            }),
            ...(isEnd && !isStart && {
              left: 0,
              right: '50%',
            }),
          },
        }),
      }}
    >
      <PickersDay
        {...other}
        day={day}
        outsideCurrentMonth={outsideCurrentMonth}
        selected={isStart || isEnd}
        sx={{
          position: 'relative',
          zIndex: 1,
          margin: 0,
          width: 36,
          height: 36,
          border: 'none !important',
          ...(isBetween && {
            bgcolor: 'transparent',
            '&:hover': { bgcolor: (t) => alpha(t.palette.primary.main, 0.2) },
          }),
          ...((isStart || isEnd) && {
            bgcolor: 'primary.main',
            color: 'common.white',
            fontWeight: 700,
            '&:hover, &:focus': { bgcolor: 'primary.dark' },
          }),
        }}
      />
    </Box>
  );
}

export function DateRangeField({
  label,
  placeholder = 'Select date range',
  startDate,
  endDate,
  onChange,
}: Props) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [pickingEnd, setPickingEnd] = useState(false);

  const displayValue =
    startDate && endDate
      ? `${startDate.format('DD-MM-YYYY')} - ${endDate.format('DD-MM-YYYY')}`
      : startDate
        ? `${startDate.format('DD-MM-YYYY')} - ...`
        : '';

  const handleDaySelect = (newDay: Dayjs | null) => {
    if (!newDay) return;
    if (!pickingEnd || !startDate) {
      onChange(newDay, null);
      setPickingEnd(true);
    } else {
      if (newDay.isBefore(startDate, 'day')) {
        onChange(newDay, startDate);
      } else {
        onChange(startDate, newDay);
      }
      setPickingEnd(false);
    }
  };

  const handleReset = () => {
    setPickingEnd(false);
    onChange(null, null);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleReset();
  };

  return (
    <>
      <TextField
        fullWidth
        size="small"
        label={label}
        placeholder={placeholder}
        value={displayValue}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        InputProps={{
          readOnly: true,
          endAdornment: (
            <InputAdornment position="end">
              {(startDate || endDate) && (
                <IconButton size="small" onClick={handleClear} edge="end" sx={{ mr: 0.25 }}>
                  <IoClose size={16} />
                </IconButton>
              )}
              <IconButton size="small" edge="end">
                <FaRegCalendar size={16} />
              </IconButton>
            </InputAdornment>
          ),
        }}
        sx={{
          cursor: 'pointer',
          '& .MuiOutlinedInput-root': {
            borderRadius: 1.5,
            bgcolor: 'background.neutral',
            cursor: 'pointer',
          },
          '& input': { cursor: 'pointer' },
        }}
      />

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => {
          setAnchorEl(null);
          setPickingEnd(false);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{
          sx: {
            borderRadius: 2.5,
            boxShadow: (t) => t.customShadows?.z24,
            overflow: 'hidden',
            minWidth: 310,
          },
        }}
      >
        {/* Top Date Range Header */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ px: 2.5, py: 1.75, bgcolor: 'background.paper' }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              color: startDate ? 'text.primary' : 'text.disabled',
            }}
          >
            {startDate ? startDate.format('MMM D, YYYY') : 'Start Date'}
          </Typography>
          <FaArrowRight size={13} style={{ opacity: 0.6 }} />
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              color: endDate ? 'text.primary' : pickingEnd ? 'primary.main' : 'text.disabled',
            }}
          >
            {endDate ? endDate.format('MMM D, YYYY') : 'End Date'}
          </Typography>
        </Stack>

        <Divider />

        {/* Calendar */}
        <Box sx={{ px: 1, pt: 0.5 }}>
          <DateCalendar
            value={pickingEnd ? endDate || startDate : startDate}
            onChange={handleDaySelect}
            slots={{ day: RangeDay as any }}
            slotProps={{
              day: { startDate, endDate } as any,
            }}
            sx={{
              width: 300,
              '& .MuiDayCalendar-header': {
                justifyContent: 'center',
              },
              '& .MuiDayCalendar-weekDayLabel': {
                width: 40,
                margin: 0,
                color: 'text.disabled',
                fontWeight: 600,
              },
              '& .MuiDayCalendar-weekContainer': {
                justifyContent: 'center',
                margin: '2px 0',
              },
            }}
          />
        </Box>

        <Divider />

        {/* Footer Reset Button */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5 }}>
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={handleReset}
            disabled={!startDate && !endDate}
            sx={{
              borderRadius: 99,
              px: 2,
              fontWeight: 600,
              borderColor: 'divider',
            }}
          >
            Reset
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => {
              setAnchorEl(null);
              setPickingEnd(false);
            }}
            sx={{
              borderRadius: 99,
              px: 2.25,
              fontWeight: 600,
              bgcolor: '#08a3cd',
              '&:hover': { bgcolor: '#068fb3' },
            }}
          >
            Done
          </Button>
        </Stack>
      </Popover>
    </>
  );
}
