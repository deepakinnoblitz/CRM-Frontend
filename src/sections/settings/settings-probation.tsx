import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------

type Props = {
  data: any;
  onChange: (fieldname: string, value: any) => void;
};

export function SettingsProbation({ data, onChange }: Props) {
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Probation Settings
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        Configure the default probation duration, monthly review count, and maximum warnings allowed.
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack spacing={1}>
            <TextField
              fullWidth
              type="number"
              label="Default Probation Period (Months)"
              value={data?.default_probation_months ?? 3}
              onChange={(e) => {
                const val = Math.max(1, parseInt(e.target.value || '1', 10));
                onChange('default_probation_months', val);
              }}
              inputProps={{ min: 1, max: 24 }}
              helperText="Determines probation end date and number of monthly reviews (1 review per month)."
            />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Stack spacing={1}>
            <TextField
              fullWidth
              type="number"
              label="Max Probation Warnings Allowed"
              value={data?.max_probation_warnings ?? 3}
              onChange={(e) => {
                const val = Math.max(1, parseInt(e.target.value || '1', 10));
                onChange('max_probation_warnings', val);
              }}
              inputProps={{ min: 1, max: 10 }}
              helperText="Maximum warnings allowed during probation before relieving or termination."
            />
          </Stack>
        </Grid>
      </Grid>
    </Card>
  );
}
