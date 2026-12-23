import { createPortal } from 'react-dom';

import Typography from '@mui/material/Typography';

import { useDashboardView } from 'src/hooks/dashboard-view-context';

import { CONFIG } from 'src/config-global';
import { DashboardContent } from 'src/layouts/dashboard';

import { HRDashboardView } from 'src/sections/overview/view/hr-dashboard-view';
import { SalesDashboardView } from 'src/sections/overview/view/sales-dashboard-view';
import { TenderDashboardView } from 'src/sections/overview/view/tender-dashboard-view';
import { EmployeeDashboardView } from 'src/sections/overview/view/employee-dashboard-view';
import { CombinedDashboardView } from 'src/sections/overview/view/combined-dashboard-view';
import { TelecallingDashboardView } from 'src/sections/overview/view/telecalling-dashboard-view';
import { HRRecruiterDashboardView } from 'src/sections/overview/view/hr-recruiter-dashboard-view';
import { TechnicalSalesDashboardView } from 'src/sections/overview/view/technical-sales-dashboard-view';
import { OverviewAnalyticsView as CRMDashboard } from 'src/sections/overview/view/overview-analytics-view';
import { ProjectManagementDashboardSection } from 'src/sections/overview/project-management-dashboard-section';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

export default function Page() {
  const { user } = useAuth();
  const { view, isHRView, isCRMView, projectOverviewSlot } = useDashboardView();

  const isHR = user?.roles?.some((role: string) => role.toLowerCase() === 'hr');
  const isHRRecruiter = user?.roles?.some((role: string) => role.toLowerCase() === 'hr recruiter');
  const isEmployee = user?.roles?.some((role: string) => role.toLowerCase() === 'employee');
  const isSales = user?.roles?.some((role: string) => role.toLowerCase() === 'sales');
  const isCRM = user?.roles?.some((role: string) => role.toLowerCase() === 'crm user');
  const isSalesAndCRM = user?.roles?.some((role: string) => role.toLowerCase() === 'crm and sales');
  const isTelecalling = user?.roles?.some((role: string) => role.toLowerCase() === 'telecalling');
  const isTechnicalSales = user?.roles?.some((role: string) => role.toLowerCase() === 'technical sales');
  const isTenderDepartment = user?.roles?.some((role: string) => role.toLowerCase() === 'tender department');
  const isProjectManager = user?.roles?.some((role: string) => role.toLowerCase() === 'project manager');
  const isAdmin = user?.roles?.some((role: string) => ['administrator', 'system manager'].includes(role.toLowerCase()));

  const hasMultipleRoles = (isHR && (isSales || isCRM || isSalesAndCRM)) || isAdmin;

  // HR users see HR dashboard, Sales/CRM see their dashboards, Admin sees CRM dashboard
  const renderDashboard = () => {
    if (hasMultipleRoles) {
      if (isHRView && isHR) return <HRDashboardView />;
      if (isCRMView || !isHR) {
        if (isSalesAndCRM || isAdmin) return <CombinedDashboardView />;
        if (isSales) return <SalesDashboardView />;
        if (isCRM) return <CRMDashboard />;
      }
    }

    if (isHR) return <HRDashboardView />;
    if (isHRRecruiter) return <HRRecruiterDashboardView />;
    if (isEmployee) return <EmployeeDashboardView />;
    if (isAdmin) return <CRMDashboard />;
    if (isSalesAndCRM) return <CombinedDashboardView />;
    if (isTechnicalSales) return <TechnicalSalesDashboardView />;
    if (isTelecalling) return <TelecallingDashboardView />;
    if (isTenderDepartment) return <TenderDashboardView />;
    if (isSales) return <SalesDashboardView />;
    if (isCRM) return <CRMDashboard />;
    return null;
  };

  const hasOtherDashboard =
    isHR || isHRRecruiter || isEmployee || isAdmin || isSalesAndCRM || isTechnicalSales || isTelecalling || isTenderDepartment || isSales || isCRM;

  return (
    <>
      <title>{`Dashboard - ${CONFIG.appName}`}</title>
      <meta
        name="description"
        content="Innoblitz"
      />
      <meta name="keywords" content="Innoblitz" />

      {hasOtherDashboard ? (
        renderDashboard()
      ) : isProjectManager ? (
        <DashboardContent maxWidth="xl">
          <Typography variant="h4" sx={{ mb: { xs: 3, md: 5 }, mt: 5 }}>
            Hi, {user?.full_name || 'User'}, Welcome back 👋
          </Typography>
          <ProjectManagementDashboardSection />
        </DashboardContent>
      ) : (
        <CRMDashboard />
      )}

      {hasOtherDashboard && isProjectManager && projectOverviewSlot
        ? createPortal(<ProjectManagementDashboardSection />, projectOverviewSlot)
        : null}
    </>
  );
}
