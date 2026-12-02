import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Category, Dashboard, Equipment, EquipmentFilter, Group, Paged } from './models';

/**
 * All calls use a relative `/api` URL, so the browser always talks to the origin that served the UI.
 * - `ng serve` proxies /api to the backend (proxy.conf.json)
 * - Docker / Kubernetes: nginx (or the ingress) forwards /api to the backend
 * That means there is no backend address to configure or bake into the build.
 */
const API = '/api';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ----- dashboard -----
  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${API}/dashboard`);
  }

  // ----- categories -----
  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${API}/categories`);
  }
  createCategory(name: string): Observable<Category> {
    return this.http.post<Category>(`${API}/categories`, { name });
  }
  updateCategory(id: number, name: string): Observable<Category> {
    return this.http.put<Category>(`${API}/categories/${id}`, { name });
  }
  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/categories/${id}`);
  }

  // ----- groups -----
  groups(categoryId?: number | null): Observable<Group[]> {
    let params = new HttpParams();
    if (categoryId) params = params.set('categoryId', categoryId);
    return this.http.get<Group[]>(`${API}/groups`, { params });
  }
  createGroup(name: string, categoryId: number): Observable<Group> {
    return this.http.post<Group>(`${API}/groups`, { name, categoryId });
  }
  updateGroup(id: number, name: string, categoryId: number): Observable<Group> {
    return this.http.put<Group>(`${API}/groups/${id}`, { name, categoryId });
  }
  deleteGroup(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/groups/${id}`);
  }

  // ----- equipment -----
  equipment(filter: EquipmentFilter): Observable<Paged<Equipment>> {
    let params = new HttpParams().set('page', filter.page).set('pageSize', filter.pageSize);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.categoryId) params = params.set('categoryId', filter.categoryId);
    if (filter.groupId) params = params.set('groupId', filter.groupId);
    return this.http.get<Paged<Equipment>>(`${API}/equipment`, { params });
  }
  createEquipment(body: { name: string; partId: string; groupId: number }): Observable<Equipment> {
    return this.http.post<Equipment>(`${API}/equipment`, body);
  }
  updateEquipment(id: number, body: { name: string; partId: string; groupId: number }): Observable<Equipment> {
    return this.http.put<Equipment>(`${API}/equipment/${id}`, body);
  }
  deleteEquipment(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/equipment/${id}`);
  }
}
