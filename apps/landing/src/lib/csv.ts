/**
 * ORDEN-78 · Bloque 3 · P3 — lector de CSV según la RFC 4180 (sin dependencias).
 *
 * Cubre: BOM, CRLF y CR sueltos, campos entre comillas con comas y saltos de
 * línea dentro, y comillas escapadas (`""`).
 */

/** Las columnas de la plantilla del catálogo (A-3 del ANEXO-78-A). */
export const PRODUCT_COLUMNS = [
  'sku',
  'nombre',
  'categoria',
  'precio',
  'descripcion',
  'disponible',
] as const;

export type ProductColumn = (typeof PRODUCT_COLUMNS)[number];

export interface ParsedProductRow {
  line: number;
  sku: string;
  nombre: string;
  categoria: string;
  precio: string;
  descripcion: string;
  disponible: string;
}

export interface CsvStructuralError {
  line: number;
  code: string;
}

/**
 * Parser RFC 4180. Devuelve una matriz de celdas. No recorta espacios (eso lo
 * decide quien consume las celdas).
 */
export function parseCsv(input: string): string[][] {
  let text = input;
  if (text.length > 0 && text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1); // BOM
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let sawAny = false;
  let i = 0;

  const endRow = () => {
    row.push(field);
    field = '';
    rows.push(row);
    row = [];
    sawAny = false;
  };

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      sawAny = true;
      i += 1;
      continue;
    }
    if (ch === ',') {
      row.push(field);
      field = '';
      sawAny = true;
      i += 1;
      continue;
    }
    if (ch === '\r') {
      endRow();
      i += text[i + 1] === '\n' ? 2 : 1;
      continue;
    }
    if (ch === '\n') {
      endRow();
      i += 1;
      continue;
    }

    field += ch;
    sawAny = true;
    i += 1;
  }

  if (field.length > 0 || row.length > 0 || sawAny) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

/**
 * Convierte el texto CSV de productos en filas del import (con su línea) y los
 * errores ESTRUCTURALES que el panel detecta sin llamar al backend.
 */
export function parseProductCsv(text: string): {
  rows: ParsedProductRow[];
  errors: CsvStructuralError[];
} {
  const table = parseCsv(text);
  const errors: CsvStructuralError[] = [];
  if (table.length === 0) return { rows: [], errors };

  const header = table[0].map((h) => h.trim().toLowerCase());
  const index: Record<string, number> = {};
  header.forEach((h, position) => {
    if (!(h in index)) index[h] = position;
  });

  const missing = PRODUCT_COLUMNS.filter((column) => !(column in index));
  if (missing.length > 0) {
    errors.push({ line: 1, code: 'invalid-header' });
    return { rows: [], errors };
  }

  const rows: ParsedProductRow[] = [];
  for (let r = 1; r < table.length; r += 1) {
    const cells = table[r];
    if (cells.length === 1 && cells[0].trim() === '') continue; // línea vacía
    const line = r + 1;
    if (cells.length !== header.length) {
      errors.push({ line, code: 'invalid-columns' });
    }
    const get = (column: ProductColumn): string => (cells[index[column]] ?? '').trim();
    rows.push({
      line,
      sku: get('sku'),
      nombre: get('nombre'),
      categoria: get('categoria'),
      precio: get('precio'),
      descripcion: get('descripcion'),
      disponible: get('disponible'),
    });
  }

  return { rows, errors };
}

/** La plantilla CSV que se descarga desde la pantalla (cabecera + fila de ejemplo). */
export function buildProductTemplate(locale: 'es' | 'en'): string {
  const header = PRODUCT_COLUMNS.join(',');
  const example =
    locale === 'en'
      ? ['DEMO-01', 'Custom T-Shirt', 'Apparel', '"19,90"', 'Cotton t-shirt', 'si']
      : ['DEMO-01', 'Camiseta personalizada', 'Ropa', '"19,90"', 'Camiseta de algodón', 'si'];
  return `${header}\n${example.join(',')}\n`;
}
