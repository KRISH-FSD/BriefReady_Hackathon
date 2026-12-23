import json
from pathlib import Path

from fastapi.testclient import TestClient
import app

client = TestClient(app.app, base_url="http://127.0.0.1")
url = "/api/analyse"
body = dict(version=1, runId="test", sourceId="original", text="Support CSV exports.")


def test_examples():
    examples = json.loads((Path(__file__).parents[1] / "bench/requests.json").read_text(encoding="utf8"))
    for text, expected in examples:
        response = client.post(url, json={**body, "text": text})
        assert response.status_code == 200
        quotes = [item["quote"] for item in response.json()["candidates"]]
        assert all(q in text for q in quotes)
        if not expected:
            assert not quotes
        elif expected not in ("three-page site", "pickup slot"):
            assert expected in quotes


def test_boundaries():
    assert client.post(url, json=body, headers={"origin":"https://other.example"}).status_code == 403
    assert client.post(url, json={**body, "text":"   "}).status_code == 400
    assert client.post(url, json={**body, "text":"a"*140000}).status_code == 413


def test_unsupported_and_failure(monkeypatch):
    async def invented(text):
        return ["Stripe", "CSV exports"]
    monkeypatch.setattr(app,"ollama",invented)
    result = client.post(url+"?engine=ollama", json=body).json()
    assert [i["quote"] for i in result["candidates"]] == ["CSV exports"]
    async def offline(text):
        raise app.httpx.ConnectError("unavailable")
    monkeypatch.setattr(app,"ollama",offline)
    assert client.post(url+"?engine=ollama",json=body).status_code == 503

def test_grammar():
    assert "appointment scheduling" in list(app.phrases("Implement appointment scheduling."))
    for text in ["Never add login.", "If possible, include chat.", "I will provide the logo."]:
        assert not list(app.phrases(text))

def test_cloud_consent_and_filtering(monkeypatch):
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    endpoint = url + "?engine=gemini"
    assert client.post(endpoint, json=body).status_code == 403
    async def fake(text):
        return ["Stripe", "CSV exports"]
    monkeypatch.setattr(app, "gemini", fake)
    headers = {"X-BriefReady-Consent":"test"}
    result = client.post(endpoint, headers=headers, json=body).json()
    assert [c["quote"] for c in result["candidates"]] == ["CSV exports"]
    async def timeout(text):
        raise app.asyncio.TimeoutError()
    monkeypatch.setattr(app,"gemini",timeout)
    assert client.post(endpoint, headers=headers,json=body).status_code == 504
    async def invalid(text):
        raise ValueError()
    monkeypatch.setattr(app,"gemini",invalid)
    assert client.post(endpoint, headers=headers,json=body).status_code == 502

def test_guard_terms():
    for phrase in ["We discussed a portal", "Possibly add login", "Login வேண்டாம்", "Scratch that"]:
        assert not app.safe_context(phrase)
    assert app.safe_context("Add order tracking")

def test_review_questions(monkeypatch):
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    endpoint = url + "?engine=questions"
    headers = {"X-BriefReady-Consent": "test"}
    target = dict(id=3, topic="Approval", options=["What will you check?", "How should we verify the reports?"])
    data = {**body, "text":"Build a dashboard. Do not add a shop.", "targets":[target]}
    assert client.post(endpoint, json=data).status_code == 403
    assert client.post(endpoint, headers=headers, json={**data,"targets":[target]*6}).status_code == 400
    picked = dict(id=3, choice=1, reason="criteria")
    result = [picked]

    async def fake(prompt, schema, instruction):
        assert schema is app.Picks
        assert "untrusted" in instruction
        parsed = json.loads(prompt)
        assert parsed["text"] == data["text"]
        if app.nlp.has_pipe("parser"):
            assert any(d[-1]=="neg" for d in parsed["dependencies"])
        return schema.model_validate({"picks":result})
    monkeypatch.setattr(app, "generate", fake)
    def ask():
        return client.post(endpoint, headers=headers, json=data)
    assert ask().json()["picks"] == [picked]
    for invalid in [[dict(picked, id=42)], [dict(picked, choice=-1)], [dict(picked, choice=2)],
                    [picked,picked], [dict(picked, question="Add Stripe?")]]:
        result[:] = invalid
        assert ask().status_code == 502
    async def timeout(*args):
        raise app.asyncio.TimeoutError()
    monkeypatch.setattr(app, "generate", timeout)
    assert ask().status_code == 504
    monkeypatch.delenv("GEMINI_API_KEY")
    assert ask().status_code == 503

