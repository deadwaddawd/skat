// Laedt eine Datei der App und meldet die empfangenen Bytes.
export async function fetchFile(name, onBytes) {
  const r = await fetch(new URL(name, import.meta.url)); if (!r.ok) throw Error(name + ': ' + r.status)
  if (!onBytes || !r.body?.getReader) { const b = await r.arrayBuffer(); onBytes?.(b.byteLength); return b }
  const parts = [], rd = r.body.getReader(); let n = 0
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length) }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length }
  return all.buffer
}
