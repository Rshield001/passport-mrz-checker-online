# Passport and ID card MRZ parser (runs in your browser)

Paste the two or three lines from the bottom of a passport or ID card and get the fields back, with every check digit verified.

## Install and run

Open `index.html` through any static server. ES modules do not load from `file://`, so from the repository folder:

```bash
cd passport-mrz-checker-online
python -m http.server 8000
# then open http://localhost:8000
```

Everything runs in the browser and nothing is uploaded. To host it, publish the repo with GitHub Pages (Settings, Pages, deploy from the main branch).

## Usage

The logic lives in `src/core.js` and has no DOM dependency, so you can import it into your own page or bundler too:

```js
import { parseMrz } from "./src/core.js";

const result = parseMrz(
  "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10",
  2026,
);
console.log(result);
```

## The rules it applies

- Detects the layout from the line count and length: TD1 (3 x 30, ID cards), TD2 (2 x 36) and TD3 (2 x 44, passports).
- Verifies the document number, date of birth, expiry date, optional data and composite check digits (weights 7-3-1).
- Turns YYMMDD into ISO dates. A birth year that would land in the future is read as 19xx, expiry dates are always 20xx.
- Splits the name field at the double filler and turns single fillers into spaces.

## Known limits

- Long document numbers that spill into the optional field on TD1 cards are not unfolded.
- Passing the check digits only means the text is self-consistent. It does not prove the document is real, so pair it with a forensic check or an ID document SDK.
- MRV visa layouts are not handled.

## Checking it works

Run `node --test`. The cases in `test/cases.json` come from published examples where those exist and from hand-checked values otherwise.

## Beyond this repo

If you need more than the MRZ, FaceOnLive's ID document recognition SDK reads the MRZ, barcodes, QR codes and printed fields from an ID image and checks document authenticity, fully on-premise.

[FaceOnLive](https://faceonlive.com) · [GitHub](https://github.com/FaceOnLive)

## License

MIT, see [LICENSE](LICENSE).
