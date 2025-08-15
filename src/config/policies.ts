import { Record } from '@prisma/client/runtime/library';

export enum Resource {
  INVENTORY = 'inventory',
  BOTTLE = 'bottle',
  USER = 'user',
  STATION = 'station',
  ROLE = 'role',

  EVENT = 'event',
  SALE = 'sale',
  CUSTOMER = 'customer',
  LABEL = 'label',

  REPORT = 'report',
  ANALYTICS = 'analytics',
  EXPORT = 'export',

  DASHBOARD = 'dashboard',
  SETTING = 'setting',
  ALERT = 'alert',
  AUDIT = 'audit',
}

export enum Action {
  // CRUD básico
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',

  // Inventory específico
  CHECKOUT = 'checkout',
  CHECKIN = 'checkin',
  BROKEN = 'broken',
  COURTESY = 'courtesy',

  // User específico
  ACTIVATE = 'activate',
  DEACTIVATE = 'deactivate',
  RESET_PASSWORD = 'reset_password',

  // System específico
  MANAGE = 'manage',
  CONFIGURE = 'configure',
  MONITOR = 'monitor',

  // Reports específico
  EXPORT = 'export',
  DOWNLOAD = 'download',
  SHARE = 'share',
}

type Policies = Record<string, { actions: string[] }>;

// Policies por recurso
export const RESOURCE_POLICIES: Policies = {
  [Resource.INVENTORY]: {
    actions: [
      Action.CREATE,
      Action.READ,
      Action.UPDATE,
      Action.DELETE,
      Action.CHECKOUT,
      Action.CHECKIN,
      Action.BROKEN,
      Action.COURTESY,
    ],
  },
  [Resource.BOTTLE]: {
    actions: [Action.CREATE, Action.READ, Action.UPDATE, Action.DELETE],
  },
  [Resource.USER]: {
    actions: [
      Action.CREATE,
      Action.READ,
      Action.UPDATE,
      Action.DELETE,
      Action.ACTIVATE,
      Action.DEACTIVATE,
      Action.RESET_PASSWORD,
    ],
  },
  [Resource.STATION]: {
    actions: [
      Action.CREATE,
      Action.READ,
      Action.UPDATE,
      Action.DELETE,
      Action.MANAGE,
    ],
  },
  [Resource.EVENT]: {
    actions: [Action.CREATE, Action.READ, Action.UPDATE, Action.DELETE],
  },
  [Resource.SALE]: {
    actions: [Action.CREATE, Action.READ, Action.UPDATE, Action.DELETE],
  },
  [Resource.LABEL]: {
    actions: [Action.CREATE, Action.READ, Action.UPDATE, Action.DELETE],
  },
  [Resource.REPORT]: {
    actions: [Action.READ, Action.EXPORT, Action.DOWNLOAD, Action.SHARE],
  },
  [Resource.ANALYTICS]: {
    actions: [Action.READ, Action.EXPORT],
  },
  [Resource.DASHBOARD]: {
    actions: [Action.READ],
  },
  [Resource.SETTING]: {
    actions: [Action.READ, Action.UPDATE, Action.CONFIGURE],
  },
  [Resource.ALERT]: {
    actions: [Action.READ, Action.CREATE, Action.UPDATE, Action.DELETE],
  },
  [Resource.AUDIT]: {
    actions: [Action.READ, Action.EXPORT],
  },
} as const;
