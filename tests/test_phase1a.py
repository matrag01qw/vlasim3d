import importlib.util
import json
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path

import laspy
import numpy as np
import rasterio
from shapely.geometry import shape
from rasterio.io import MemoryFile

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "phase1a.py"
SPEC = importlib.util.spec_from_file_location("phase1a", SCRIPT)
phase1a = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(phase1a)


class AtomSheetSelectionTests(unittest.TestCase):
    def test_selects_intersecting_sheet_with_identifier_suffix(self):
        feed = b"""<?xml version="1.0"?>
        <feed xmlns="http://www.w3.org/2005/Atom"
              xmlns:georss="http://www.georss.org/georss"
              xmlns:dls="http://inspire.ec.europa.eu/schemas/inspire_dls/1.0">
          <entry>
            <georss:polygon>49.70 14.89 49.71 14.89 49.71 14.91 49.70 14.91</georss:polygon>
            <dls:spatial_dataset_identifier_code>CZ-CUZK-DMR5G-SJTSK_BENE09</dls:spatial_dataset_identifier_code>
          </entry>
          <entry>
            <georss:polygon>49.70 15.10 49.71 15.10 49.71 15.11 49.70 15.11</georss:polygon>
            <dls:spatial_dataset_identifier_code>CZ-CUZK-DMR5G-SJTSK_TEST99</dls:spatial_dataset_identifier_code>
          </entry>
        </feed>"""
        bbox = {
            "south": 49.704,
            "west": 14.897,
            "north": 49.706,
            "east": 14.899,
        }

        self.assertEqual(phase1a.atom_sheets(feed, bbox), ["BENE09"])

    def test_returns_no_sheet_for_non_intersecting_area(self):
        feed = b"""<feed xmlns="http://www.w3.org/2005/Atom"
              xmlns:georss="http://www.georss.org/georss"
              xmlns:dls="http://inspire.ec.europa.eu/schemas/inspire_dls/1.0">
          <entry>
            <georss:polygon>49.70 14.89 49.71 14.89 49.71 14.91 49.70 14.91</georss:polygon>
            <dls:spatial_dataset_identifier_code>CZ-CUZK-DMR5G-SJTSK_BENE09</dls:spatial_dataset_identifier_code>
          </entry>
        </feed>"""

        self.assertEqual(
            phase1a.atom_sheets(
                feed,
                {"south": 50.0, "west": 15.0, "north": 50.1, "east": 15.1},
            ),
            [],
        )


class GridNorthTests(unittest.TestCase):
    def test_true_north_azimuth_matches_a_projected_meridian(self):
        latitude, longitude = 49.707, 14.896
        to_5514 = phase1a.Transformer.from_crs(
            "EPSG:4326", "EPSG:5514", always_xy=True
        )
        start = to_5514.transform(longitude, latitude)
        north = to_5514.transform(longitude, latitude + 0.01)
        expected = np.degrees(
            np.arctan2(north[0] - start[0], north[1] - start[1])
        )

        azimuth = phase1a.true_north_azimuth(latitude, longitude)

        self.assertAlmostEqual(azimuth, expected, delta=0.01)
        self.assertGreater(azimuth, 7)


