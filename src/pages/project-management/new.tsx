import { CONFIG } from 'src/config-global';

import { ProjectCreateEditView } from 'src/sections/project-management/view/project-create-edit-view';

export default function Page() {
  return (
    <>
      <title>{`New Project - ${CONFIG.appName}`}</title>
      <ProjectCreateEditView />
    </>
  );
}
