from corpora import pure,sheet
import json,subprocess
seen=set()
rows=[]
for name in ("DS1","DS2","DS3","DS4"):
    h,*data=sheet(name)
    for r in data:
        key=" ".join(r["A"].lower().split())
        if key in seen:
            continue
        seen.add(key)
        cols="JFHI" if name=="DS4" else "CDEF"
        rows.append([name,r["A"],any(r.get(c,"-").strip("* -") for c in cols)])
texts=list(dict.fromkeys(pure()))
# Analyst-selected capability spans by position, first five unique requirements.
spans=[]
for text,(start,end) in zip(texts,[("detailed","material"),("log","requests"),("send","alerts"),("track","request"),("view","reports")]):
    spans.append(text[text.index(start):text.index(end,text.index(start))+len(end)])
subprocess.run(["node","bench/external.mjs"],input=json.dumps([rows,texts,spans]).encode(),check=True)
