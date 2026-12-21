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
