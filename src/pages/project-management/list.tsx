import { CONFIG } from 'src/config-global';

import { ProjectListView } from 'src/sections/project-management/view/project-list-view';

export default function Page() {
  return (
    <>
      <title>{`Projects - ${CONFIG.appName}`}</title>
      <ProjectListView />
    </>
  );
}