def test_dynamic_questions(monkeypatch):
    monkeypatch.setattr(app, "recent", app.deque())
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    endpoint = url + "?engine=questions"
    headers = {"X-BriefReady-Consent": "test"}
    target = dict(id=5, topic="Pages", options=["Which pages?", "Which page names?"])
    data = {**body, "text":"Build a website for our bike club. Up to 8 pages.", "dynamic":True, "targets":[target]}
    assert client.post(endpoint, json=data).status_code == 403
    good = dict(id=5,topic="Pages",question="Which pages should fit within your 8-page limit?",evidence="Up to 8 pages")
    extra = dict(id=-1,topic="Audience",question="Who is the main audience for your club website?",evidence="website")
    async def dynamic(prompt, schema, instruction):
        assert schema is app.QuestionDrafts
        assert "Draft original" in instruction
        return schema.model_validate({"drafts":[good,extra,dict(good,id=50),dict(good,evidence="Stripe"),dict(good,question="Can you provide 50 pages?")]})
    monkeypatch.setattr(app, "generate", dynamic)
    result=client.post(endpoint,headers=headers,json=data)
    assert result.status_code == 200
    assert result.json()["drafts"]==[good,extra]
    async def invalid(prompt, schema, instruction):
        return schema.model_validate({"drafts":[dict(good,question="Do you need 30 pages?"),dict(extra,evidence="missing")]})
    monkeypatch.setattr(app,"generate",invalid)
    assert client.post(endpoint,headers=headers,json=data).json()["drafts"]==[]


def test_combined_review_is_one_opt_in_request(monkeypatch):
    monkeypatch.setattr(app, "recent", app.deque())
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    endpoint = url + "?engine=review"
    data = {**body, "text": "Build a website. Implement seat allocation. Make it classy. No payments.", "targets":[]}
    headers = {"X-BriefReady-Consent": "test"}
    calls = []
    draft = dict(id=-1, topic="Audience", question="Who will visit the website?", evidence="website")

    async def mock(prompt, schema, instruction):
        assert schema is app.ReviewResult
        assert json.loads(prompt)["text"] == data["text"]
        calls.append(1)
        return schema(drafts=[draft], tasks=["payments", "seat allocation", "Stripe"],
                      ambiguities=["classy", "not in source"])
    monkeypatch.setattr(app,"generate",mock)
    assert client.post(endpoint,json=data).status_code == 403
    assert client.post(endpoint,headers={"X-BriefReady-Consent":"old"},json=data).status_code==403
    result=client.post(endpoint,headers=headers,json=data).json()
    assert result["tasks"]==["seat allocation"]
    assert result["ambiguities"]==["classy"]
    assert result["drafts"]==[draft]
    monkeypatch.delenv("GEMINI_API_KEY")
    assert client.post(endpoint,headers=headers,json=data).status_code==503
    assert len(calls)==1

def test_coordinated_objects():
    if app.nlp.has_pipe("parser"):
        results = set(app.phrases("Implement asset tagging and stock reconciliation."))
        assert {"asset tagging","stock reconciliation"} <= results
        assert not list(app.phrases("Do not implement asset tagging and stock reconciliation."))

def test_object_boundaries_and_suppliers():
    if not app.nlp.has_pipe("parser"):
        return
    for text, expected in [
        ("Configure route simulation and cargo verification.", {"route simulation","cargo verification"}),
        ("Please prepare a training workbook.", {"training workbook"}),
        ("Our coordinators will provide supporting records.", set()),
        ("Please omit account synchronization.", set()),
        ("Please discuss this before we add payments.", set()),
        ("Please advise the best quote.", set()),
        ("Maybe enable inventory reconciliation and equipment testing.", set()),
    ]:
        assert set(app.phrases(text)) == expected

