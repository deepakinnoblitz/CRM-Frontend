import { CONFIG } from 'src/config-global';

import { TenderDetailsView } from 'src/sections/tender/view/tender-details-view';

export default function Page() {
  return (
    <>
      <title>{`Tender Details - ${CONFIG.appName}`}</title>
      <TenderDetailsView />
    </>
  );
}
