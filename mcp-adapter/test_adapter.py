import base64
import copy
import json
import time
from pathlib import Path

import httpx
import pytest
from starlette.testclient import TestClient

from contract import compile_contract
from server import create_app
from slides_api import SlidesAPI

SPEC = json.loads(Path(__file__).with_name("openapi.json").read_text())
ORIGIN = "https://slides.test"
SECRET = "personal-token-" + "a" * 32
HEADERS = {"Authorization": f"Bearer {SECRET}", "Accept": "application/json, text/event-stream"}


def client(handler, upload_origins=(), **kwargs):
    api = SlidesAPI(ORIGIN, "author@example.test", "payload-password", transport=httpx.MockTransport(handler),
                    upload_origins=upload_origins)
    return TestClient(create_app(SPEC, api, ingress_token=SECRET, **kwargs), base_url="https://localhost")


def rpc(client, method, params=None, headers=None):
    message = {"jsonrpc": "2.0", "id": 1, "method": method}
    if params is not None:
        message["params"] = params
    return client.post("/mcp", headers=HEADERS if headers is None else headers, json=message)


def invoke(client, name, **arguments):
    response = rpc(client, "tools/call", {"name": name, "arguments": arguments})
    assert response.status_code == 200, response.text
    return response.json()["result"]


def login(index, ttl=600):
    return httpx.Response(200, json={"token": f"jwt.session{index}.sig", "exp": int(time.time()) + ttl},
                          headers={"set-cookie": "payload-token=do-not-forward; Path=/"})


def unexpected(request):
    pytest.fail(f"Unexpected upstream request: {request.method} {request.url.path}")


@pytest.mark.parametrize("writes", [False, True])
def test_stdio_catalog_and_missing_identity(monkeypatch, writes):
    import asyncio
    from fastmcp import Client
    from server import stdio_server

    monkeypatch.setenv("SLIDES_API_URL", ORIGIN)
    monkeypatch.setenv("SLIDES_ENABLE_WRITES", str(int(writes)))
    monkeypatch.delenv("SLIDES_EMAIL", raising=False)
    monkeypatch.delenv("SLIDES_PASSWORD_FILE", raising=False)

    async def check():
        async with Client(stdio_server()) as session:
            tools = await session.list_tools()
            assert {t.name for t in tools} == {op.name for op in compile_contract(SPEC) if writes or not op.write}
            refusal = await session.call_tool("list_decks", {}, raise_on_error=False)
            assert refusal.is_error and "SLIDES_EMAIL" in str(refusal.content)

    asyncio.run(check())


def test_http_ingress_and_generated_catalog():
    with client(unexpected, allowed_host="mcp.example.test") as app:
        assert rpc(app, "tools/list", headers={}).status_code == 401
        assert rpc(app, "tools/list", headers={**HEADERS, "Authorization": "Bearer jwt.session1.sig"}).status_code == 401
        assert rpc(app, "tools/list", headers={**HEADERS, "Host": "elsewhere.example.test"}).status_code == 421
        assert rpc(app, "tools/list", headers={**HEADERS, "Origin": "https://elsewhere.example.test"}).status_code == 403
        assert app.get("/mcp", headers=HEADERS).status_code == 405
        initialized = rpc(app, "initialize", {"protocolVersion": "2025-11-25", "capabilities": {},
                                               "clientInfo": {"name": "test", "version": "1"}})
        assert initialized.json()["result"]["serverInfo"]["name"] == "Slides"
        read_names = {tool["name"] for tool in rpc(app, "tools/list").json()["result"]["tools"]}
        assert read_names == {operation.name for operation in compile_contract(SPEC) if not operation.write}
        assert invoke(app, "update_deck", id=1, body={"title": "Blocked"})["isError"]
        assert rpc(app, "tools/list", headers={**HEADERS, "Host": "mcp.example.test"}).status_code == 200
    with client(unexpected, enable_writes=True) as app:
        tools = {tool["name"]: tool for tool in rpc(app, "tools/list").json()["result"]["tools"]}
        operations = {operation.name: operation for operation in compile_contract(SPEC)}
        assert tools.keys() == operations.keys()
        for name, operation in operations.items():
            assert tools[name]["inputSchema"] == operation.validator.schema
            assert tools[name]["annotations"]["readOnlyHint"] is not operation.write
        for item in SPEC["paths"].values():
            for operation in item.values():
                if body := operation.get("requestBody"):
                    media = next(iter(body["content"].values()))
                    name = operation["operationId"]
                    assert tools[name]["inputSchema"]["properties"]["body"] == media["schema"]
        slide = tools["manage_deck_slides"]["inputSchema"]["properties"]["body"]
        assert any("oneOf" in branch["properties"].get("slide", {}) for branch in slide["oneOf"])
        file = tools["upload_media"]["inputSchema"]["properties"]["body"]["properties"]["file"]
        assert sorted(key for branch in file["anyOf"] for key in branch["required"]) == [
            "base64", "filename", "filename", "url"]
        assert all(branch["additionalProperties"] is False for branch in file["anyOf"])


