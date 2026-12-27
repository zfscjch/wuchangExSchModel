"""Flask entry point for the Wuchang Experimental High School campus viewer."""

from __future__ import annotations

import json
import os
from pathlib import Path

from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent
CATALOG_PATH = BASE_DIR / "scenes.json"
REQUIRED_SCENE_FIELDS = {"id", "index", "status", "name", "navLabel", "summary"}


def load_catalog(path: Path = CATALOG_PATH) -> dict:
    """Read and validate the scene manifest shared by the API and the page."""
    catalog = json.loads(path.read_text(encoding="utf-8"))
    scenes = catalog.get("scenes", [])
    ids = [scene.get("id") for scene in scenes]

    if not scenes or len(ids) != len(set(ids)):
        raise ValueError("scenes.json 必须包含场景，且场景 id 不得重复。")
    if catalog.get("defaultScene") not in ids:
        raise ValueError("scenes.json 的 defaultScene 不在场景列表中。")

    for scene in scenes:
        missing = REQUIRED_SCENE_FIELDS - scene.keys()
        if missing:
            raise ValueError(f"场景 {scene.get('id')!r} 缺少字段: {sorted(missing)}")
        if scene["status"] == "available":
            if not scene.get("module") or not scene.get("views"):
                raise ValueError(f"可漫游场景 {scene['id']!r} 必须提供 module 与 views。")

    return catalog


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__, static_folder="static", template_folder="templates")
    app.config.from_mapping(JSON_AS_ASCII=False)
    app.json.ensure_ascii = False
    if test_config:
        app.config.update(test_config)

    catalog = load_catalog()
    scenes = catalog["scenes"]

    def find_scene(scene_id: str) -> dict | None:
        return next((scene for scene in scenes if scene["id"] == scene_id), None)

    @app.get("/")
    def index():
        requested_id = request.args.get("scene", catalog["defaultScene"])
        requested = find_scene(requested_id)
        initial = (
            requested
            if requested and requested["status"] == "available"
            else find_scene(catalog["defaultScene"])
        )
        return render_template(
            "index.html",
            initial_scene=initial,
            catalog=catalog,
            bootstrap={"catalog": catalog, "initialSceneId": initial["id"]},
        )

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "service": "wuchang-campus-viewer",
                "availableScenes": sum(
                    1 for scene in scenes if scene["status"] == "available"
                ),
            }
        )

    @app.get("/api/scenes")
    def list_scenes():
        return jsonify(
            {
                "defaultScene": catalog["defaultScene"],
                "scenes": scenes,
            }
        )

    @app.get("/api/scenes/<scene_id>")
    def scene_detail(scene_id: str):
        scene = find_scene(scene_id)
        if scene is None:
            return jsonify({"error": "scene_not_found", "scene": scene_id}), 404
        return jsonify(scene)

    @app.errorhandler(404)
    def not_found(_error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "not_found", "path": request.path}), 404
        return (
            render_template(
                "index.html",
                initial_scene=find_scene(catalog["defaultScene"]),
                catalog=catalog,
                bootstrap={
                    "catalog": catalog,
                    "initialSceneId": find_scene(catalog["defaultScene"])["id"],
                },
            ),
            404,
        )

    return app


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    host = os.environ.get("HOST", "127.0.0.1")
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    create_app().run(host=host, port=port, debug=debug)
