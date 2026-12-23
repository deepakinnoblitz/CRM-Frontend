import { CONFIG } from 'src/config-global';

import { TenderListView } from 'src/sections/tender/view/tender-list-view';

export default function Page() {
  return (
    <>
      <title>{`Tender Register - ${CONFIG.appName}`}</title>
      <TenderListView />
    </>
  );
}
