'use client';

import { create } from 'zustand';

const STORAGE_KEY = 'causahub:organization';

interface OrganizationState {
  activeOrganizationId: string | null;
  setActiveOrganizationId: (organizationId: string | null) => void;
  hydrateOrganizationId: () => void;
}

function readStoredOrganizationId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(STORAGE_KEY);
}

function writeStoredOrganizationId(organizationId: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (!organizationId) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }

  localStorage.setItem(STORAGE_KEY, organizationId);
}

export const useOrganizationStore = create<OrganizationState>((set) => ({
  activeOrganizationId: null,
  setActiveOrganizationId: (organizationId) => {
    writeStoredOrganizationId(organizationId);
    set({ activeOrganizationId: organizationId });
  },
  hydrateOrganizationId: () => {
    set({ activeOrganizationId: readStoredOrganizationId() });
  },
}));
