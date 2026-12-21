import { DataImportDialog } from 'src/components/data-import/data-import-dialog';

// ----------------------------------------------------------------------

type Props = {
    open: boolean;
    onClose: VoidFunction;
    onRefresh: VoidFunction;
};

export function LeadImportDialog({ open, onClose, onRefresh }: Props) {
    return (
        <DataImportDialog
            doctype="Lead"
            title="Import Leads"
            open={open}
            onClose={onClose}
            onRefresh={onRefresh}
        />
    );
}
