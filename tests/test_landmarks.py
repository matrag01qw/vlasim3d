import json
import math
import unittest
from pathlib import Path

from shapely.geometry import Point, Polygon, shape
from shapely.ops import unary_union


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data" / "prototype"
MAIN_BUILDING_ID = "way/263660586"
GATE_BUILDING_ID = "way/263664879"
CHURCH_BUILDING_ID = "way/263664142"
HUS_BUILDING_ID = "way/263664706"
BLANIK_BUILDING_ID = "way/263661151"
DORMITORY_BUILDING_ID = "way/263660824"
CLINIC_BUILDING_ID = "way/263663237"
MEMORIAL_BUILDING_ID = "way/263661053"


class LandmarkLayoutTestCase(unittest.TestCase):
    LANDMARK_ID = ""

    @classmethod
    def setUpClass(cls):
        if not cls.LANDMARK_ID:
            raise unittest.SkipTest("abstraktní základ testů dominant")
        metadata = json.loads((DATA / "metadata.json").read_text())
        buildings = json.loads(
            (DATA / "buildings.geojson").read_text(encoding="utf-8")
        )
        cls.landmark = next(
            landmark
            for landmark in json.loads(
                (DATA.parent / "landmarks.json").read_text(encoding="utf-8")
            )["landmarks"]
            if landmark["id"] == cls.LANDMARK_ID
        )
        cls.buildings = {
            feature["properties"]["id"]: shape(feature["geometry"])
            for feature in buildings["features"]
        }
        origin = metadata["origin"]
        anchor_e, anchor_n = cls.landmark["anchorEpsg5514"]
        cls.anchor = (anchor_e - origin["e"], -(anchor_n - origin["n"]))

    def to_scene(self, offset):
        east, north = offset
        return self.anchor[0] + east, self.anchor[1] - north

    def footprint(self, component):
        if component["type"] == "tower":
            radius = max(stage["radius"] for stage in component["stages"])
            center = self.to_scene(component["position"])
            if component.get("segments") != 4:
                return Point(*center).buffer(radius)
            facing = component.get("facingDeg", 0)
            return Polygon([
                (
                    center[0] + radius * math.sin(math.radians(facing + corner)),
                    center[1] - radius * math.cos(math.radians(facing + corner)),
                )
                for corner in (45, 135, 225, 315)
            ])
        x0, z0 = self.to_scene(component["from"])
        x1, z1 = self.to_scene(component["to"])
        length = math.hypot(x1 - x0, z1 - z0)
        nx = -(z1 - z0) / length * component["width"] / 2
        nz = (x1 - x0) / length * component["width"] / 2
        return Polygon([
            (x0 + nx, z0 + nz),
            (x1 + nx, z1 + nz),
            (x1 - nx, z1 - nz),
            (x0 - nx, z0 - nz),
        ])

    def replaced_outline(self):
        return unary_union([
            self.buildings[building_id]
            for building_id in self.landmark["hideBuildingIds"]
        ])


class CastleLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "vlasimsky-zamek"

    def test_anchor_matches_the_main_osm_building_centroid(self):
        centroid = self.buildings[MAIN_BUILDING_ID].centroid
        self.assertAlmostEqual(self.anchor[0], centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], centroid.y, delta=0.1)

    def test_replaced_buildings_exist_in_osm_data(self):
        self.assertIn(MAIN_BUILDING_ID, self.landmark["hideBuildingIds"])
        for building_id in self.landmark["hideBuildingIds"]:
            self.assertIn(building_id, self.buildings)

    def test_each_component_stands_on_the_replaced_footprints(self):
        outline = self.replaced_outline()
        for component in self.landmark["components"]:
            footprint = self.footprint(component)
            coverage = outline.intersection(footprint).area / footprint.area
            self.assertGreaterEqual(coverage, 0.8, component["name"])

    def test_model_covers_the_replaced_footprints(self):
        outline = self.replaced_outline()
        model = unary_union([
            self.footprint(component)
            for component in self.landmark["components"]
        ])
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.area,
            0.9,
        )
        self.assertGreaterEqual(
            outline.intersection(model).area / model.area,
            0.93,
        )

    def test_towers_match_the_round_parts_of_the_footprint(self):
        towers = {
            component["name"]: component
            for component in self.landmark["components"]
            if component["type"] == "tower"
        }
        self.assertEqual(len(towers), 2)
        # Středy kruhových úseků obrysů OSM (hodinová a okrouhlá věž).
        expected = {
            "hodinová věž": (-44.5, -49.2),
            "okrouhlá severovýchodní věž": (-27.45, -75.95),
        }
        for name, center in expected.items():
            x, z = self.to_scene(towers[name]["position"])
            self.assertLess(math.hypot(x - center[0], z - center[1]), 1.0, name)

    def test_clock_tower_rises_above_the_main_roofs(self):
        style = self.landmark.get("style", {})
        ridges = []
        for component in self.landmark["components"]:
            if component["type"] != "wing":
                continue
            pitch = component.get("roofPitchDeg", style.get("roofPitchDeg", 45))
            ridges.append(
                component.get("baseOffset", 0)
                + component["wallHeight"]
                + component["width"] / 2 * math.tan(math.radians(pitch))
            )
        clock = next(
            component
            for component in self.landmark["components"]
            if component["name"] == "hodinová věž"
        )
        shaft = sum(stage["height"] for stage in clock["stages"])
        self.assertGreater(shaft, max(ridges))

    def test_outer_south_wing_stays_below_the_neighbouring_eaves(self):
        wings = {
            component["name"]: component
            for component in self.landmark["components"]
        }
        low = wings["jižní křídlo zadního nádvoří"]
        pitch = low.get(
            "roofPitchDeg", self.landmark["style"]["roofPitchDeg"]
        )
        ridge = (
            low.get("baseOffset", 0)
            + low["wallHeight"]
            + low["width"] / 2 * math.tan(math.radians(pitch))
        )
        for name in ("jihozápadní pavilon", "jihovýchodní nárožní trakt"):
            neighbour = wings[name]
            eave = neighbour.get("baseOffset", 0) + neighbour["wallHeight"]
            self.assertLess(ridge, eave, name)


class GateLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "vlasimska-brana"

    def test_anchor_matches_the_gate_osm_building_centroid(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [GATE_BUILDING_ID])
        centroid = self.buildings[GATE_BUILDING_ID].centroid
        self.assertAlmostEqual(self.anchor[0], centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], centroid.y, delta=0.1)

    def test_model_stands_on_and_covers_the_gate_footprint(self):
        outline = self.replaced_outline()
        footprints = [
            self.footprint(component)
            for component in self.landmark["components"]
        ]
        for component, footprint in zip(self.landmark["components"], footprints):
            coverage = outline.intersection(footprint).area / footprint.area
            self.assertGreaterEqual(coverage, 0.9, component["name"])
        model = unary_union(footprints)
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.area, 0.9
        )

    def test_turrets_rise_from_the_corners_of_the_upper_storey(self):
        upper = next(
            component
            for component in self.landmark["components"]
            if component["type"] == "wing" and component.get("baseOffset")
        )
        corners = list(self.footprint(upper).exterior.coords)[:4]
        turrets = [
            component
            for component in self.landmark["components"]
            if component["type"] == "tower"
        ]
        self.assertEqual(len(turrets), 4)
        for corner in corners:
            nearest = min(
                math.dist(corner, self.to_scene(turret["position"]))
                for turret in turrets
            )
            self.assertLess(nearest, 0.5)


class ChurchLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "kostel-sv-jilji"

    def component(self, name):
        return next(
            component
            for component in self.landmark["components"]
            if component["name"] == name
        )

    def ridge(self, name):
        wing = self.component(name)
        pitch = wing.get(
            "roofPitchDeg", self.landmark["style"]["roofPitchDeg"]
        )
        return wing["wallHeight"] + wing["width"] / 2 * math.tan(
            math.radians(pitch)
        )

    def test_anchor_matches_the_church_osm_building_centroid(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [CHURCH_BUILDING_ID])
        centroid = self.buildings[CHURCH_BUILDING_ID].centroid
        self.assertAlmostEqual(self.anchor[0], centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], centroid.y, delta=0.1)

    def test_model_stands_on_and_covers_the_church_footprint(self):
        outline = self.replaced_outline()
        footprints = [
            self.footprint(component)
            for component in self.landmark["components"]
        ]
        for component, footprint in zip(self.landmark["components"], footprints):
            coverage = outline.intersection(footprint).area / footprint.area
            self.assertGreaterEqual(coverage, 0.6, component["name"])
        model = unary_union(footprints)
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.area, 0.9
        )
        self.assertGreaterEqual(
            outline.intersection(model).area / model.area, 0.9
        )

    def test_tower_tops_nave_which_tops_presbytery(self):
        tower = sum(
            stage["height"] for stage in self.component("zvonice")["stages"]
        )
        self.assertGreater(tower, self.ridge("loď"))
        self.assertGreater(self.ridge("loď"), self.ridge("kněžiště") + 2)


class HusChurchLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "husuv-sbor"

    def test_anchor_matches_the_osm_building_centroid(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [HUS_BUILDING_ID])
        centroid = self.buildings[HUS_BUILDING_ID].centroid
        self.assertAlmostEqual(self.anchor[0], centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], centroid.y, delta=0.1)

    def test_model_stands_on_and_covers_the_footprint(self):
        outline = self.replaced_outline()
        footprints = [
            self.footprint(component)
            for component in self.landmark["components"]
        ]
        for component, footprint in zip(self.landmark["components"], footprints):
            coverage = outline.intersection(footprint).area / footprint.area
            self.assertGreaterEqual(coverage, 0.9, component["name"])
        model = unary_union(footprints)
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.area, 0.9
        )

    def test_individual_windows_fit_on_their_walls(self):
        for component in self.landmark["components"]:
            if component["type"] != "wing":
                continue
            length = math.dist(component["from"], component["to"])
            for row in component.get("windows", []):
                wall = length if row["side"] in ("left", "right") else component["width"]
                for center in row["at"]:
                    self.assertGreaterEqual(center - row["width"] / 2, 0)
                    self.assertLessEqual(center + row["width"] / 2, wall)


class BlanikLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "kd-blanik"

    def test_anchor_matches_the_osm_building_centroid(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [BLANIK_BUILDING_ID])
        centroid = self.buildings[BLANIK_BUILDING_ID].centroid
        self.assertAlmostEqual(self.anchor[0], centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], centroid.y, delta=0.1)

    def test_model_stands_on_and_covers_the_footprint(self):
        outline = self.replaced_outline()
        footprints = [
            self.footprint(component)
            for component in self.landmark["components"]
        ]
        for component, footprint in zip(self.landmark["components"], footprints):
            coverage = outline.intersection(footprint).area / footprint.area
            # Věžička na fotkách vystupuje z nároží víc než v obrysu OSM.
            minimum = 0.6 if component["type"] == "tower" else 0.75
            self.assertGreaterEqual(coverage, minimum, component["name"])
        model = unary_union(footprints)
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.area, 0.9
        )
        self.assertGreaterEqual(
            outline.intersection(model).area / model.area, 0.9
        )


class DormitoryLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "domov-mladeze"

    def test_model_matches_the_osm_footprint(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [DORMITORY_BUILDING_ID])
        outline = self.replaced_outline()
        self.assertAlmostEqual(self.anchor[0], outline.centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], outline.centroid.y, delta=0.1)
        model = unary_union([
            self.footprint(component)
            for component in self.landmark["components"]
        ])
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.union(model).area, 0.97
        )


class ClinicLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "poliklinika"

    def test_model_matches_the_osm_footprint(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [CLINIC_BUILDING_ID])
        outline = self.replaced_outline()
        self.assertAlmostEqual(self.anchor[0], outline.centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], outline.centroid.y, delta=0.1)
        model = unary_union([
            self.footprint(component)
            for component in self.landmark["components"]
        ])
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.union(model).area, 0.93
        )


class MemorialHouseLandmarkLayoutTests(LandmarkLayoutTestCase):
    LANDMARK_ID = "pamatnik-padlym"

    def test_model_matches_the_osm_footprint(self):
        self.assertEqual(self.landmark["hideBuildingIds"], [MEMORIAL_BUILDING_ID])
        outline = self.replaced_outline()
        self.assertAlmostEqual(self.anchor[0], outline.centroid.x, delta=0.1)
        self.assertAlmostEqual(self.anchor[1], outline.centroid.y, delta=0.1)
        model = unary_union([
            self.footprint(component)
            for component in self.landmark["components"]
        ])
        self.assertGreaterEqual(
            outline.intersection(model).area / outline.union(model).area, 0.93
        )


if __name__ == "__main__":
    unittest.main()
