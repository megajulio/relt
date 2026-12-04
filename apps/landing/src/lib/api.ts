const API_BASE = process.env.NEXT_PUBLIC_API_URL;

if (!API_BASE) {
  throw new Error('NEXT_PUBLIC_API_URL is not configured');
}

interface ApiError {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  field?: string;
  /** Metadatos del RFC 7807 (`skill_in_use` -> `{ agents }`), #57 D2. */
  meta?: { agents?: number };
  instance?: string;
}

/** Campos de modelo que el backend puede señalar en `field`. */
export const MODEL_ERROR_FIELDS = ['modelStrategy', 'reasoningModel', 'responseModel'] as const;
export type ModelErrorField = (typeof MODEL_ERROR_FIELDS)[number];

/**
 * `true` SOLO si `value` es uno de los campos de modelo válidos. El `field`
 * recibido por JSON es dato NO confiable: se usa únicamente si está en la lista.
 */
export function isModelErrorField(value: unknown): value is ModelErrorField {
  return typeof value === 'string' && (MODEL_ERROR_FIELDS as readonly string[]).includes(value);
}

/**
 * ORDEN-79 · ANEXO-79-E (E-2.1) — el codigo de maquina.
 *
 * Los errores de `/auth` son RFC 7807 (`problem()` en `auth.route.ts:22-37`) y
 * NO traen `code`: el codigo va en el ultimo segmento de `type`. Sin esto,
 * `err.code === 'email_not_verified'` seria falso para esos errores.
 */
function machineCode(error: ApiError): string | undefined {
  if (typeof error.code === 'string') {
    return error.code;
  }
  if (typeof error.type === 'string' && error.type.startsWith('http')) {
    const last = error.type.split('/').pop();
    if (last) {
      return last.replace(/-/g, '_');
    }
  }
  return undefined;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    let error: ApiError;
    try {
      error = await response.json();
    } catch {
      error = { detail: 'Error de red', status: response.status };
    }

    const requestError = new Error(
      error.detail || `HTTP ${response.status}`,
    ) as Error & { status?: number; code?: string; field?: ModelErrorField; meta?: { agents?: number } };

    requestError.status = response.status;
    const code = machineCode(error);
    if (code) {
      requestError.code = code;
    }
    if (isModelErrorField(error.field)) {
      requestError.field = error.field;
    }
    if (error.meta) {
      requestError.meta = error.meta;
    }

    throw requestError;
  }

  // 204 No Content / 205 Reset Content no tienen body
  if (response.status === 204 || response.status === 205) {
    return null as T;
  }

  return response.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  request: <T>(path: string, init?: RequestInit) => request<T>(path, init),
};
