import { CONFIG } from 'src/config-global';

import { ProjectReportView } from 'src/sections/report/view/project-report-view';

// ----------------------------------------------------------------------

export default function ProjectReportPage() {
  return (
    <>
      <title>{`Project Report - ${CONFIG.appName}`}</title>

      <ProjectReportView />
    </>
  );
}
