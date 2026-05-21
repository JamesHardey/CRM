export type TeamPermissionAction = "view" | "create" | "edit" | "delete";

export type TeamPermissionModule =
  | "orders"
  | "invoices"
  | "customers"
  | "measurements"
  | "products"
  | "inventory"
  | "analytics"
  | "business"
  | "team_management";

export type TeamModulePermissions = {
  view?: boolean;
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
};

export type TeamRolePermissions = {
  [key in TeamPermissionModule]?: TeamModulePermissions;
};

export interface TeamRole {
  id: string;
  businessId?: string;
  name: string;
  description?: string | null;
  permissions: TeamRolePermissions;
  createdAt?: string;
  updatedAt?: string;
}

export interface TeamStaffUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface TeamStaffRoleSummary {
  id: string;
  name: string;
}

export interface TeamStaffMember {
  id: string;
  businessId?: string;
  userId: string;
  roleId?: string | null;
  status: "active" | "suspended";
  createdAt?: string;
  updatedAt?: string;
  user?: TeamStaffUser;
  role?: TeamStaffRoleSummary | null;
}

export interface TeamInvitation {
  id: string;
  businessId?: string;
  roleId: string;
  email: string;
  status?: "pending" | "accepted" | "expired" | "revoked";
  createdAt?: string;
  updatedAt?: string;
  role?: TeamStaffRoleSummary | null;
}

export interface TeamOwner {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface TeamRolesResponse {
  roles: TeamRole[];
  count: number;
  page: number;
  limit: number;
}

export interface TeamStaffResponse {
  staff: TeamStaffMember[];
  count: number;
  page: number;
  limit: number;
  owner?: TeamOwner | null;
}

export interface TeamInvitationsResponse {
  invitations: TeamInvitation[];
  count: number;
  page: number;
  limit: number;
}

export interface TeamRolePayload {
  name: string;
  description?: string;
  permissions: TeamRolePermissions;
}

export interface TeamInvitePayload {
  email: string;
  roleId: string;
}

export const TEAM_PERMISSION_SECTIONS: Array<{
  module: TeamPermissionModule;
  label: string;
  actions: TeamPermissionAction[];
}> = [
  { module: "orders", label: "Orders", actions: ["view", "create", "edit", "delete"] },
  { module: "invoices", label: "Invoices", actions: ["view", "create", "edit", "delete"] },
  { module: "customers", label: "Customers", actions: ["view", "create", "edit", "delete"] },
  { module: "measurements", label: "Measurements", actions: ["view", "create", "edit", "delete"] },
  { module: "products", label: "Products", actions: ["view", "create", "edit", "delete"] },
  { module: "inventory", label: "Inventory", actions: ["view", "create", "edit", "delete"] },
  { module: "analytics", label: "Analytics", actions: ["view"] },
  { module: "business", label: "Business", actions: ["view", "edit"] },
  { module: "team_management", label: "Team Management", actions: ["view", "create", "edit"] },
];

export const TEAM_PERMISSION_ACTION_LABELS: Record<
  TeamPermissionModule,
  Partial<Record<TeamPermissionAction, string>>
> = {
  orders: {
    view: "View orders",
    create: "Create orders",
    edit: "Edit orders",
    delete: "Delete orders",
  },
  invoices: {
    view: "View invoices",
    create: "Create invoices",
    edit: "Edit invoices",
    delete: "Delete invoices",
  },
  customers: {
    view: "View customers",
    create: "Create customers",
    edit: "Edit customers",
    delete: "Delete customers",
  },
  measurements: {
    view: "View measurements",
    create: "Create measurements",
    edit: "Edit measurements",
    delete: "Delete measurements",
  },
  products: {
    view: "View products",
    create: "Add products",
    edit: "Edit products",
    delete: "Delete products",
  },
  inventory: {
    view: "View inventory",
    create: "Add materials",
    edit: "Update stock",
    delete: "Delete materials",
  },
  analytics: {
    view: "View analytics",
  },
  business: {
    view: "View business details",
    edit: "Edit business details",
  },
  team_management: {
    view: "View team",
    create: "Invite staff",
    edit: "Manage roles",
  },
};

export const getTeamPermissionLabel = (
  module: TeamPermissionModule,
  action: TeamPermissionAction,
) => {
  return (
    TEAM_PERMISSION_ACTION_LABELS[module]?.[action] ||
    `${action.charAt(0).toUpperCase()}${action.slice(1)} ${module.replace("_", " ")}`
  );
};

export const createEmptyRolePermissions = (): TeamRolePermissions => ({
  orders: { view: false, create: false, edit: false, delete: false },
  invoices: { view: false, create: false, edit: false, delete: false },
  customers: { view: false, create: false, edit: false, delete: false },
  measurements: { view: false, create: false, edit: false, delete: false },
  products: { view: true, create: false, edit: false, delete: false },
  inventory: { view: false, create: false, edit: false, delete: false },
  analytics: { view: false },
  business: { view: false, edit: false },
  team_management: { view: true, create: false, edit: false },
});

export const mergeRolePermissions = (
  permissions?: TeamRolePermissions | null,
): TeamRolePermissions => {
  const base = createEmptyRolePermissions();

  if (!permissions) {
    return base;
  }

  const merged: TeamRolePermissions = { ...base };

  TEAM_PERMISSION_SECTIONS.forEach(({ module }) => {
    merged[module] = {
      ...(base[module] || {}),
      ...(permissions[module] || {}),
    };
  });

  return merged;
};
