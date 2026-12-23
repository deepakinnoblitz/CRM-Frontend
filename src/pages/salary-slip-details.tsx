import { CONFIG } from 'src/config-global';

import { SalarySlipDetailsView } from 'src/sections/salary-slips/view/salary-slip-details-view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Salary Slip Details - ${CONFIG.appName}`}</title>

      <SalarySlipDetailsView />
    </>
  );
}