def test_get_reauth_uses_fixed_origin_and_native_projection():
    calls = []

    def handler(req):
        calls.append(req)
        assert str(req.url).startswith(ORIGIN + "/api/")
        assert "cookie" not in req.headers and "x-client-api-key" not in req.headers
        if req.url.path == "/api/users/login":
            assert "authorization" not in req.headers
            assert json.loads(req.content) == {"email": "author@example.test", "password": "payload-password"}
            return login(len(calls))
        assert req.headers["authorization"] == f"JWT jwt.session{1 if len(calls) == 2 else 3}.sig"
        assert req.url.params["limit"] == "20" and req.url.params["depth"] == "0"
        assert req.url.params["where[slug][equals]"] == "my-deck"
        assert req.url.params["select[title]"] == "true"
        if len(calls) == 2:
            return httpx.Response(401)
        return httpx.Response(200, json={"docs": [{"title": "Deck", "internal": "hidden"}], "totalDocs": 1, "other": "hidden"})

    with client(handler) as app:
        response = rpc(app, "tools/call", {"name": "list_decks", "arguments": {"slug": "my-deck"}},
                       headers={**HEADERS, "X-Client-Api-Key": "unused", "Cookie": "unused"})
        assert response.json()["result"]["structuredContent"] == {"docs": [{"title": "Deck"}], "totalDocs": 1}
        assert invoke(app, "list_decks", slug="my-deck")["structuredContent"]["totalDocs"] == 1
    assert len(calls) == 5


def test_expiring_jwt_is_refreshed_before_dispatch():
    calls = []

    def handler(req):
        calls.append(req.url.path)
        if req.url.path == "/api/users/login":
            return login(1, ttl=45)
        if req.url.path == "/api/users/refresh-token":
            assert req.headers["authorization"] == "JWT jwt.session1.sig"
            return httpx.Response(200, json={"refreshedToken": "jwt.refreshed.sig", "exp": int(time.time()) + 600})
        assert req.headers["authorization"] == ("JWT jwt.session1.sig" if len(calls) == 2 else "JWT jwt.refreshed.sig")
        return httpx.Response(200, json={"id": 1, "title": "Test"})

    with client(handler) as app:
        for _ in range(2):
            assert invoke(app, "get_deck", id=1)["structuredContent"]["title"] == "Test"
    assert calls == ["/api/users/login", "/api/presentations/1", "/api/users/refresh-token", "/api/presentations/1"]


@pytest.mark.parametrize("status", [401, 403, 503, None])
def test_mutation_never_replayed_after_dispatch(status):
    calls = []

    def handler(req):
        calls.append(req)
        if req.url.path == "/api/users/login":
            return login(1)
        assert req.method == "PATCH" and req.headers["authorization"] == "JWT jwt.session1.sig"
        assert json.loads(req.content) == {"title": "One"}
        if status is None:
            raise httpx.ReadTimeout("do not echo upstream secrets")
        return httpx.Response(status, json={"message": "do not echo upstream secrets"})

    with client(handler, enable_writes=True) as app:
        result = invoke(app, "update_deck", id=12, body={"title": "One"})
        assert result["isError"] and "upstream secrets" not in str(result)
    assert len(calls) == 2


