import json
import unittest
from pathlib import Path

from shapely.affinity import rotate, translate
from shapely.geometry import Point, box, shape
from shapely.ops import unary_union


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data" / "prototype"


class CastleLandmarkLayoutTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.metadata = json.loads((DATA / "metadata.json").read_text())
        cls.buildings = json.loads((DATA / "buildings.geojson").read_text())
        cls.landmarks = json.loads((DATA / "landmarks.json").read_text())[
            "landmarks"
        ]
        cls.landmark = next(
            landmark
            for landmark in cls.landmarks
            if landmark["id"] == "vlasimsky-zamek"
        )
        building_id = cls.landmark["shell"]["buildingId"]
        feature = next(
            feature
            for feature in cls.buildings["features"]
            if feature["properties"].get("id") == building_id
        )
        cls.outline = shape(feature["geometry"])

        origin = cls.metadata["origin"]
        anchor_e, anchor_n = cls.landmark["anchorEpsg5514"]
        anchor_x = anchor_e - origin["e"]
        anchor_z = -(anchor_n - origin["n"])
        cls.landmark_outline = rotate(
            translate(cls.outline, xoff=-anchor_x, yoff=-anchor_z),
            -cls.landmark["rotationDeg"],
            origin=(0, 0),
        )

    def test_anchor_matches_the_osm_building_centroid(self):
        origin = self.metadata["origin"]
        anchor_e, anchor_n = self.landmark["anchorEpsg5514"]
        anchor_x = anchor_e - origin["e"]
        anchor_z = -(anchor_n - origin["n"])

        self.assertAlmostEqual(anchor_x, self.outline.centroid.x, delta=0.1)
        self.assertAlmostEqual(anchor_z, self.outline.centroid.y, delta=0.1)

    def test_wing_layout_follows_the_asymmetric_osm_footprint(self):
        wings = [
            component
            for component in self.landmark["components"]
            if component["type"] == "wing"
        ]
        footprints = []

        for wing in wings:
            center_x, center_z = wing["position"]
            footprint = box(
                center_x - wing["length"] / 2,
                center_z - wing["width"] / 2,
                center_x + wing["length"] / 2,
                center_z + wing["width"] / 2,
            )
            footprint = rotate(
                footprint,
                wing.get("rotationDeg", 0),
                origin=(center_x, center_z),
            )
            footprints.append(footprint)
            coverage = (
                self.landmark_outline.intersection(footprint).area
                / footprint.area
            )
            self.assertGreaterEqual(coverage, 0.9, wing["name"])

        roof_coverage = self.landmark_outline.intersection(
            unary_union(footprints)
        ).area / self.landmark_outline.area
        self.assertGreaterEqual(roof_coverage, 0.7)

    def test_towers_are_positioned_on_the_castle_footprint(self):
        towers = [
            component
            for component in self.landmark["components"]
            if component["type"] == "tower"
        ]
        self.assertEqual(len(towers), 2)
        for tower in towers:
            self.assertTrue(
                self.landmark_outline.buffer(0.5).covers(
                    Point(*tower["position"])
                ),
                tower["name"],
            )