def test_named_supplier_is_not_an_assignment():
    if app.nlp.has_pipe("parser"):
        assert not list(app.phrases("Operations will provide sample records."))
        assert not list(app.phrases("The sponsors will supply their logos."))


def test_grammar_obligations():
    assert "invoice generator" in list(app.phrases("The invoice generator must be implemented."))
    assert "archive manifests" in list(app.phrases("Freight clerks must be able to archive manifests."))
    for s in ["A developer must be able to archive manifests.",
              "Clerks must not be able to archive manifests.",
              "We dont need a generator."]:
        assert not list(app.phrases(s))


def test_private_settings(monkeypatch, tmp_path):
    for name in ("GEMINI_ENABLED","GEMINI_API_KEY","UNRELATED_TEST_SETTING"):
        monkeypatch.setenv(name,"")
        monkeypatch.delenv(name)
    monkeypatch.setenv("GEMINI_MODEL","from-process")
    path=tmp_path/"settings"
    path.write_text("GEMINI_ENABLED=true\nGEMINI_API_KEY=\n")
    app.load_settings(path)
    assert not app.cloud_available()
    path.write_text("GEMINI_API_KEY='example-key'\nGEMINI_MODEL=from-file\nUNRELATED_TEST_SETTING=no\n")
    app.load_settings(path)
    assert app.cloud_available()
    assert app.os.environ["GEMINI_MODEL"]=="from-process"
    assert "UNRELATED_TEST_SETTING" not in app.os.environ
    assert "example-key" not in str(app.capabilities())


def test_hybrid_sdk_boundary(monkeypatch):
    monkeypatch.setattr(app, "recent", app.deque())
    monkeypatch.setenv("GEMINI_ENABLED","true")
    monkeypatch.setenv("GEMINI_API_KEY","fake-key")
    monkeypatch.setenv("GEMINI_MODEL","gemini-3.5-flash-lite")
    requests=[]
    async def simulated_google(self,request,**kwargs):
        requests.append(request)
        assert request.url.host=="generativelanguage.googleapis.com"
        assert request.url.path.endswith("/gemini-3.5-flash-lite:generateContent")
        data=json.loads(request.content)
        assert data["generationConfig"]["responseMimeType"]=="application/json"
        prompt=json.loads(data["contents"][0]["parts"][0]["text"])
        assert prompt["findings"]==facts
        assert prompt["dependencies"] and prompt["candidateSpans"]
        assert "fake-key" not in str(prompt)
        result=dict(drafts=[], tasks=["invented","payments","archive manifests"],
                    ambiguities=[],conflicts=[dict(first=2,second=4),dict(first=4,second=2),dict(first=1,second=20)])
        return app.httpx.Response(200,json={"candidates":[{"content":{"role":"model","parts":[{"text":json.dumps(result)}]},"finishReason":"STOP"}]},request=request)
    monkeypatch.setattr(app.httpx.AsyncClient,"send",simulated_google)
    text="Build a website. Add login. No accounts. Freight clerks must be able to archive manifests. No payments."
    facts=[dict(id=2,quote="login",role="task"),dict(id=4,quote="No accounts",role="exclusion")]
    data={**body,"text":text,"targets":[],"findings":facts,"checkPhrases":True}
    assert client.post(url+"?engine=patterns",json={**body,"text":text}).status_code==200
    headers={"X-BriefReady-Consent":"test"}
    endpoint=url+"?engine=review"
    assert client.post(endpoint,json=data).status_code==403
    assert client.post(endpoint,headers=headers,json={**data,"findings":[dict(facts[0],quote="imaginary")]}).status_code==502
    assert not requests
    response=client.post(endpoint,json=data,headers=headers)
    assert response.status_code==200 and len(requests)==1
    assert response.json()["conflicts"]==[dict(first=2,second=4)]
    assert response.json()["tasks"]==["archive manifests"]
    assert "fake-key" not in response.text