def test_refusal_reason_is_returned_and_restart_is_named():
    replies = iter([
        httpx.Response(422, json={"error": "The following field is invalid: Corps", "code": "invalid_slide",
                                  "stack": "do not echo upstream secrets",
                                  "issues": [{"path": "slides.1.body", "secret": "do not echo upstream secrets",
                                              "message": "Le contenu est limit\u00e9 \u00e0 560 caract\u00e8res visibles (1383 actuellement)."}]}),
        httpx.Response(400, json={"errors": [{"message": "The following field is invalid: Titre", "data": {
            "errors": [{"path": "title", "message": "This field is required."}]}}]}),
        httpx.Response(400, json={"code": "invalid_request", "error": "Requ\u00eate invalide.", "issues": [
            {"path": ["slide", "title"], "message": "Too big"}]}),
        httpx.Response(422, text="<html>do not echo upstream secrets</html>"),
        httpx.Response(503, json={"error": "do not echo upstream secrets"}),
    ])

    def handler(req):
        return login(1) if req.url.path == "/api/users/login" else next(replies)

    with client(handler, enable_writes=True) as app:
        results = [str(invoke(app, "update_deck", id=12, body={"title": "One"})) for _ in range(5)]
    assert all("upstream secrets" not in result and "isError': True" in result for result in results)
    assert "code: invalid_slide" in results[0] and "slides.1.body: Le contenu est limit" in results[0]
    assert "560" in results[0] and "1383" in results[0]
    assert "title: This field is required." in results[1]
    assert "slide.title: Too big" in results[2] and "code: invalid_request" in results[2]
    assert results[3].count("HTTP 422") and " — " not in results[3]
    assert "restarting or unavailable" in results[4] and "send the same request again" in results[4]


def test_read_only_post_never_replayed():
    calls = []

    def handler(req):
        calls.append(req.url.path)
        return login(1) if req.url.path == "/api/users/login" else httpx.Response(401)

    with client(handler) as app:
        result = invoke(app, "preview_slide", body={"presentationId": 1, "block": {
            "blockType": "cover", "title": "Slide",
        }})
        assert result["isError"] and "401" in str(result)
    assert calls == ["/api/users/login", "/api/slide-preview"]


def test_nested_validation_unknown_args_and_remote_file_rejection():
    with client(unexpected, enable_writes=True) as app:
        for value in ("..", "1/2", "1%2f2", "https://other.test"):
            assert invoke(app, "get_deck", id=value)["isError"]
        assert invoke(app, "list_decks", limit=51)["isError"]
        assert invoke(app, "list_decks", depth=2)["isError"]
        assert invoke(app, "update_deck", id=1, body={"lastBuildStatus": "new"})["isError"]
        body = {"action": "insert", "deckId": 1, "index": 0, "expectedRevision": "a" * 64,
                "slide": {"blockType": "mermaid", "title": "missing source"}}
        assert invoke(app, "manage_deck_slides", body=body)["isError"]
        assert invoke(app, "upload_media", body={"_payload": {}, "file": {"url": "https://other.test"}})["isError"]
        assert invoke(app, "upload_media", body={"_payload": {}, "file": {"filename": "a.txt", "base64": "%%%="}})["isError"]


def test_valid_nested_mutation_and_multipart_upload():
    body = {"action": "insert", "deckId": 1, "index": 0, "expectedRevision": "a" * 64,
            "slide": {"blockType": "cover", "title": "Valid cover"}}

    def handler(req):
        if req.url.path == "/api/users/login":
            return login(1)
        if req.url.path == "/api/deck-slides":
            assert json.loads(req.content) == body
            assert not req.url.query
            return httpx.Response(200, json={"slideId": "abc123", "internal": "hidden"})
        assert req.url.path == "/api/media"
        content = req.read()
        assert req.headers["content-type"].startswith("multipart/form-data;")
        assert b'name="_payload"\r\n\r\n{"alt":"Sample"}' in content
        assert b'name="file"; filename="sample.txt"' in content and b"\x00abc" in content
        return httpx.Response(201, json={"doc": {"id": 3, "url": "/api/media/file/sample.txt", "secret": True}})

    with client(handler, enable_writes=True) as app:
        assert invoke(app, "manage_deck_slides", body=body)["structuredContent"] == {"slideId": "abc123"}
        result = invoke(app, "upload_media", body={"_payload": {"alt": "Sample"}, "file": {
            "filename": "sample.txt", "base64": base64.b64encode(b"\x00abc").decode(),
        }})
        assert result["structuredContent"] == {"doc": {"id": 3, "url": ORIGIN + "/api/media/file/sample.txt"}}


