export const colors = {
  brand: '#0EA5A4',
  brandDark: '#0C8784',
  brandSoft: '#E6F7F6',
  ink: '#0F172A',
  inkSoft: '#475569',
  muted: '#94A3B8',
  bg: '#F4F6F8',
  surface: '#FFFFFF',
  border: '#E8ECF1',
  paid: '#10B981',
  paidSoft: '#D6F5E8',
  pending: '#F59E0B',
  pendingSoft: '#FEF1D6',
  draft: '#64748B',
  draftSoft: '#E7ECF2',
  danger: '#EF4444',
  white: '#FFFFFF',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };

export const font = {
  h1: 26,
  h2: 20,
  h3: 17,
  body: 15,
  small: 13,
  tiny: 11,
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
};

export type StatusKey = 'paid' | 'unpaid' | 'draft';

export const statusMeta: Record<StatusKey, { label: string; color: string; soft: string }> = {
  paid: { label: 'Paid', color: colors.paid, soft: colors.paidSoft },
  unpaid: { label: 'Unpaid', color: colors.pending, soft: colors.pendingSoft },
  draft: { label: 'Draft', color: colors.draft, soft: colors.draftSoft },
};
