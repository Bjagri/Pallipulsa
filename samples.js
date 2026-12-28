// Les hljóðskrár og zip-pakka í vafranum og geymir þær í IndexedDB. Ekkert er sent út.
const Samples = (() => {
  const AUDIO = /\.(wav|aiff?|mp3|flac|ogg|m4a)$/i, MAX = 400 * 1048576;
  async function unzip(file) {
    const a = await file.arrayBuffer(), v = new DataView(a), dec = new TextDecoder(), out = [];
    let e = a.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('þetta er ekki gild zip-skrá');
    let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), total = 0;
    while (n-- > 0 && p + 46 <= a.byteLength && v.getUint32(p, true) === 0x02014b50) {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), skip = v.getUint16(p + 30, true) + v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(a, p + 46, nl)); p += 46 + nl + skip;
      if (!AUDIO.test(name) || /(^|\/)(__MACOSX|\._)/.test(name)) continue;
      if ((total += full) > MAX) throw new Error('pakkinn er stærri en 400 MB');
      const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Blob([new Uint8Array(a, s, size)]);
      if (method === 0) out.push([name, raw]);
      else if (method === 8) out.push([name, await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()]);
    }
    return out;
  }
  async function read(files) {
    const out = [];
    for (const f of files) if (/\.zip$/i.test(f.name)) out.push(...await unzip(f)); else if (AUDIO.test(f.name) || f.type.startsWith('audio/')) out.push([f.name, f]);
    return out;
  }
  let dbp; const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('palli-pulsa', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, fn) => { const t = (await db()).transaction('s', mode), r = fn(t.objectStore('s')); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); return r; };
  const save = async list => { try { await tx('readwrite', s => { for (const [k, b] of list) s.put(b, k); }); return true; } catch (e) { return false; } };
  const load = async () => { try { const [k, v] = await tx('readonly', s => [s.getAllKeys(), s.getAll()]); return k.result.map((n, i) => [n, v.result[i]]); } catch (e) { return []; } };
  const clear = async () => { try { await tx('readwrite', s => s.clear()); } catch (e) { } };
  let od; const decoder = () => od ||= new OfflineAudioContext(1, 1, 48000);
  return { read, save, load, clear, decoder };
})();
