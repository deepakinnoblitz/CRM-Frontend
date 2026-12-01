import { CONFIG } from 'src/config-global';

import { ProjectDetailsView } from 'src/sections/project-management/view/project-details-view';

export default function Page() {
  return (
    <>
      <title>{`Project Details - ${CONFIG.appName}`}</title>
      <ProjectDetailsView />
    </>
  );
}
