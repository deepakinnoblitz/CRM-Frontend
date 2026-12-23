import { CONFIG } from 'src/config-global';

import { TenderCreateEditView } from 'src/sections/tender/view/tender-create-edit-view';

export default function Page() {
  return (
    <>
      <title>{`Edit Tender - ${CONFIG.appName}`}</title>
      <TenderCreateEditView isEdit />
    </>
  );
}
