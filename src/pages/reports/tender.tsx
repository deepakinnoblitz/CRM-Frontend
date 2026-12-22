import { CONFIG } from 'src/config-global';

import { TenderReportView } from 'src/sections/report/view/tender-report-view';

// ----------------------------------------------------------------------

export default function TenderReportPage() {
  return (
    <>
      <title>{`Tender Report - ${CONFIG.appName}`}</title>

      <TenderReportView />
    </>
  );
}
