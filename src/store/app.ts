import { create } from 'zustand';
import {
  BusinessRow,
  getActiveBusiness,
  getProfile,
  listBusinesses,
  ProfileRow,
  setActiveBusiness as dbSetActiveBusiness,
} from '@/src/db/index';

type AppState = {
  hydrated: boolean;
  profile: ProfileRow | null | undefined;
  businesses: BusinessRow[];
  activeBusiness: BusinessRow | null | undefined;
  hydrate: () => void;
  refresh: () => void;
  switchBusiness: (id: number) => void;
};

export const useAppStore = create<AppState>((set) => ({
  hydrated: false,
  profile: null,
  businesses: [],
  activeBusiness: null,
  hydrate: () =>
    set({
      profile: getProfile(),
      businesses: listBusinesses(),
      activeBusiness: getActiveBusiness(),
      hydrated: true,
    }),
  refresh: () =>
    set({
      profile: getProfile(),
      businesses: listBusinesses(),
      activeBusiness: getActiveBusiness(),
    }),
  switchBusiness: (id) => {
    dbSetActiveBusiness(id);
    set({ businesses: listBusinesses(), activeBusiness: getActiveBusiness() });
  },
}));
