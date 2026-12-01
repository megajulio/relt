import { api } from './api';

/**
 * ORDEN-78 · Bloque 3 · P3 — catálogo (la forma del contrato de 78/traspaso-bloque-3.md).
 */

export interface Product {
  id: string;
  sku: string | null;
  name: string;
  category: string;
  base_price: string | number;
  description: string | null;
  in_stock: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductListResponse {
  organization_id: string;
  total: number;
  page: number;
  page_size: number;
  products: Product[];
}

export interface ProductListParams {
  page?: number;
  page_size?: number;
  search?: string;
  category?: string;
  in_stock?: boolean;
}

/** El cuerpo de alta/edición: los campos en español del contrato. */
export interface ProductInput {
  sku: string;
  nombre: string;
  categoria: string;
  precio: string;
  descripcion?: string;
  disponible?: string;
}

/** Una fila del import: `line` es la línea del CSV (1 = cabecera). */
export interface ImportRow {
  line?: number;
  sku: string;
  nombre: string;
  categoria: string;
  precio: string;
  descripcion?: string;
  disponible?: string;
}

export interface ImportError {
  line: number;
  field?: string;
  code: string;
  message?: string;
}

export interface ImportResult {
  dry_run: boolean;
  total: number;
  created: number;
  updated: number;
  errors: ImportError[];
}

export interface DemoResult {
  status: string;
  created?: number;
  updated?: number;
  deleted?: number;
  deactivated?: number;
}

export function listProducts(params: ProductListParams = {}): Promise<ProductListResponse> {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.page_size) q.set('page_size', String(params.page_size));
  if (params.search) q.set('search', params.search);
  if (params.category) q.set('category', params.category);
  if (params.in_stock !== undefined) q.set('in_stock', String(params.in_stock));
  const qs = q.toString();
  return api.get<ProductListResponse>(`/control/v1/products${qs ? `?${qs}` : ''}`);
}

export function createProduct(input: ProductInput): Promise<Product> {
  return api.post<Product>('/control/v1/products', input);
}

export function patchProduct(
  id: string,
  input: Partial<ProductInput> & { in_stock?: boolean },
): Promise<Product> {
  return api.patch<Product>(`/control/v1/products/${id}`, input);
}

export function importProducts(dry_run: boolean, rows: ImportRow[]): Promise<ImportResult> {
  return api.post<ImportResult>('/control/v1/products/import', { dry_run, rows });
}

export function loadDemoCatalog(locale: 'es' | 'en'): Promise<DemoResult> {
  return api.post<DemoResult>('/control/v1/products/demo/load', { locale });
}

export function removeDemoCatalog(): Promise<DemoResult> {
  return api.post<DemoResult>('/control/v1/products/demo/remove', {});
}
