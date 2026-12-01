'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import { useLocale, useT } from '@/i18n/provider';
import {
  createProduct,
  importProducts,
  listProducts,
  loadDemoCatalog,
  patchProduct,
  removeDemoCatalog,
  type ImportError,
  type Product,
} from '@/lib/catalog';
import { buildProductTemplate, parseProductCsv, type ParsedProductRow } from '@/lib/csv';
import { formatUsdAmount } from '@/lib/budget';

const PAGE_SIZE = 20;

interface FormState {
  id: string | null;
  sku: string;
  nombre: string;
  categoria: string;
  precio: string;
  descripcion: string;
  disponible: string;
}

const EMPTY_FORM: FormState = {
  id: null,
  sku: '',
  nombre: '',
  categoria: '',
  precio: '',
  descripcion: '',
  disponible: 'si',
};

export default function CatalogPage() {
  const t = useT();
  const locale = useLocale();
  useDashboardAuth();

  const [rows, setRows] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [importErrors, setImportErrors] = useState<ImportError[]>([]);
  const [pendingRows, setPendingRows] = useState<ParsedProductRow[] | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await listProducts({ page, page_size: PAGE_SIZE, search: search || undefined });
      setRows(res.products);
      setTotal(res.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const res = await listProducts({ page, page_size: PAGE_SIZE, search: search || undefined });
        if (!cancelled) {
          setRows(res.products);
          setTotal(res.total);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, search]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setForm({
      id: product.id,
      sku: product.sku ?? '',
      nombre: product.name,
      categoria: product.category,
      precio: String(product.base_price),
      descripcion: product.description ?? '',
      disponible: product.in_stock ? 'si' : 'no',
    });
    setFormError(null);
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        sku: form.sku,
        nombre: form.nombre,
        categoria: form.categoria,
        precio: form.precio,
        descripcion: form.descripcion,
        disponible: form.disponible,
      };
      if (form.id) {
        await patchProduct(form.id, payload);
      } else {
        await createProduct(payload);
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(product: Product) {
    try {
      await patchProduct(product.id, { disponible: 'no' });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function downloadTemplate() {
    const csv = buildProductTemplate(locale);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'productos.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportMsg(null);
    const text = await file.text();
    const parsed = parseProductCsv(text);
    if (parsed.errors.length > 0) {
      setImportErrors(parsed.errors.map((e) => ({ line: e.line, code: e.code })));
      setPendingRows(null);
      return;
    }
    setPendingRows(parsed.rows);
    await dryRun(parsed.rows);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function dryRun(rowsToCheck: ParsedProductRow[]) {
    setImporting(true);
    try {
      const res = await importProducts(true, rowsToCheck);
      setImportErrors(res.errors);
      setImportMsg(t('catalog.import_dry_run', { total: res.total, errors: res.errors.length }));
    } catch (err) {
      setImportErrors([]);
      setImportMsg((err as Error).message);
    } finally {
      setImporting(false);
    }
  }

  async function confirmImport() {
    if (!pendingRows) return;
    setImporting(true);
    try {
      const res = await importProducts(false, pendingRows);
      setImportErrors(res.errors);
      setImportMsg(t('catalog.import_done', { created: res.created, updated: res.updated }));
      setPendingRows(null);
      await load();
    } catch (err) {
      setImportMsg((err as Error).message);
    } finally {
      setImporting(false);
    }
  }

  async function loadDemo() {
    try {
      await loadDemoCatalog(locale);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function removeDemo() {
    try {
      await removeDemoCatalog();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('catalog.title')}</h1>
          <p className="mt-1 text-gray-400">{t('catalog.subtitle')}</p>
          <p className="mt-1 text-xs text-gray-500">{t('catalog.no_stock_note')}</p>
        </div>
        <button type="button" onClick={openCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          {t('catalog.new')}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-800 bg-gray-900 p-4">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t('catalog.search')}
          className="min-w-56 flex-1 rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-600"
        />
        <button type="button" onClick={downloadTemplate} className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:border-blue-600">
          {t('catalog.template')}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:border-blue-600">
          {t('catalog.import')}
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" data-testid="catalog-import-input" />
        <button type="button" onClick={loadDemo} className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:border-blue-600">
          {t('catalog.demo_load')}
        </button>
        <button type="button" onClick={removeDemo} className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:border-blue-600">
          {t('catalog.demo_remove')}
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
          <h2 className="mb-3 text-lg font-semibold text-white">{form.id ? t('catalog.edit') : t('catalog.create')}</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              { key: 'sku', labelKey: 'catalog.field_sku' },
              { key: 'nombre', labelKey: 'catalog.field_name' },
              { key: 'categoria', labelKey: 'catalog.field_category' },
              { key: 'precio', labelKey: 'catalog.field_price' },
              { key: 'descripcion', labelKey: 'catalog.field_description' },
            ].map((field) => (
              <label key={field.key} className="block">
                <span className="mb-1 block text-xs uppercase tracking-wider text-gray-500">{t(field.labelKey)}</span>
                <input
                  type="text"
                  value={form[field.key as keyof FormState] as string}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white"
                />
              </label>
            ))}
            <label className="block">
              <span className="mb-1 block text-xs uppercase tracking-wider text-gray-500">{t('catalog.field_available')}</span>
              <select
                value={form.disponible}
                onChange={(e) => setForm({ ...form, disponible: e.target.value })}
                className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white"
              >
                <option value="si">{t('catalog.available_yes')}</option>
                <option value="no">{t('catalog.available_no')}</option>
              </select>
            </label>
          </div>
          {formError && <p className="mt-3 text-sm text-red-400">{formError}</p>}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {saving ? t('catalog.saving') : t('catalog.save')}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200">
              {t('catalog.cancel')}
            </button>
          </div>
        </div>
      )}

      {(importMsg || importErrors.length > 0) && (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 text-sm">
          {importMsg && <p className="text-gray-300">{importMsg}</p>}
          {importErrors.length > 0 && (
            <ul className="mt-2 space-y-1 text-red-400">
              {importErrors.map((e, i) => (
                <li key={i}>{t('catalog.import_error_row', { line: e.line, code: e.code })}</li>
              ))}
            </ul>
          )}
          {pendingRows && importErrors.length === 0 && (
            <button type="button" onClick={confirmImport} disabled={importing} className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {t('catalog.import_confirm')}
            </button>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        {loading ? (
          <div className="p-12 text-center text-gray-400">{t('catalog.loading')}</div>
        ) : error ? (
          <div className="p-12 text-center text-sm text-red-300">{error}</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-400">{t('catalog.empty')}</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                {[
                  'catalog.col_sku',
                  'catalog.col_name',
                  'catalog.col_category',
                  'catalog.col_price',
                  'catalog.col_available',
                  'catalog.col_actions',
                ].map((key) => (
                  <th
                    key={key}
                    className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                  >
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => (
                <tr key={product.id} className="border-b border-gray-800 last:border-0">
                  <td className="px-4 py-3 font-mono text-sm text-gray-300">{product.sku ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-200">{product.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-300">{product.category}</td>
                  <td className="px-4 py-3 text-sm text-gray-300">
                    {formatUsdAmount(Number(product.base_price))}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className={product.in_stock ? 'text-green-400' : 'text-gray-500'}>
                      {product.in_stock ? t('catalog.available_yes') : t('catalog.available_no')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="mr-3 text-blue-400 hover:text-blue-300"
                    >
                      {t('catalog.edit')}
                    </button>
                    {product.in_stock && (
                      <button
                        type="button"
                        onClick={() => deactivate(product)}
                        className="text-gray-400 hover:text-white"
                      >
                        {t('catalog.deactivate')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-800 p-4 text-sm text-gray-400">
            <span>{t('catalog.page_of', { page, total: totalPages })}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-gray-700 px-3 py-1.5 text-gray-200 disabled:opacity-40"
              >
                {t('catalog.prev')}
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-lg border border-gray-700 px-3 py-1.5 text-gray-200 disabled:opacity-40"
              >
                {t('catalog.next')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
