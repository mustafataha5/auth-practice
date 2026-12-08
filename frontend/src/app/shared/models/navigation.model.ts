import { IconName } from './icon.model';

export interface NavigationItem {
  label: string;
  route: string;
  icon: IconName;
  roles?: readonly string[];
  disabled?: boolean;
}

export interface NavigationGroup {
  title: string;
  items: readonly NavigationItem[];
}