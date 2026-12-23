import { CONFIG } from 'src/config-global';

import { ProjectCategoryView } from 'src/sections/master/project-category';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Project Category - ${CONFIG.appName}`}</title>

      <ProjectCategoryView />
    </>
  );
}
