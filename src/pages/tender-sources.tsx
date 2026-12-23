import { CONFIG } from 'src/config-global';

import { TenderSourceView } from 'src/sections/master/tender-source/tender-source-view';

export default function Page() {
  return (
    <>
      <title>{`Tender Sources - ${CONFIG.appName}`}</title>
      <TenderSourceView />
    </>
  );
}