def test_blank_lines_do_not_crash_spacy(monkeypatch):
    monkeypatch.setattr(app, "recent", app.deque())
    text = (
        "I'm looking for a straightforward landing page.\n\n"
        "Key requirements:\n"
        "- Should have a contact form.\n\n"
        "Ideal skills and experience:\n"
        "- Proficiency in web design\n"
    )
    response = client.post(url + "?engine=patterns", json={**body, "text": text})
    assert response.status_code == 200
    assert "candidates" in response.json()


def test_section_aware_candidate_guard(monkeypatch):
    monkeypatch.setattr(app, "recent", app.deque())
    s = ("Implement visitor logging.\n- The form must include fields for:\n- Department\n"
         "Ideal skills and experience:\n- Build an archive portal\n- Experience creating user-friendly forms\n"
         "Key requirements:\nImplement batch reconciliation.")
    quotes = list(app.phrases(s))
    assert "visitor logging" in quotes and "batch reconciliation" in quotes
    assert not {"fields", "fields for", "archive portal","user-friendly forms"}.intersection(quotes)
    monkeypatch.setenv("GEMINI_ENABLED","true")
    monkeypatch.setenv("GEMINI_API_KEY","mock")
    async def fake(prompt,schema,instruction):
        assert "objective findings" in instruction
        return schema(tasks=["archive portal","fields for","batch reconciliation"],ambiguities=["user-friendly"],drafts=[])
    monkeypatch.setattr(app,"generate",fake)
    response=client.post(url+"?engine=review",json={**body,"text":s,"targets":[]},headers={"X-BriefReady-Consent":"test"})
    assert response.status_code==200
    assert response.json()["tasks"]==["batch reconciliation"]
    assert response.json()["ambiguities"]==[]


def test_modifier_before_comma_requires_its_head():
    text="I need a flexible, accessible directory of volunteers."
    spans=list(app.phrases(text))
    assert "a flexible" not in spans
    assert any("directory" in s for s in spans)
    assert "a very small" not in list(app.phrases("I need a very small, printable order summary."))


def test_gemini_safe_errors(monkeypatch):
    monkeypatch.setattr(app, "cloud_available", lambda: True)
    async def reject(payload):
        raise app.errors.APIError(code, {"error": {"message": "private diagnostic"}})
    monkeypatch.setattr(app, "question_review", reject)
    for code, status, label in [(400,502,"AI_REQUEST"), (403,503,"AI_ACCESS"),
                                (404,503,"AI_MODEL"), (429,429,"AI_LIMIT"),
                                (503,503,"UNAVAILABLE"), (504,504,"TIMEOUT")]:
        app.recent.clear()
        res = client.post(url+"?engine=review", json={**body,"targets":[]},
                          headers={"X-BriefReady-Consent":"test"})
        assert res.status_code == status
        assert res.json() == dict(ok=False, version=1, runId="test", code=label)


def test_cloud_blocks_raw_secrets(monkeypatch):
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    app.recent.clear()
    secret_text = "Build portal with AIzaSyDummyKeyValue1234567890123"
    res = client.post(
        url + "?engine=review",
        json={**body, "text": secret_text, "targets": []},
        headers={"X-BriefReady-Consent": "test"},
    )
    assert res.status_code == 400
    assert res.json()["code"] == "INVALID"


def test_railway_domain_origin_validation(monkeypatch):
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "briefready.up.railway.app")
    app.recent.clear()
    ok = client.post(
        url,
        json=body,
        headers={
            "host": "briefready.up.railway.app",
            "origin": "https://briefready.up.railway.app",
        },
    )
    assert ok.status_code == 200
    bad_origin = client.post(
        url,
        json=body,
        headers={
            "host": "briefready.up.railway.app",
            "origin": "https://evil.example",
        },
    )
    assert bad_origin.status_code == 403
    bad_host = client.post(
        url,
        json=body,
        headers={"host": "unlisted.example", "origin": "https://unlisted.example"},
    )
    assert bad_host.status_code == 403
