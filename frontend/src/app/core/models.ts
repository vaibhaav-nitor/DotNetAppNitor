export interface AuthResponse {
  token: string;
  expiresAtUtc: string;
  userName: string;
}

export interface Category {
  id: number;
  name: string;
  groupCount: number;
}

export interface Group {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  equipmentCount: number;
}

export interface Equipment {
  id: number;
  name: string;
  partId: string;
  groupId: number;
  groupName: string;
  categoryId: number;
  categoryName: string;
  createdAtUtc: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CategoryStat {
  name: string;
  equipmentCount: number;
}

export interface Dashboard {
  equipmentCount: number;
  categoryCount: number;
  groupCount: number;
  equipmentByCategory: CategoryStat[];
  recentEquipment: Equipment[];
}

export interface EquipmentFilter {
  search?: string;
  categoryId?: number | null;
  groupId?: number | null;
  page: number;
  pageSize: number;
}
