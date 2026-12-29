import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Last-line deduper: keep each distinct line at its last occurrence,
// output in order of last occurrences, byte-exact.
//
// One backward pass over the raw bytes with in-place compaction:
// kept lines are copied to their final position at the tail of the
// buffer as they are found, so there is no second output pass.
// Lines of up to 6 content bytes are identified exactly by packing
// their bytes into one number (no byte compare ever); 1-2 byte
// lines go through a direct bitmap. Longer lines use a sampled-word
// hash in the same open-addressing table, always confirmed by a
// full byte compare against the compacted copy, so distinct lines
// can never merge however the hash collides.
const name = readdirSync("/input")[0];
const buf = readFileSync("/input/" + name);
const n = buf.length;
const b = new Uint8Array(buf.buffer, buf.byteOffset, n);

let cap = 1024;
let estLines = 1;
{
  const sample = n < 16384 ? n : 16384;
  let lfs = 0;
  for (let i = 0; i < sample; i++) if (b[i] === 10) lfs++;
  if (lfs > 0) estLines = Math.ceil((n / sample) * lfs);
  while (cap * 2 < estLines && cap < 4194304) cap <<= 1;
}
let mask = cap - 1;
let keys = new Float64Array(cap);
let dests = new Int32Array(cap);
let lens = new Int32Array(cap);
let hashes = new Int32Array(cap);
let used = 0;
const seen1 = new Uint8Array(256);
const seen2 = new Uint8Array(65536);

function grow() {
  const ok = keys, od = dests, ol = lens, oh = hashes;
  cap <<= 1;
  mask = cap - 1;
  keys = new Float64Array(cap);
  dests = new Int32Array(cap);
  lens = new Int32Array(cap);
  hashes = new Int32Array(cap);
  for (let i = 0; i < ok.length; i++) {
    const k = ok[i];
    if (k === 0) continue;
    let j = oh[i] & mask;
    while (keys[j] !== 0) j = (j + 1) & mask;
    keys[j] = k;
    dests[j] = od[i];
    lens[j] = ol[i];
    hashes[j] = oh[i];
  }
}

let w = n;
let end = n;
while (end > 0) {
  let i = end - 2;
  while (i >= 0 && b[i] !== 10) i--;
  const start = i + 1;
  const len = end - start; // includes trailing LF
  const c = len - 1; // content bytes

  let dup = false;
  if (c === 2) {
    const idx = (b[start] << 8) | b[start + 1];
    if (seen2[idx]) dup = true;
    else seen2[idx] = 1;
  } else if (c === 1) {
    const idx = b[start];
    if (seen1[idx]) dup = true;
    else seen1[idx] = 1;
  } else if (c === 0) {
    let j = 2654435761 & mask;
    while (true) {
      const k = keys[j];
      if (k === 0) { keys[j] = 1; dests[j] = w - 1; lens[j] = 1; hashes[j] = 2654435761; used++; break; }
      if (k === 1) { dup = true; break; }
      j = (j + 1) & mask;
    }
  } else {
    let key: number;
    let exact = false;
    let h: number;
    if (c <= 6) {
      const lo = b[start] | (b[start + 1] << 8) | (b[start + 2] << 16) | ((c > 3 ? b[start + 3] : 0) << 24);
      const hi = (c > 4 ? b[start + 4] : 0) | ((c > 5 ? b[start + 5] : 0) << 8) | (c << 16);
      key = (lo >>> 0) + hi * 4294967296;
      h = Math.imul(lo ^ Math.imul(hi, 2246822519), 2654435761);
      exact = true;
    } else {
      h = Math.imul(len ^ 0x9e3779b9, 2654435761);
      h = Math.imul(h ^ (b[start] | (b[start + 1] << 8) | (b[start + 2] << 16) | (b[start + 3] << 24)), 2246822519);
      h = Math.imul(h ^ (b[end - 5] | (b[end - 4] << 8) | (b[end - 3] << 16) | (b[end - 2] << 24)), 3266489917);
      const m = start + (len >> 1);
      h = Math.imul(h ^ (b[m] | (b[m + 1] << 8) | (b[m + 2] << 16) | (b[m + 3] << 24)), 668265263);
      if (len >= 48) {
        const q = start + (len >> 2);
        h = Math.imul(h ^ (b[q] | (b[q + 1] << 8) | (b[q + 2] << 16) | (b[q + 3] << 24)), 374761393);
        const t = start + ((len * 3) >> 2);
        h = Math.imul(h ^ (b[t] | (b[t + 1] << 8) | (b[t + 2] << 16) | (b[t + 3] << 24)), 1274126177);
      }
      h ^= h >>> 16;
      key = 7 + ((h >>> 0) + 1) * 4294967296;
    }
    let j = h & mask;
    while (true) {
      const k = keys[j];
      if (k === 0) {
        keys[j] = key;
        dests[j] = w - len;
        lens[j] = len;
        hashes[j] = h;
        used++;
        break;
      }
      if (k === key) {
        if (exact) { dup = true; break; }
        const d = dests[j];
        // compacted copy has the same length only if bytes match;
        // compare content and require LF right after it
        if (lens[j] === len) {
          let eq = true;
          for (let t = 0; t < c; t++) {
            if (b[d + t] !== b[start + t]) { eq = false; break; }
          }
          if (eq) { dup = true; break; }
        }
      }
      j = (j + 1) & mask;
    }
    if (used * 4 > cap * 3) grow();
  }

  if (!dup) {
    w -= len;
    if (w !== start) {
      if (len <= 24) {
        for (let t = len - 1; t >= 0; t--) b[w + t] = b[start + t];
      } else {
        buf.copyWithin(w, start, end);
      }
    }
  }
  end = start;
}

writeFileSync("/output/" + name.replace(/\.in$/, ".out"), buf.subarray(w, n));
