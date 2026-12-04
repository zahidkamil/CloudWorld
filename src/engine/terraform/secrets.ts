type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Keys that commonly carry secrets even when Terraform did not mark them sensitive. */
const SECRET_KEY = /password|secret|token|private_key|access_key|credential|user_data/i;

/** True for an attribute or map key that looks like it holds a secret, e.g. `password` or `user_data`. */
export function isSecretKey(key: string): boolean {
  return SECRET_KEY.test(key);
}

/**
 * Removes values Terraform marked sensitive (`mask` mirrors the value's shape) and secret-looking keys.
 * Returns undefined when the whole value is sensitive.
 */
export function sanitize(value: unknown, mask: unknown): unknown {
  if (mask === true) return undefined;
  if (Array.isArray(value)) {
    const masks = Array.isArray(mask) ? mask : [];
    return value.map((item, i) => sanitize(item, masks[i])).filter((v) => v !== undefined);
  }
  if (isRec(value)) {
    const masks = isRec(mask) ? mask : {};
    const out: Rec = {};
    for (const [key, item] of Object.entries(value)) {
      if (isSecretKey(key)) continue;
      const clean = sanitize(item, masks[key]);
      if (clean !== undefined) out[key] = clean;
    }
    return out;
  }
  return value;
}
