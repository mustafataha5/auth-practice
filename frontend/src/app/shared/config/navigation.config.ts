
import { NavigationGroup } from '../models/navigation.model';

export const NAVIGATION_GROUPS: readonly NavigationGroup[] = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Dashboard',
        route: '/dashboard',
        icon: 'layout-dashboard',
        disabled: false,
      },
      {
        label: 'My Profile',
        route: '/profile',
        icon: 'user-round',
        disabled: false,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Overview',
        route: '/admin',
        icon: 'chart-bar',
        roles: ['admin'],
        disabled: false,
      },
      {
        label: 'Users',
        route: '/admin/users',
        icon: 'users',
        roles: ['admin'],
        disabled: false,
      },
    ],
  },
];
