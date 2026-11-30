import type { ReactNode } from 'react';

import { useLocation, Navigate } from 'react-router-dom';

import { useAuth } from './auth-context';
import { hrNavData, employeeNavData, crmAndSalesNavData, telecallingNavData, technicalSalesNavData } from '../layouts/nav-config-dashboard';

type RolePermissionGuardProps = {
    children: ReactNode;
    actionKey: string;
};

// Helper function to check if a pathname matches any path inside nav item configuration (including children)
function matchNavPath(navItems: any[], pathname: string): boolean {
    const cleanPath = pathname.split('?')[0].split('#')[0];
    for (const item of navItems) {
        if (item.path && item.path !== '/' && cleanPath === item.path) {
            return true;
        }
        if (item.children) {
            if (matchNavPath(item.children, pathname)) {
                return true;
            }
        }
    }
    return false;
}

export function RolePermissionGuard({ children, actionKey }: RolePermissionGuardProps) {
    const { user } = useAuth();
    const location = useLocation();
    const hasCustomPerms = user?.permissions?.custom_permissions_assigned;

    if (hasCustomPerms) {
        const actionPerms = user?.permissions?.actions?.[actionKey];
        if (actionPerms !== undefined && !actionPerms.view) {
            return <Navigate to="/access-denied" replace />;
        }
    } else {
        const roles = user?.roles || [];
        const isAdmin = roles.some((role) => ['Administrator', 'System Manager'].includes(role));

        if (!isAdmin) {
            const pathname = location.pathname;

            // Check if current path belongs to HR Nav Config
            const isHRPath = matchNavPath(hrNavData, pathname);
            // Check if current path belongs to CRM Nav Config
            const isCRMPath = matchNavPath(crmAndSalesNavData, pathname);
            // Check if current path belongs to Employee Nav Config
            const isEmployeePath = matchNavPath(employeeNavData, pathname);
            // Check if current path belongs to Telecalling Nav Config
            const isTelecallingPath = matchNavPath(telecallingNavData, pathname);
            // Check if current path belongs to Technical Sales Nav Config
            const isTechnicalSalesPath = matchNavPath(technicalSalesNavData, pathname);

            const hasHRRole = roles.includes('HR');
            const hasCRMRole = roles.includes('CRM And Sales');
            const hasEmployeeRole = roles.includes('Employee');
            const hasTelecallingRole = roles.some((role) => role.toLowerCase() === 'telecalling');
            const hasTechnicalSalesRole = roles.some((role) => role.toLowerCase() === 'technical sales');

            if (isTechnicalSalesPath && hasTechnicalSalesRole) {
                // Allowed - technical sales path accessed by Technical Sales role
            } else if (isTelecallingPath && hasTelecallingRole) {
                // Allowed - telecalling path accessed by Telecalling role
            } else if (isEmployeePath && (hasEmployeeRole || hasHRRole || hasCRMRole || hasTelecallingRole || hasTechnicalSalesRole)) {
                // Allowed - employee path accessed by user with valid module role
            } else if (isHRPath && !hasHRRole) {
                return <Navigate to="/access-denied" replace />;
            } else if (isCRMPath && !hasCRMRole) {
                return <Navigate to="/access-denied" replace />;
            } else if (isEmployeePath && !hasEmployeeRole && !hasHRRole && !hasCRMRole && !hasTelecallingRole && !hasTechnicalSalesRole) {
                return <Navigate to="/access-denied" replace />;
            }
        }
    }

    return <>{children}</>;
}