class LocalDataProcessingTests(unittest.TestCase):
    def test_requests_orthophoto_bbox_in_wms_111_longitude_latitude_order(self):
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory)
            bbox = {
                "west": 14.89,
                "south": 49.70,
                "east": 14.91,
                "north": 49.72,
            }
            with patch.object(phase1a, "RAW", raw):
                with patch.object(
                    phase1a,
                    "download",
                    return_value=b"\xff\xd8mock-jpeg",
                ) as download:
                    phase1a.fetch_orthophoto(bbox, force=False)

        query = phase1a.urllib.parse.parse_qs(
            phase1a.urllib.parse.urlsplit(download.call_args.args[0]).query
        )
        self.assertEqual(query["BBOX"], ["14.89,49.7,14.91,49.72"])

    def test_interpolates_laz_ground_points_to_a_regular_dem(self):
        with tempfile.TemporaryDirectory() as directory:
            laz_path = Path(directory) / "ground.laz"
            header = laspy.LasHeader(point_format=3, version="1.2")
            header.scales = np.array([0.001, 0.001, 0.001])
            header.offsets = np.array([0.0, 0.0, 0.0])
            cloud = laspy.LasData(header)
            cloud.x = [0, 2, 0, 2, 1]
            cloud.y = [0, 0, 2, 2, 1]
            cloud.z = [0, 2, 4, 6, 3]
            cloud.write(laz_path)

            dem = phase1a.build_dem(
                [laz_path],
                {"west": 0, "south": 0, "east": 2, "north": 2},
                1,
            )

        self.assertEqual((dem["columns"], dem["rows"]), (3, 3))
        self.assertEqual(float(dem["elevations"][1, 1]), 3)
        self.assertTrue(np.isfinite(dem["elevations"]).all())

    def test_keeps_osm_roof_and_building_tags(self):
        properties = phase1a.building_properties(
            "way/1",
            {
                "building": "house",
                "building:colour": "white",
                "building:material": "brick",
                "building:levels": "2",
                "height": "8.5",
                "roof:colour": "#aabbcc",
                "roof:height": "2",
                "roof:levels": "1",
                "roof:material": "tiles",
                "roof:shape": "gabled",
                "roof:direction": "90",
                "irrelevant": "ignored",
            },
        )

        self.assertEqual(properties["roof:shape"], "gabled")
        self.assertEqual(properties["roof:colour"], "#aabbcc")
        self.assertEqual(properties["building:colour"], "white")
        self.assertNotIn("irrelevant", properties)

    def test_samples_roof_color_from_orthophoto_pixels(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            image_path = root / "orthophoto.jpg"
            with MemoryFile() as memory:
                with memory.open(
                    driver="JPEG",
                    width=20,
                    height=20,
                    count=3,
                    dtype="uint8",
                ) as image:
                    image.write(np.full((3, 20, 20), 128, dtype=np.uint8))
                image_path.write_bytes(memory.read())

            features = [
                {
                    "type": "Feature",
                    "properties": {"id": "way/1"},
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [[[-5, -5], [5, -5], [5, 5], [-5, 5], [-5, -5]]],
                    },
                }
            ]
            sampled = phase1a.sample_roof_colors(
                features,
                image_path,
                {"west": -10, "south": -10, "east": 10, "north": 10},
            )

        self.assertEqual(sampled, 1)
        self.assertEqual(features[0]["properties"]["roofColor"], "#808080")

    def test_joins_open_multipolygon_members_and_keeps_inner_hole(self):
        nodes = {
            "1": (14.89, 49.70),
            "2": (14.91, 49.70),
            "3": (14.91, 49.72),
            "4": (14.89, 49.72),
            "5": (14.895, 49.705),
            "6": (14.905, 49.705),
            "7": (14.905, 49.715),
            "8": (14.895, 49.715),
        }
        pieces = [
            ("10", "1", "2", "outer"),
            ("11", "2", "3", "outer"),
            ("12", "3", "4", "outer"),
            ("13", "4", "1", "outer"),
            ("20", "5", "6", "inner"),
            ("21", "6", "7", "inner"),
            ("22", "7", "8", "inner"),
            ("23", "8", "5", "inner"),
        ]
        osm = [
            '<osm version="0.6">',
            *(
                f'<node id="{node_id}" lat="{lat}" lon="{lon}" />'
                for node_id, (lon, lat) in nodes.items()
            ),
        ]
        for way_id, start, end, _ in pieces:
            osm.append(
                f'<way id="{way_id}"><nd ref="{start}"/><nd ref="{end}"/></way>'
            )
        osm.append('<relation id="100">')
        osm.extend(
            f'<member type="way" ref="{way_id}" role="{role}"/>'
            for way_id, _, _, role in pieces
        )
        osm.extend(
            ['<tag k="type" v="multipolygon"/>',
             '<tag k="building" v="yes"/>',
             '<tag k="building:levels" v="3"/>',
             '</relation>', '</osm>']
        )

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            osm_path = root / "buildings.osm"
            osm_path.write_text("".join(osm), encoding="utf-8")
            old_output = phase1a.OUTPUT
            phase1a.OUTPUT = root
            try:
                count = phase1a.convert_buildings(
                    osm_path,
                    {"e": 0, "n": 0},
                    {
                        "west": -1000000,
                        "south": -2500000,
                        "east": 1000000,
                        "north": 1000000,
                    },
                )
            finally:
                phase1a.OUTPUT = old_output
            feature = json.loads(
                (root / "buildings.geojson").read_text(encoding="utf-8")
            )["features"][0]

        geometry = shape(feature["geometry"])
        self.assertEqual(count, 1)
        self.assertEqual(geometry.geom_type, "Polygon")
        self.assertEqual(len(geometry.interiors), 1)
        self.assertEqual(feature["properties"]["levels"], "3")

    def test_warps_orthophoto_to_the_requested_texture_size(self):
        bbox_5514, bbox_wgs84 = phase1a.projected_bbox(
            49.7,
            14.9,
            8,
        )
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw = root / "raw"
            output = root / "output"
            raw.mkdir()
            output.mkdir()
            with MemoryFile() as image_memory:
                with image_memory.open(
                    driver="JPEG",
                    width=800,
                    height=800,
                    count=3,
                    dtype="uint8",
                ) as image:
                    image.write(np.full((3, 800, 800), 128, dtype=np.uint8))
                (raw / "orthophoto.jpg").write_bytes(image_memory.read())

            old_raw, old_output = phase1a.RAW, phase1a.OUTPUT
            phase1a.RAW, phase1a.OUTPUT = raw, output
            try:
                phase1a.process_orthophoto(bbox_5514, bbox_wgs84, 8)
            finally:
                phase1a.RAW, phase1a.OUTPUT = old_raw, old_output

            with rasterio.open(output / "orthophoto.jpg") as orthophoto:
                self.assertEqual((orthophoto.width, orthophoto.height), (8, 8))
                self.assertGreater(float(orthophoto.read().mean()), 0)


if __name__ == "__main__":
    unittest.main()
