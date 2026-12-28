import type { CardProps } from '@mui/material/Card';

import { useState, useEffect } from 'react';
import { FaArrowRight } from 'react-icons/fa6';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

import { fNumber } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type ColorVariant = 'blue' | 'amber' | 'teal' | 'emerald' | 'rose' | 'purple' | 'indigo';

const COLOR_MAP: Record<ColorVariant, { accent: string; badgeText: string; tint: string }> = {
  blue: {
    accent: '#1877F2',
    badgeText: '#155EEF',
    tint: '#3B82F6',
  },
  amber: {
    accent: '#F59E0B',
    badgeText: '#D97706',
    tint: '#F59E0B',
  },
  teal: {
    accent: '#10B981',
    badgeText: '#059669',
    tint: '#14B8A6',
  },
  emerald: {
    accent: '#16A34A',
    badgeText: '#15803D',
    tint: '#22C55E',
  },
  rose: {
    accent: '#F43F5E',
    badgeText: '#E11D48',
    tint: '#FB7185',
  },
  purple: {
    accent: '#8B5CF6',
    badgeText: '#7C3AED',
    tint: '#A78BFA',
  },
  indigo: {
    accent: '#6366F1',
    badgeText: '#4F46E5',
    tint: '#818CF8',
  },
};

type Props = CardProps & {
  title: string;
  total: number | string;
  icon: React.ReactNode;
  badgeIcon?: string;
  badgeLabel?: string;
  subLabel?: string;
  illustrationSrc: string;
  colorVariant?: ColorVariant;
  loading?: boolean;
  hideFooter?: boolean;
  valueFontSize?: any;
};

export function HRKpiCard({
  title,
  total,
  icon,
  badgeIcon = 'solar:chart-2-bold-duotone',
  badgeLabel,
  subLabel,
  illustrationSrc,
  colorVariant = 'blue',
  loading,
  hideFooter = false,
  valueFontSize,
  onClick,
  sx,
  ...other
}: Props) {
  const palette = COLOR_MAP[colorVariant];
  const [displayValue, setDisplayValue] = useState<string>('0');

  useEffect(() => {
    if (loading) {
      setDisplayValue('0');
      return undefined;
    }

    const isNumeric = typeof total === 'number';
    const rawStr = String(total ?? 0);
    const match = rawStr.match(/^([^\d.-]*)([\d,.-]+)(.*)$/);
    const targetNum = isNumeric ? total : match ? parseFloat(match[2].replace(/,/g, '')) : NaN;
    const prefix = !isNumeric && match ? match[1] : '';
    const suffix = !isNumeric && match ? match[3] : '';

    if (Number.isNaN(targetNum)) {
      setDisplayValue(rawStr);
      return undefined;
    }

    const duration = 500;
    const startTime = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const current = Math.round(targetNum * eased);
      setDisplayValue(`${prefix}${fNumber(current)}${suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setDisplayValue(isNumeric ? fNumber(targetNum) : rawStr);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [loading, total]);

  return (
    <Card
      onClick={onClick}
      sx={[
        {
          p: 1.75,
          pl: 2.5,
          minHeight: 116,
          borderRadius: 2.5,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          cursor: onClick ? 'pointer' : 'default',
          border: `1px solid ${alpha(palette.accent, 0.14)}`,
          background: `linear-gradient(135deg, #FFFFFF 55%, ${alpha(palette.tint, 0.06)} 100%)`,
          boxShadow: `0 12px 28px -12px ${alpha(palette.accent, 0.28)}`,
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          '&:hover': {
            transform: 'translateY(-3px)',
            boxShadow: `0 16px 32px -10px ${alpha(palette.accent, 0.34)}`,
            '& .hr-kpi-arrow': {
              transform: 'translateX(2px)',
            },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    >

      {/* Decorative oval touching the top-right corner above the bottom wave */}
      <Box
        sx={{
          position: 'absolute',
          right: -20,
          top: -14,
          width: 148,
          height: 100,
          borderRadius: '50%',
          background: `radial-gradient(circle at 45% 50%, ${alpha(palette.tint, 0.16)} 0%, ${alpha(palette.tint, 0.09)} 72%, ${alpha(palette.tint, 0.05)} 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Decorative layered wave pattern at the bottom */}
      <Box
        component="svg"
        viewBox="0 0 400 72"
        preserveAspectRatio="none"
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: 48,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient id={`wave-front-${colorVariant}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.tint} stopOpacity="0.01" />
            <stop offset="60%" stopColor={palette.tint} stopOpacity="0.1" />
            <stop offset="100%" stopColor={palette.tint} stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <path
          d="M0,62 C95,52 165,24 265,30 C325,34 365,18 400,6 L400,72 L0,72 Z"
          fill={`url(#wave-back-${colorVariant})`}
        />
        <path
          d="M0,68 C110,64 195,40 295,44 C345,46 378,34 400,26 L400,72 L0,72 Z"
          fill={`url(#wave-front-${colorVariant})`}
        />
      </Box>

      {/* Left Content */}
      <Stack
        justifyContent={hideFooter ? 'center' : 'space-between'}
        spacing={0.75}
        sx={{ position: 'relative', zIndex: 1, minWidth: 0 }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography
            variant="subtitle2"
            noWrap
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              fontSize: '0.9375rem',
            }}
          >
            {title}
          </Typography>
        </Stack>

        <Box>
          <Typography
            sx={{
              fontSize: valueFontSize || { xs: '1.5rem', sm: '1.65rem' },
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              color: '#1C252E',
            }}
          >
            {displayValue}
          </Typography>
        </Box>

        {!hideFooter && (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                px: 1,
                py: 0.35,
                borderRadius: 1.25,
                bgcolor: alpha(palette.accent, 0.13),
                color: palette.badgeText,
                fontSize: '0.75rem',
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              <Iconify icon={badgeIcon as any} width={14} />
              <span>{badgeLabel}</span>
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.8125rem', fontWeight: 500 }}>
              {subLabel}
            </Typography>
          </Stack>
        )}
      </Stack>

      {/* Right Illustration + Arrow Button */}
      <Stack
        alignItems="flex-end"
        justifyContent={hideFooter ? 'flex-start' : 'space-between'}
        sx={{ position: 'relative', zIndex: 1, flexShrink: 0, ml: 1 }}
      >
        <Box
          component="img"
          src={illustrationSrc}
          alt={title}
          sx={{
            width: { xs: 72, sm: 82 },
            height: { xs: 72, sm: 82 },
            objectFit: 'contain',
            pointerEvents: 'none',
            userSelect: 'none',
            mt: hideFooter ? -1.25 : -1.75,
            mr: hideFooter ? -0.5 : -0.75,
          }}
        />

        {!hideFooter && (
          <Box
            className="hr-kpi-arrow"
            sx={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              bgcolor: '#FFFFFF',
              color: palette.accent,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              border: `1px solid ${alpha(palette.accent, 0.12)}`,
              transition: 'transform 0.2s ease',
            }}
          >
            <FaArrowRight size={14} />
          </Box>
        )}
      </Stack>
    </Card>
  );
}
