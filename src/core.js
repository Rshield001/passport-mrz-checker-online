// MRZ parsing and ICAO 9303 check digits (TD1, TD2, TD3). No dependencies.
const WEIGHTS = [7, 3, 1];

function value(ch) {
  if (ch === "<") return 0;
  if (ch >= "0" && ch <= "9") return ch.charCodeAt(0) - 48;
  if (ch >= "A" && ch <= "Z") return ch.charCodeAt(0) - 55;
  return null;
}

/** ICAO 9303 check digit (0-9) for a string of digits, capitals and '<'. null if a character is not allowed. */
export function checkDigit(text) {
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    const v = value(text[i]);
    if (v === null) return null;
    total += v * WEIGHTS[i % 3];
  }
  return total % 10;
}

function ok(val, digit) {
  if (digit === "<" && /^<*$/.test(val)) return true;
  if (!/^[0-9]$/.test(digit)) return false;
  return checkDigit(val) === Number(digit);
}

const clean = (f) => f.replace(/<+$/, "").replace(/</g, " ").trim();

function iso(yymmdd, kind, refYear) {
  if (!/^[0-9]{6}$/.test(yymmdd)) return null;
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4));
  const year = kind === "birth" ? (yy > refYear % 100 ? 1900 + yy : 2000 + yy) : 2000 + yy;
  const d = new Date(Date.UTC(year, mm - 1, dd));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return null;
  return `${String(year).padStart(4, "0")}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function names(field) {
  const i = field.indexOf("<<");
  if (i < 0) return [clean(field), ""];
  return [clean(field.slice(0, i)), clean(field.slice(i + 2))];
}

const sexOf = (c) => (c === "M" || c === "F" ? c : "X");

/** Parse an MRZ block. Returns the fields, the individual check results and a list of errors. */
export function parseMrz(text, refYear = null) {
  refYear = refYear || new Date().getUTCFullYear();
  const lines = text.trim().split(/\r?\n/).map((l) => l.replace(/ /g, "").toUpperCase()).filter((l) => l.length);
  const sizes = lines.map((l) => l.length).join(",");
  let fmt;
  if (sizes === "30,30,30") fmt = "TD1";
  else if (sizes === "36,36") fmt = "TD2";
  else if (sizes === "44,44") fmt = "TD3";
  else return { format: null, valid: false, errors: [`unrecognised layout, line lengths are [${lines.map((l) => l.length).join(", ")}]`] };

  const errors = [];
  let docNo, nat, dob, sex, exp, optional, surname, given, checks, l1;
  if (fmt === "TD1") {
    const [a, b, c] = lines;
    l1 = a;
    docNo = a.slice(5, 14);
    optional = (a.slice(15, 30) + b.slice(18, 29)).replace(/^<+|<+$/g, "");
    dob = b.slice(0, 6);
    sex = b[7];
    exp = b.slice(8, 14);
    nat = b.slice(15, 18);
    [surname, given] = names(c);
    const composite = a.slice(5, 30) + b.slice(0, 7) + b.slice(8, 15) + b.slice(18, 29);
    checks = { document_number: ok(docNo, a[14]), birth_date: ok(dob, b[6]), expiry_date: ok(exp, b[14]), composite: ok(composite, b[29]) };
  } else {
    const [a, b] = lines;
    l1 = a;
    docNo = b.slice(0, 9);
    nat = b.slice(10, 13);
    dob = b.slice(13, 19);
    sex = b[20];
    exp = b.slice(21, 27);
    [surname, given] = names(a.slice(5));
    if (fmt === "TD3") {
      optional = b.slice(28, 42).replace(/^<+|<+$/g, "");
      const composite = b.slice(0, 10) + b.slice(13, 20) + b.slice(21, 43);
      checks = { document_number: ok(docNo, b[9]), birth_date: ok(dob, b[19]), expiry_date: ok(exp, b[27]), optional_data: ok(b.slice(28, 42), b[42]), composite: ok(composite, b[43]) };
    } else {
      optional = b.slice(28, 35).replace(/^<+|<+$/g, "");
      const composite = b.slice(0, 10) + b.slice(13, 20) + b.slice(21, 35);
      checks = { document_number: ok(docNo, b[9]), birth_date: ok(dob, b[19]), expiry_date: ok(exp, b[27]), composite: ok(composite, b[35]) };
    }
  }
  const birth = iso(dob, "birth", refYear);
  const expiry = iso(exp, "expiry", refYear);
  for (const [name, good] of Object.entries(checks)) if (!good) errors.push("check digit failed: " + name);
  if (birth === null) errors.push("date of birth is not a valid date");
  if (expiry === null) errors.push("expiry date is not a valid date");
  return {
    format: fmt,
    valid: errors.length === 0,
    document_type: clean(l1.slice(0, 2)),
    issuing_country: l1.slice(2, 5).replace(/</g, ""),
    surname,
    given_names: given,
    document_number: docNo.replace(/<+$/, ""),
    nationality: nat.replace(/</g, ""),
    birth_date: birth,
    sex: sexOf(sex),
    expiry_date: expiry,
    optional_data: optional,
    checks,
    errors,
  };
}
