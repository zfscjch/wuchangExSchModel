import json
import unittest
from pathlib import Path

from app import BASE_DIR, create_app, load_catalog


class CampusAppTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app({"TESTING": True})
        cls.client = cls.app.test_client()

    def test_home_embeds_manifest_and_module_entry(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.get_data(as_text=True)
        self.assertIn('id="scene-canvas"', html)
        self.assertIn('id="scene-bootstrap"', html)
        self.assertIn("static/js/main.js", html)
        self.assertIn("MINGYUAN PAVILION", html.upper())

        bootstrap = self._bootstrap(html)
        self.assertEqual(bootstrap["initialSceneId"], "mingyuan")
        self.assertEqual(
            {scene["id"] for scene in bootstrap["catalog"]["scenes"]},
            {"mingyuan", "teaching-building", "sports-ground"},
        )

    def test_scene_query_selects_available_scene_and_ignores_planned(self):
        available = self.client.get("/?scene=mingyuan")
        self.assertEqual(available.status_code, 200)
        self.assertEqual(self._bootstrap(available.get_data(as_text=True))["initialSceneId"], "mingyuan")

        fallback = self.client.get("/?scene=sports-ground")
        self.assertEqual(fallback.status_code, 200)
        self.assertEqual(self._bootstrap(fallback.get_data(as_text=True))["initialSceneId"], "mingyuan")

    def test_health(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "ok")
        self.assertEqual(response.json["availableScenes"], 1)

    def test_scene_list_and_detail(self):
        catalog = self.client.get("/api/scenes")
        self.assertEqual(catalog.status_code, 200)
        scenes = catalog.json["scenes"]
        self.assertEqual(len(scenes), 3)
        self.assertEqual(catalog.json["defaultScene"], "mingyuan")

        mingyuan = self.client.get("/api/scenes/mingyuan")
        self.assertEqual(mingyuan.status_code, 200)
        detail = mingyuan.json
        self.assertEqual(detail["name"], "明远楼")
        self.assertEqual(len(detail["views"]), 4)
        self.assertEqual(len(detail["highlights"]), 4)
        self.assertTrue(Path(BASE_DIR, detail["module"].lstrip("/")).is_file())
        self.assertTrue(Path(BASE_DIR, detail["asset"].lstrip("/")).is_file())

    def test_unknown_api_route_returns_json_404(self):
        response = self.client.get("/api/scenes/not-a-scene")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json["error"], "scene_not_found")

    def test_catalog_extensibility_contract(self):
        catalog = load_catalog()
        ready = [scene for scene in catalog["scenes"] if scene["status"] == "available"]
        planned = [scene for scene in catalog["scenes"] if scene["status"] == "planned"]
        self.assertGreaterEqual(len(planned), 2)
        for scene in ready:
            self.assertTrue(scene["views"])
            self.assertTrue(scene["highlights"])
            self.assertTrue(scene["defaultView"] in {view["id"] for view in scene["views"]})
        for scene in planned:
            self.assertTrue(scene["summary"])
            self.assertNotIn("views", scene)

    def test_ready_assets_exist(self):
        js_root = BASE_DIR / "static" / "js"
        for relative in [
            "main.js",
            "core/scene-registry.js",
            "core/experience.js",
            "core/atmosphere.js",
            "scenes/index.js",
            "scenes/mingyuan/index.js",
            "scenes/mingyuan/building.js",
            "scenes/mingyuan/environment.js",
            "scenes/mingyuan/roof.js",
            "scenes/mingyuan/textures.js",
        ]:
            self.assertTrue((js_root / relative).is_file(), relative)
        vendor = BASE_DIR / "static" / "vendor" / "three"
        for relative in [
            "three.module.js",
            "three.core.js",
            "addons/controls/OrbitControls.js",
            "addons/utils/BufferGeometryUtils.js",
            "addons/geometries/RoundedBoxGeometry.js",
            "LICENSE",
        ]:
            self.assertTrue((vendor / relative).is_file(), relative)

    def test_documentation_previews_exist(self):
        for relative in [
            "docs/preview.jpg",
            "docs/corridor.jpg",
            "docs/overlook.jpg",
            "docs/mobile.jpg",
        ]:
            self.assertTrue((BASE_DIR / relative).is_file(), relative)
        readme = (BASE_DIR / "README.md").read_text(encoding="utf-8")
        for relative in ["docs/preview.jpg", "docs/corridor.jpg", "docs/overlook.jpg", "docs/mobile.jpg"]:
            self.assertIn(relative, readme)
            self.assertTrue((BASE_DIR / relative).is_file(), relative)

    @staticmethod
    def _bootstrap(html):
        marker = '<script id="scene-bootstrap" type="application/json">'
        start = html.index(marker) + len(marker)
        end = html.index("</script>", start)
        return json.loads(html[start:end])


if __name__ == "__main__":
    unittest.main()
