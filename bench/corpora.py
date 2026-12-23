"""Offline audit. Never copy raw datasets into the frontend or logs."""
import collections as co
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1] / "DATASETS"


def sheet(name):
    yield from workbook(ROOT / "Datasets" / (name + ".xlsx"))


def workbook(path):
    with zipfile.ZipFile(path) as z:
        strings = ["".join(s.itertext()) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        rows = ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall(".//{*}row")
        for row in rows:
            values = {}
            for cell in row.findall("{*}c"):
                value = cell.findtext("{*}v")
                if value:
                    key = re.sub("[0-9]", "", cell.get("r"))
                    values[key] = strings[int(value)] if cell.get("t") == "s" else value
            if values:
                yield values


def pure():
    for file in sorted((ROOT / "XMLZIPFile").glob("*.xml")):
        for el in ET.parse(file).iter("{req_document.xsd}req"):
            yield " ".join(" ".join(el.itertext()).split())


def sentences(split):
    path = ROOT / "UD_English-EWT-master" / ("en_ewt-ud-" + split + ".conllu")
    for block in path.read_text(encoding="utf8").strip().split("\n\n"):
        yield [r.split("\t") for r in block.splitlines() if r.split("\t")[0].isdigit()]


if __name__ == "__main__":
    for name, size in zip(["SmellyWordsDictionary","DS1","DS2","DS3","DS4"],[1000,985,1092,1522,1153]):
        header,*rows = sheet(name)
        assert len(rows) == size
        print(name,len(rows),list(header.values()))
        if name.startswith("Smelly"):
            print({k:sum(r.get(k)=="T" for r in rows) for k in "CDEFGH"})
        else:
            assert all(r.get("A") for r in rows)
    for split in ("train","dev","test"):
        data=list(sentences(split))
        print(split,len(data),co.Counter(w[7] for sent in data for w in sent).most_common(10))
    print("PURE",len(list(pure())),len(set(pure())))
