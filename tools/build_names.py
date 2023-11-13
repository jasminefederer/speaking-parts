"""
builds the first-name list the extension uses when an article doesn't
gender someone itself. (it's always the second choice. the text comes first.)

where the data comes from:
  the us social security administration publishes every first name given to
  5 or more babies a year, since 1880, with how many were registered as
  boys and girls. it's public domain.

  download "national data" by hand from
  https://www.ssa.gov/oact/babynames/limits.html
  it can be the zip, or the folder after it's been unzipped.

how to run it:
  python3 tools/build_names.py names          (a folder)
  python3 tools/build_names.py names.zip      (a zip)

what it does, step by step:
  1. opens the folder (or zip) and reads one file per year (yob1990.txt, yob1991.txt...)
     each line looks like:  Priya,F,312
  2. adds up, for every name, how many babies were registered F and M
     (only from 1940 on, so the list matches people likely to be in the news)
  3. keeps a name as "woman" if at least 95% were registered F,
     "man" if at least 95% were registered M, and "ambiguous" otherwise
     (sam, jordan, alex...). rare names (fewer than 200 babies) are skipped.
  4. writes data/names.js, which the extension loads.

the limits, said plainly:
  - it's american data, so it's better at some names than others.
  - registered sex at birth isn't gender. that's exactly why the extension
    draws these guesses as dotted boxes and counts them separately.

only uses python's standard library, so there's nothing to install.
"""

import csv
import io
import json
import sys
import zipfile
from pathlib import Path

FROM_YEAR = 1940
MIN_BABIES = 200
SURE = 0.95


def main():
    if len(sys.argv) < 2:
        print("usage: python3 tools/build_names.py path/to/names  (folder or zip)")
        sys.exit(1)

    # 1 + 2. read every year and add up the counts
    totals = {}  # name -> {"F": count, "M": count}
    source = Path(sys.argv[1])

    def add_year(filename, f):
        # files are called yob1880.txt ... yob2025.txt
        year = int(filename[3:7])
        if year < FROM_YEAR:
            return
        for name, sex, count in csv.reader(io.TextIOWrapper(f, "utf-8")):
            name = name.lower()
            totals.setdefault(name, {"F": 0, "M": 0})
            totals[name][sex] += int(count)

    if source.is_dir():
        for path in sorted(source.glob("yob*.txt")):
            with open(path, "rb") as f:
                add_year(path.name, f)
    else:
        with zipfile.ZipFile(source) as z:
            for filename in z.namelist():
                base = Path(filename).name
                if base.startswith("yob") and base.endswith(".txt"):
                    with z.open(filename) as f:
                        add_year(base, f)

    # 3. sort each name into a list
    woman, man, ambiguous = [], [], []
    for name, c in totals.items():
        total = c["F"] + c["M"]
        if total < MIN_BABIES:
            continue
        share_f = c["F"] / total
        if share_f >= SURE:
            woman.append(name)
        elif share_f <= 1 - SURE:
            man.append(name)
        else:
            ambiguous.append(name)

    # 4. write it out as a small javascript file the extension can load
    data = {
        "source": "us social security administration, births %d onwards" % FROM_YEAR,
        "rule": "%d%%+ one way, at least %d babies" % (SURE * 100, MIN_BABIES),
        "woman": sorted(woman),
        "man": sorted(man),
        "ambiguous": sorted(ambiguous),
    }
    out = Path(__file__).resolve().parent.parent / "data" / "names.js"
    out.write_text(
        "// made by tools/build_names.py. don't edit by hand, run the script again.\n"
        "globalThis.SP_NAMES = " + json.dumps(data, separators=(",", ":")) + "\n"
    )
    print("woman: %d  man: %d  ambiguous: %d" % (len(woman), len(man), len(ambiguous)))
    print("wrote", out)


if __name__ == "__main__":
    main()
