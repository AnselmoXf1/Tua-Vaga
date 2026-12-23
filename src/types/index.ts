import type { JobStatus, OpportunityType, WorkMode } from '../shared/constants.ts';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  jobCount: number;
}

export interface PublicJob {
  id: string;
  title: string;
  slug: string;
  organization: string;
  description: string;
  imageUrl: string | null;
  applicationUrl: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  province: string;
  location: string;
  opportunityType: OpportunityType;
  workMode: WorkMode;
  salary: string | null;
  requirements: string;
  responsibilities: string;
  requiredDocuments: string | null;
  applicationDeadline: string | null;
  isFeatured: boolean;
  isClosed: boolean;
  isExpired: boolean;
  canApply: boolean;
  publishedAt: string | null;
}

export interface AdminJob extends PublicJob {
  status: JobStatus;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SiteSettings {
  siteName: string;
  logoUrl: string | null;
  contactEmail: string;
  whatsapp: string;
  socialLinks: {
    facebook?: string;
    linkedin?: string;
    instagram?: string;
  };
  updatedAt: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

export interface DashboardAnalytics {
  totals: {
    totalJobs: number;
    publishedJobs: number;
    draftJobs: number;
    closedJobs: number;
    archivedJobs: number;
    totalViews: number;
  };
  trends: {
    viewsToday: number;
    viewsYesterday: number;
    viewsThisWeek: number;
    viewsLastWeek: number;
  };
  expiring: Array<{
    id: string;
    title: string;
    slug: string;
    organization: string;
    province: string;
    applicationDeadline: string;
  }>;
  expiredWithoutClose: number;
  avgDaysOnAir: number | null;
  pushSubscriptions: number;
  recentJobs: Array<{
    id: string;
    title: string;
    slug: string;
    organization: string;
    province: string;
    status: JobStatus;
    publishedAt: string | null;
    createdAt: string;
    categoryName: string;
    viewsCount: number;
    applicationDeadline: string | null;
  }>;
  topViewedJobs: Array<{
    id: string;
    title: string;
    slug: string;
    organization: string;
    status: JobStatus;
    categoryName: string;
    viewsCount: number;
  }>;
  charts: {
    byCategory: Array<{ label: string; count: number }>;
    byProvince: Array<{ label: string; count: number }>;
    byType: Array<{ label: string; count: number }>;
    viewsTimeline: Array<{ date: string; views: number }>;
  };
}
