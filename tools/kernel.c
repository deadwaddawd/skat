// Rechenkern fuer die Skat-KI. Bauen: tools/build-kernel.sh
// Gewichte liegen spaltenweise (eine Spalte je Eingang), Nullen werden uebersprungen.
#include <wasm_simd128.h>
// y += x * Spalte, fuer alle Eingaenge ungleich 0
__attribute__((export_name("addcols")))
void addcols(const float *x, int nIn, const float *W, float *y, int nOut) {
  int idx[1024], n = 0;
  for (int j = 0; j < nIn; j++) if (x[j] != 0.0f) idx[n++] = j;
  int k = 0;
  for (; k + 4 <= n; k += 4) {
    const float *a = W + (long)idx[k]*nOut, *b = W + (long)idx[k+1]*nOut, *c = W + (long)idx[k+2]*nOut, *d = W + (long)idx[k+3]*nOut;
    v128_t xa = wasm_f32x4_splat(x[idx[k]]), xb = wasm_f32x4_splat(x[idx[k+1]]), xc = wasm_f32x4_splat(x[idx[k+2]]), xd = wasm_f32x4_splat(x[idx[k+3]]);
    for (int i = 0; i < nOut; i += 4) {
      v128_t s = wasm_v128_load(y + i);
      s = wasm_f32x4_add(s, wasm_f32x4_mul(xa, wasm_v128_load(a + i)));
      s = wasm_f32x4_add(s, wasm_f32x4_mul(xb, wasm_v128_load(b + i)));
      s = wasm_f32x4_add(s, wasm_f32x4_mul(xc, wasm_v128_load(c + i)));
      s = wasm_f32x4_add(s, wasm_f32x4_mul(xd, wasm_v128_load(d + i)));
      wasm_v128_store(y + i, s);
    }
  }
  for (; k < n; k++) {
    const float *a = W + (long)idx[k]*nOut; v128_t xa = wasm_f32x4_splat(x[idx[k]]);
    for (int i = 0; i < nOut; i += 4) wasm_v128_store(y + i, wasm_f32x4_add(wasm_v128_load(y + i), wasm_f32x4_mul(xa, wasm_v128_load(a + i))));
  }
}