def test_upload_link_is_fetched_only_from_the_approved_file_store():
    store, calls = "https://files.test", []

    def handler(req):
        calls.append(str(req.url))
        if req.url.path == "/api/users/login":
            return login(1)
        if req.url.host == "signed.test":
            assert "authorization" not in req.headers and "x-amz-signature" in str(req.url).lower()
            return httpx.Response(200, content=b"\x89PNG-bytes")
        if req.url.host == "files.test":
            assert "authorization" not in req.headers and "cookie" not in req.headers
            if req.url.path == "/moved":
                return httpx.Response(302, headers={"location": ORIGIN + "/api/users/me"})
            if req.url.path == "/f/file_1":
                return httpx.Response(302, headers={"location": "https://signed.test/lobe/figure.png?X-Amz-Signature=abc"})
            if req.url.path == "/loop":
                return httpx.Response(302, headers={"location": store + "/loop"})
            return httpx.Response(200, content=b"" if req.url.path == "/empty" else b"\x89PNG-bytes")
        assert req.url.path == "/api/media" and b"\x89PNG-bytes" in req.read()
        assert b'filename="figure.png"' in req.content and b"image/png" in req.content
        return httpx.Response(201, json={"doc": {"id": 9, "filename": "figure.png"}})

    def upload(app, url, **extra):
        return invoke(app, "upload_media", body={"_payload": {"alt": "Figure"}, "file": {
            "filename": "figure.png", "contentType": "image/png", "url": url, **extra}})

    with client(handler, upload_origins=[store], enable_writes=True) as app:
        assert upload(app, store + "/lobe/figure.png?X-Amz-Signature=abc")["structuredContent"] == {
            "doc": {"id": 9, "filename": "figure.png"}}
        # A redirect to an origin that is not approved is refused, not followed.
        assert "approved for this connector" in str(upload(app, store + "/f/file_1"))
        assert not any("signed.test" in call for call in calls)
    with client(handler, upload_origins=[store, "https://signed.test"], enable_writes=True) as app:
        assert upload(app, store + "/f/file_1")["structuredContent"]["doc"]["id"] == 9
        assert "HTTP 302" in str(upload(app, store + "/loop"))
    calls.clear()
    with client(handler, upload_origins=[store], enable_writes=True) as app:
        sent = len(calls)
        for url in (ORIGIN + "/api/users/me", "http://files.test/a.png", "https://files.test.evil.test/a.png",
                    "https://user:pw@files.test/a.png", "https://169.254.169.254/latest", "file:///etc/passwd"):
            assert "approved for this connector" in str(upload(app, url))
        assert upload(app, store + "/a.png", base64="AAAA")["isError"]
        assert len(calls) == sent
        assert "approved for this connector" in str(upload(app, store + "/moved"))
        assert "empty file" in str(upload(app, store + "/empty"))
        assert not any("/api/users/me" in call for call in calls)
    with client(unexpected, enable_writes=True) as app:
        assert "does not accept upload links" in str(upload(app, store + "/lobe/figure.png"))


def test_reply_bounds_redirects_and_ingress_body_limit(monkeypatch):
    calls = []

    def handler(req):
        calls.append(req.url)
        if req.url.path == "/api/users/login":
            return login(1)
        if len(calls) == 2:
            return httpx.Response(307, headers={"location": "https://other.test/private"})
        return httpx.Response(200, json={"docs": ["a" * (4 * 1024 * 1024)]})

    with client(handler) as app:
        redirect = invoke(app, "list_decks")
        assert redirect["isError"] and "307" in str(redirect) and "other.test" not in str(redirect)
        assert "exceeded" in str(invoke(app, "list_decks"))
        monkeypatch.setattr("server.MAX_REQUEST_BYTES", 8)
        assert rpc(app, "tools/list").status_code == 413
        assert rpc(app, "tools/list", headers={}).status_code == 401
        assert app.post("/mcp", headers=HEADERS, content=iter([b"12345", b"67890"])).status_code == 413
    assert len(calls) == 3


def test_openapi_fail_closed():
    for path in ("/api/users/login", "/api/../admin", "//wrong.test", "/api/{id}"):
        spec = copy.deepcopy(SPEC)
        spec["paths"][path] = spec["paths"].pop("/api/google-fonts")
        with pytest.raises(ValueError, match="Invalid API path"):
            compile_contract(spec)
    spec = copy.deepcopy(SPEC)
    spec["paths"]["/api/media"]["post"]["requestBody"]["content"]["multipart/form-data"]["schema"] = {
        "$ref": "https://wrong.test/schema",
    }
    with pytest.raises(ValueError, match="local OpenAPI components"):
        compile_contract(spec)
