import { CONFIG } from 'src/config-global';

import { EmployeeDailyLogDetailsView } from 'src/sections/overview/view/employee-daily-log-details-view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Daily Log Details - ${CONFIG.appName}`}</title>

      <EmployeeDailyLogDetailsView />
    </>
  );
}
