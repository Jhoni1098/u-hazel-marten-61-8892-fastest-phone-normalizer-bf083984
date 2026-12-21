// Fastest Phone Normalizer: one pass over the input bytes, no per-line strings.
// Reads the only file in /input (<id>.in), writes /output/<id>.out.
// Optional argv[2]/argv[3] override those directories for local testing.
const { readdirSync, readFileSync, writeFileSync } = require("node:fs");

const inDir = process.argv[2] || "/input";
const outDir = process.argv[3] || "/output";
let name = "";
for (const f of readdirSync(inDir)) if (f.endsWith(".in")) { name = f; break; }
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;

// Calling-code table: index is the code (1, 20..94, 212..972).
// Value = (trunk ? 4096 : 0) | lengthMask, where bit L of lengthMask
// is set when a national number of L digits is allowed.
const T = new Int16Array(1000);
T[1] = 1024; // none, 10
T[20] = T[60] = T[64] = T[82] = 5888; // trunk, 8/9/10
T[27] = T[31] = T[33] = T[40] = T[41] = T[61] = T[94] = 4608; // trunk, 9
T[212] = T[254] = T[380] = T[966] = 4608; // trunk, 9
T[30] = T[52] = 1024; // none, 10
T[32] = T[51] = T[66] = 4864; // trunk, 8/9
T[886] = T[971] = T[972] = 4864; // trunk, 8/9
T[34] = T[48] = T[56] = T[351] = T[420] = 512; // none, 9
T[39] = 4032; // none, 6..11 (Italy keeps a leading 0)
T[44] = T[81] = T[84] = T[92] = 5632; // trunk, 9/10
T[45] = T[47] = T[65] = T[852] = 256; // none, 8
T[46] = T[353] = 4992; // trunk, 7/8/9
T[49] = 8128; // trunk, 6..11
T[55] = T[86] = 7168; // trunk, 10/11
T[90] = T[91] = 5120; // trunk, 10
T[234] = 5376; // trunk, 8/10

let out = Buffer.allocUnsafe(n * 2 + 64);
let o = 0;
const dig = new Uint8Array(64); // digits of the current line

const INVALID = new Uint8Array([73, 78, 86, 65, 76, 73, 68, 10]); // "INVALID\n"
function invalid(): void {
  out.set(INVALID, o);
  o += 8;
}

// Is buf[p..e) a well-formed extension tail? Markers: x, ext, ext.,
// extension, # (letters any case), then blanks, 1-6 digits, blanks, end.
function extensionOk(p: number, e: number): boolean {
  const c = buf[p];
  if (c === 35) { // #
    p++;
  } else if ((c | 32) === 120) { // x
    p++;
  } else if ((c | 32) === 101) { // e... must be ext / ext. / extension
    if (p + 2 >= e || (buf[p + 1] | 32) !== 120 || (buf[p + 2] | 32) !== 116) return false;
    p += 3;
    if (p < e && buf[p] === 46) {
      p++; // ext.
    } else if (p + 5 < e &&
      (buf[p] | 32) === 101 && (buf[p + 1] | 32) === 110 &&
      (buf[p + 2] | 32) === 115 && (buf[p + 3] | 32) === 105 &&
      (buf[p + 4] | 32) === 111 && (buf[p + 5] | 32) === 110) {
      p += 6; // extension
    }
  } else {
    return false;
  }
  while (p < e && (buf[p] === 32 || buf[p] === 9)) p++;
  let cnt = 0;
  while (p < e && buf[p] >= 48 && buf[p] <= 57) { p++; cnt++; }
  if (cnt < 1 || cnt > 6) return false;
  while (p < e && (buf[p] === 32 || buf[p] === 9)) p++;
  return p === e;
}

let i = 0;
while (i < n) {
  // One line: [i, e), CR of a CRLF ending excluded.
  let e = buf.indexOf(10, i); // native scan for the line end
  if (e < 0) e = n;
  let end = e;
  if (end > i && buf[end - 1] === 13) end--;

  if (o + 24 > out.length) { // many empty lines: grow
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }

  // Steps 1-2: collect digits, note +, reject other characters.
  let nd = 0;
  let plus = false;
  let bad = false;
  for (let p = i; p < end; p++) {
    const c = buf[p];
    if (c >= 48 && c <= 57) {
      dig[nd++] = c - 48;
    } else if (c === 43) { // +
      if (plus || nd > 0) { bad = true; break; }
      plus = true;
    } else if (c === 32 || c === 45 || c === 40 || c === 41 || c === 46 || c === 47 || c === 9) {
      // noise: space tab - . / ( )
    } else if (c === 35 || (c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
      if (!extensionOk(p, end)) bad = true;
      break; // rest of the line is the extension tail
    } else {
      bad = true;
      break;
    }
  }

  if (bad || nd === 0) {
    invalid();
  } else {
    // Step 3: international prefix.
    let start = 0;
    let done = false;
    if (!plus && dig[0] === 0) {
      if (nd >= 2 && dig[1] === 0) start = 2;
      else if (nd >= 3 && dig[1] === 1 && dig[2] === 1) start = 3;
      else bad = true;
    } else if (!plus && nd === 10 && dig[0] >= 2) {
      // North American national number.
      out[o++] = 43; out[o++] = 49;
      for (let k = 0; k < 10; k++) out[o++] = dig[k] + 48;
      out[o++] = 10;
      done = true;
    }

    if (bad) {
      invalid();
    } else if (!done) {
      // Step 4: calling code (no code begins with another).
      const rem = nd - start;
      const d0 = dig[start];
      let codeLen = 0;
      let info = 0;
      if (rem >= 1 && d0 === 1) {
        codeLen = 1; info = T[1];
      } else if (rem >= 2 && d0 !== 0) { // codes never start with 0; T[044] would alias T[44]
        info = T[d0 * 10 + dig[start + 1]];
        if (info !== 0) {
          codeLen = 2;
        } else if (rem >= 3) {
          info = T[d0 * 100 + dig[start + 1] * 10 + dig[start + 2]];
          if (info !== 0) codeLen = 3;
        }
      }
      if (codeLen === 0) {
        invalid();
      } else {
        // Step 5: drop one trunk 0 where the table has one.
        let ns = start + codeLen;
        if ((info & 4096) !== 0 && ns < nd && dig[ns] === 0) ns++;
        // Step 6: national length and first digit.
        const nl = nd - ns;
        const isItaly = codeLen === 2 && d0 === 3 && dig[start + 1] === 9;
        if (nl > 11 || (info & (1 << nl)) === 0 ||
            (dig[ns] === 0 && !isItaly) ||
            (codeLen === 1 && dig[ns] < 2)) {
          invalid();
        } else {
          // Step 7: + code national
          out[o++] = 43;
          for (let k = start; k < start + codeLen; k++) out[o++] = dig[k] + 48;
          for (let k = ns; k < nd; k++) out[o++] = dig[k] + 48;
          out[o++] = 10;
        }
      }
    }
  }
  i = e + 1;
}

writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", out.subarray(0, o));
