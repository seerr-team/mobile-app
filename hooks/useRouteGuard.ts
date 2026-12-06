import { router } from 'expo-router';
import { useEffect } from 'react';
import type { Permission, PermissionCheckOptions } from './useUser';
import { useUser } from './useUser';

const useRouteGuard = (
  permission: Permission | Permission[],
  options?: PermissionCheckOptions
): void => {
  const { user, hasPermission } = useUser();

  useEffect(() => {
    if (user && !hasPermission(permission, options)) {
      // replace rather than the web's push: going back would hit the guard again
      router.replace('/');
    }
  }, [user, permission, hasPermission, options]);
};

export default useRouteGuard;
