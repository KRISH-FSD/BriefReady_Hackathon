"""Run against a freshly built production UI and the real loopback parser."""
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path
import uvicorn

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
from app import app, nlp

assert nlp.has_pipe("parser")
sock = socket.socket()
sock.bind(("127.0.0.1", 0))
server = uvicorn.Server(uvicorn.Config(app, access_log=False, log_level="error"))
thread = threading.Thread(target=server.run, kwargs={"sockets":[sock]}, daemon=True)
thread.start()
try:
    for _ in range(100):
        if server.started:
            break
        time.sleep(.05)
    assert server.started
    subprocess.run(["node","--input-type=module","-e",r'''
import {chromium} from 'playwright';
import assert from "node:assert/strict";
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
try {
  for (const width of [390,1300]) {
    const page = await browser.newPage({viewport:{width,height:810}});
    page.setDefaultTimeout(8000);
    const urls=[];
    page.on("request",q=>{if(q.method()==="POST")urls.push(q.url())});
    await page.goto(process.argv[1]);
    await page.getByLabel(/Check for missed tasks with spaCy/).waitFor();
    await page.locator("#request").fill("Build a portal. Freight clerks must be able to archive manifests. No payments.");
    const btn=name=>page.getByRole("button",{name,exact:true});
    await btn("Analyse request").click();
    await page.getByText(/Rules \+ spaCy/).waitFor();
    assert.equal(urls.length,1);
    assert.match(urls[0],/engine=patterns/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if(width<600) await btn("Source").click();
    await btn("Confirm as task").click();
    await btn("Brief").click();
    const value=await page.getByLabel("Checklist",{exact:true}).inputValue();
    assert.match(value,/archive manifests/);
    assert.doesNotMatch(value,/payments/i);
    console.log(width,"passed");
  }
} finally {
  await browser.close();
}
''',"http://127.0.0.1:"+str(sock.getsockname()[1])],cwd=root/"frontend",check=True)
finally:
    server.should_exit=True
    thread.join(timeout=3)
