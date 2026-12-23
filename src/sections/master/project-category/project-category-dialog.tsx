import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { IconButton } from '@mui/material';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import {
  type ProjectCategory,
  createProjectCategory,
  updateProjectCategory,
  renameProjectCategory,
} from 'src/api/masters';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  currentCategory?: ProjectCategory | null;
};

export function ProjectCategoryDialog({ open, onClose, onSuccess, currentCategory }: Props) {
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

  useEffect(() => {
    if (open) {
      if (currentCategory) {
        setCategoryName(currentCategory.category_name || '');
      } else {
        setCategoryName('');
      }
      setError('');
    }
  }, [open, currentCategory]);

  const handleSubmit = async () => {
    if (!categoryName.trim()) {
      setError('Project Category');
      setSnackbar({ open: true, message: 'Project Category is required', severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      setError('');

      if (currentCategory) {
        if (currentCategory.category_name !== categoryName) {
          await renameProjectCategory(currentCategory.name, categoryName);
        } else {
          await updateProjectCategory(currentCategory.name, { category_name: categoryName });
        }
      } else {
        await createProjectCategory({ category_name: categoryName });
      }

      await onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      const msg = err.message || 'Failed to save project category';
      setError(msg);
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: (themeVar: any) => themeVar.customShadows.z24,
        },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          {currentCategory ? 'Edit Project Category' : 'New Project Category'}
        </Typography>
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ color: (theme) => theme.palette.grey[500] }}
        >
          <Iconify icon="mingcute:close-line" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Box
          sx={{
            display: 'grid',
            margin: '1rem',
            columnGap: 2,
            rowGap: 3,
            gridTemplateColumns: '1fr',
          }}
        >
          <TextField
            required
            fullWidth
            label="Project Category"
            value={categoryName}
            onChange={(e) => {
              setCategoryName(e.target.value);
              if (error === 'Project Category') setError('');
            }}
            error={error === 'Project Category'}
            helperText={error === 'Project Category' ? 'Project Category is required' : ''}
            disabled={loading}
            placeholder="e.g. Web Development"
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
          sx={{ bgcolor: '#08a3cd', '&:hover': { bgcolor: '#068fb3' } }}
        >
          {loading ? (currentCategory ? 'Updating...' : 'Creating...') : (currentCategory ? 'Update' : 'Create')}
        </Button>
      </DialogActions>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Dialog>
  );
}
