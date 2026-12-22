"""Run with the backend interpreter from repository root. All inputs synthetic."""
import json, subprocess, tempfile, sys
from pathlib import Path

challenge = "--generalization" in sys.argv
revision = "8495200" if challenge else "2c62ee2"
if len(sys.argv)==1 or sys.argv[1]=="--generalization":
    with tempfile.TemporaryDirectory() as tmp:
        for folder in ("backend","frontend/src"):
            for file in subprocess.check_output(["git","ls-tree","-r","--name-only",revision,folder],text=True).splitlines():
                if file.endswith((".ts",".json","app.py")):
                    dest=Path(tmp)/file
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    dest.write_bytes(subprocess.check_output(["git","show",revision+":"+file]))
        for root in [tmp,"."]:
            print("baseline" if root==tmp else "updated",flush=True)
            subprocess.run([sys.executable,__file__,root,*sys.argv[1:]],check=True)
    raise SystemExit

root=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(root/"backend"))
import app
from fastapi.testclient import TestClient
assert app.nlp.has_pipe("parser")
client=TestClient(app.app,base_url="http://127.0.0.1")
seen=json.loads(Path("bench/hybrid.json").read_text(encoding="utf8"))["final"]
fresh=json.loads(Path("bench/frozen.json").read_text(encoding="utf8"))
assert len(set(s for s,g in fresh+seen))==len(fresh+seen)
suites=[("seen",seen),("fresh",fresh)]
if challenge:
    challenge_cases=json.loads(Path("bench/generalization.json").read_text(encoding="utf8"))
    assert len({s for s,_ in seen+fresh+challenge_cases})==len(seen+fresh+challenge_cases)
    transfer=json.loads(Path("bench/transfer-check.json").read_text(encoding="utf8"))
    blind=json.loads(Path("bench/blind-check.json").read_text(encoding="utf8"))
    final=json.loads(Path("bench/unseen-check.json").read_text(encoding="utf8"))
    all_rows=seen+fresh+challenge_cases+transfer+blind+final
    assert len({s for s,_ in all_rows})==len(all_rows)
    suites=[("previous",seen),("diagnostic",fresh),("development",challenge_cases),("transfer",transfer),("blind",blind),("final",final)]
for label,tests in suites:
    app.recent.clear() # independent test clients, no live service
    batch=[]
    for i,(s,g) in enumerate(tests):
        assert all(t in s for t in g)
        res=client.post("/api/analyse?engine=patterns",json=dict(text=s,runId=str(i),version=1,sourceId="request"))
        assert res.status_code==200
        batch.append([s,g,res.json()])
    subprocess.run(["node","bench/score.mjs",root.as_uri(),label],input=json.dumps(batch).encode(),check=True)
