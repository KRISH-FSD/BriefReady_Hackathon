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
