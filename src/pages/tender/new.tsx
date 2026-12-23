import { CONFIG } from 'src/config-global';

import { TenderCreateEditView } from 'src/sections/tender/view/tender-create-edit-view';

export default function Page() {
  return (
    <>
      <title>{`New Tender - ${CONFIG.appName}`}</title>
      <TenderCreateEditView />
    </>
  );
}
