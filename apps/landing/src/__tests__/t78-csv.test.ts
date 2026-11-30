import { describe, expect, it } from 'vitest';
import { buildProductTemplate, parseCsv, parseProductCsv } from '@/lib/csv';

/**
 * ORDEN-78 · Bloque 3 · P3 — el lector CSV sigue la RFC 4180:
 * comillas, comas y saltos de línea dentro de un campo, BOM y CRLF.
 */
describe('T78 · lector CSV RFC 4180', () => {
  it('separa por comas y saltos de línea', () => {
    expect(parseCsv('a,b\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('respeta comas dentro de comillas', () => {
    expect(parseCsv('"a,b",c')).toEqual([['a,b', 'c']]);
  });

  it('respeta saltos de línea dentro de comillas', () => {
    expect(parseCsv('"line1\nline2",c')).toEqual([['line1\nline2', 'c']]);
  });

  it('desescapa comillas dobles', () => {
    expect(parseCsv('"a""b",c')).toEqual([['a"b', 'c']]);
  });

  it('quita el BOM', () => {
    expect(parseCsv('\uFEFFa,b')).toEqual([['a', 'b']]);
  });

  it('acepta CRLF y no añade una fila vacía al final', () => {
    expect(parseCsv('a,b\r\nc,d\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('mapea la plantilla de productos con su número de línea', () => {
    const csv = 'sku,nombre,categoria,precio,descripcion,disponible\nA-1,Prod,Ropa,"19,90",Desc,si\n';
    const { rows, errors } = parseProductCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      line: 2,
      sku: 'A-1',
      nombre: 'Prod',
      precio: '19,90',
      disponible: 'si',
    });
  });

  it('detecta una cabecera inválida', () => {
    const { rows, errors } = parseProductCsv('x,y\n1,2');
    expect(rows).toEqual([]);
    expect(errors[0]).toMatchObject({ line: 1, code: 'invalid-header' });
  });

  it('la plantilla trae cabecera y una fila de ejemplo', () => {
    const table = parseCsv(buildProductTemplate('es'));
    expect(table[0]).toEqual(['sku', 'nombre', 'categoria', 'precio', 'descripcion', 'disponible']);
    expect(table[1][0]).toBe('DEMO-01');
  });
});
