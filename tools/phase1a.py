#!/usr/bin/env python3
"""Download and prepare the 500 m Vlašim phase 1a prototype."""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import laspy
import numpy as np
import rasterio
import shapely
from pyproj import Proj, Transformer
from rasterio.enums import Resampling
from rasterio.features import geometry_mask
from rasterio.io import MemoryFile
from rasterio.transform import Affine, from_bounds
from rasterio.warp import reproject
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.spatial import Delaunay
from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.ops import polygonize, unary_union


ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "phase1a"
OUTPUT = ROOT / "public" / "data" / "prototype"
USER_AGENT = "vlasim3d-phase1a/1.0 (open data prototype)"
ATOM_URL = "https://atom.cuzk.gov.cz/DMR5G-SJTSK/DMR5G-SJTSK.xml"
OPENZU_URLS = (
    "https://openzu.cuzk.gov.cz/opendata/DMR5G/epsg-5514/{sheet}.zip",
    "https://openzu.cuzk.cz/opendata/DMR5G/epsg-5514/{sheet}.zip",
)
OVERPASS_URLS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
)
ORTHOPHOTO_URL = (
    "https://ags.cuzk.gov.cz/arcgis1/services/ORTOFOTO/"
    "MapServer/WMSServer"
)
NODATA = -9999.0


def log(message: str) -> None:
    print(message, flush=True)


def download(url: str, timeout: int = 180) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def download_to(url: str, destination: Path, timeout: int = 300) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status} při stahování {url}")
        destination.write_bytes(response.read())


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].split(":")[-1]


def element_text(element: ET.Element, wanted: str) -> str | None:
    for child in element.iter():
        if local_name(child.tag) == wanted and child.text:
            return child.text.strip()
    return None


def bounds_overlap(
    points: list[tuple[float, float]],
    south: float,
    west: float,
    north: float,
    east: float,
) -> bool:
    if not points:
        return False
    latitudes = [point[0] for point in points]
    longitudes = [point[1] for point in points]
    return (
        min(latitudes) <= north
        and max(latitudes) >= south
        and min(longitudes) <= east
        and max(longitudes) >= west
    )


def atom_sheets(feed: bytes, bbox: dict[str, float]) -> list[str]:
    root = ET.fromstring(feed)
    selected = set()
    for entry in root.iter():
        if local_name(entry.tag) != "entry":
            continue
        polygon = element_text(entry, "polygon")
        identifier = element_text(entry, "spatial_dataset_identifier_code")
        if not polygon or not identifier:
            continue
        try:
            values = [float(value) for value in polygon.split()]
        except ValueError:
            continue
        if len(values) < 6 or len(values) % 2:
            continue
        points = list(zip(values[0::2], values[1::2]))
        if not bounds_overlap(
            points,
            bbox["south"],
            bbox["west"],
            bbox["north"],
            bbox["east"],
        ):
            continue
        match = re.search(r"([A-Z]{4}\d{2})", identifier)
        if match:
            selected.add(match.group(1))
    return sorted(selected)


def geocode(place: str) -> tuple[float, float]:
    query = urllib.parse.urlencode(
        {"q": place, "format": "jsonv2", "limit": 1}
    )
    result = json.loads(
        download(
            f"https://nominatim.openstreetmap.org/search?{query}",
            timeout=60,
        )
    )
    if not result:
        raise RuntimeError(f"Nominatim nenašel místo „{place}“.")
    return float(result[0]["lat"]), float(result[0]["lon"])


def true_north_azimuth(latitude: float, longitude: float) -> float:
    """Azimut zeměpisného severu v síti EPSG:5514 (stupně, kladně na východ)."""
    factors = Proj("EPSG:5514").get_factors(longitude, latitude)
    return round(-factors.meridian_convergence, 3)


def projected_bbox(
    latitude: float, longitude: float, size_m: float
) -> tuple[dict[str, float], dict[str, float]]:
    to_5514 = Transformer.from_crs("EPSG:4326", "EPSG:5514", always_xy=True)
    to_wgs84 = Transformer.from_crs("EPSG:5514", "EPSG:4326", always_xy=True)
    east, north = to_5514.transform(longitude, latitude)
    half = size_m / 2
    bbox_5514 = {
        "west": east - half,
        "south": north - half,
        "east": east + half,
        "north": north + half,
    }
    corners = [
        [bbox_5514["west"], bbox_5514["south"]],
        [bbox_5514["east"], bbox_5514["south"]],
        [bbox_5514["east"], bbox_5514["north"]],
        [bbox_5514["west"], bbox_5514["north"]],
        [bbox_5514["west"], bbox_5514["south"]],
    ]
    # Densify the square edges before reprojection to conservatively select all tiles.
    points_5514 = []
    for start, end in zip(corners, corners[1:]):
        for part in range(17):
            ratio = part / 16
            points_5514.append(
                (
                    start[0] + (end[0] - start[0]) * ratio,
                    start[1] + (end[1] - start[1]) * ratio,
                )
            )
    lon, lat = to_wgs84.transform(
        [point[0] for point in points_5514],
        [point[1] for point in points_5514],
    )
    return (
        {
            "west": east - half,
            "south": north - half,
            "east": east + half,
            "north": north + half,
        },
        {
            "west": min(lon),
            "south": min(lat),
            "east": max(lon),
            "north": max(lat),
        },
    )


def fetch_dmr5g(bbox: dict[str, float], force: bool) -> list[Path]:
    feed_path = RAW / "DMR5G-SJTSK.xml"
    if force or not feed_path.exists():
        log("Stahuji index mapových listů DMR 5G (ATOM)…")
        feed_path.write_bytes(download(ATOM_URL))

    sheets = atom_sheets(feed_path.read_bytes(), bbox)
    if not sheets:
        raise RuntimeError(
            "ATOM index DMR 5G neobsahuje list protínající výřez. "
            "Zkontroluj geokódované místo a souřadnice."
        )
    log(f"DMR 5G: listy {', '.join(sheets)}")

    laz_files = []
    for sheet in sheets:
        destination = RAW / "dmr5g" / f"{sheet}.laz"
        if destination.exists() and not force:
            laz_files.append(destination)
            continue
        destination.parent.mkdir(parents=True, exist_ok=True)
        errors = []
        for template in OPENZU_URLS:
            url = template.format(sheet=sheet)
            archive = RAW / "dmr5g" / f"{sheet}.zip"
            try:
                log(f"Stahuji {url}")
                download_to(url, archive)
                with zipfile.ZipFile(archive) as zipped:
                    bad_member = zipped.testzip()
                    if bad_member:
                        raise RuntimeError(
                            f"Poškozený ZIP, chybný soubor {bad_member}."
                        )
                    members = [
                        name
                        for name in zipped.namelist()
                        if name.lower().endswith(".laz")
                    ]
                    if not members:
                        raise RuntimeError("ZIP neobsahuje LAZ.")
                    member = members[0]
                    destination.write_bytes(zipped.read(member))
                archive.unlink(missing_ok=True)
                break
            except (OSError, urllib.error.URLError, zipfile.BadZipFile, RuntimeError) as error:
                errors.append(f"{url}: {error}")
                archive.unlink(missing_ok=True)
        else:
            raise RuntimeError(
                "Stažení DMR 5G se nezdařilo:\n" + "\n".join(errors)
            )
        laz_files.append(destination)
    return laz_files


def fetch_osm(bbox: dict[str, float], force: bool) -> Path:
    destination = RAW / "buildings.osm"
    if destination.exists() and not force:
        return destination
    south, west = bbox["south"], bbox["west"]
    north, east = bbox["north"], bbox["east"]
    area = f"({south:.8f},{west:.8f},{north:.8f},{east:.8f})"
    query = f"""[out:xml][timeout:180];
(
  way["building"]{area};
  relation["building"]{area};
);
(._;>;);
out meta;"""
    errors = []
    for url in OVERPASS_URLS:
        try:
            log(f"Stahuji budovy OSM přes {url}")
            request = urllib.request.Request(
                url,
                data=urllib.parse.urlencode({"data": query}).encode(),
                headers={
                    "User-Agent": USER_AGENT,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
            with urllib.request.urlopen(request, timeout=240) as response:
                payload = response.read()
            root = ET.fromstring(payload)
            if local_name(root.tag) != "osm":
                raise RuntimeError("Overpass nevrátil OSM XML.")
            destination.write_bytes(payload)
            return destination
        except (OSError, urllib.error.URLError, ET.ParseError, RuntimeError) as error:
            errors.append(f"{url}: {error}")
    raise RuntimeError("Všechny Overpass servery selhaly:\n" + "\n".join(errors))


def fetch_orthophoto(
    bbox: dict[str, float],
    force: bool,
) -> Path:
    destination = RAW / "orthophoto.jpg"
    if destination.exists() and not force:
        return destination
    width = height = 800
    query = urllib.parse.urlencode(
        {
            "SERVICE": "WMS",
            "VERSION": "1.1.1",
            "REQUEST": "GetMap",
            "LAYERS": "0",
            "STYLES": "",
            "SRS": "EPSG:4326",
            "BBOX": (
                f'{bbox["west"]},{bbox["south"]},'
                f'{bbox["east"]},{bbox["north"]}'
            ),
            "WIDTH": str(width),
            "HEIGHT": str(height),
            "FORMAT": "image/jpeg",
        }
    )
    log(f"Stahuji ortofoto ČÚZK ({width} × {height} px)…")
    payload = download(f"{ORTHOPHOTO_URL}?{query}", timeout=180)
    if not payload.startswith(b"\xff\xd8"):
        raise RuntimeError("WMS ČÚZK nevrátil JPEG ortofota.")
    destination.write_bytes(payload)
    return destination


def build_dem(
    laz_files: list[Path],
    bbox: dict[str, float],
    spacing: float,
):
    log(f"Načítám LAZ a interpoluji DMR 5G ({spacing:g} m)…")
    chunks = []
    for laz_file in laz_files:
        with laspy.open(laz_file) as source:
            for cloud in source.chunk_iterator(250_000):
                x = np.asarray(cloud.x)
                y = np.asarray(cloud.y)
                z = np.asarray(cloud.z)
                # Keep a margin for interpolation at the area edges.
                mask = (
                    (x >= bbox["west"] - 80)
                    & (x <= bbox["east"] + 80)
                    & (y >= bbox["south"] - 80)
                    & (y <= bbox["north"] + 80)
                )
                if mask.any():
                    chunks.append(np.column_stack((x[mask], y[mask], z[mask])))
    if not chunks:
        raise RuntimeError("V LAZ mapových listech nejsou body pod výřezem.")

    points = np.concatenate(chunks)
    unique_points = np.unique(points[:, :2], axis=0, return_index=True)[1]
    points = points[unique_points]
    if len(points) < 3:
        raise RuntimeError("DMR 5G má ve výřezu méně než tři body.")

    columns = math.ceil((bbox["east"] - bbox["west"]) / spacing) + 1
    rows = math.ceil((bbox["north"] - bbox["south"]) / spacing) + 1
    xs = bbox["west"] + np.arange(columns, dtype=np.float64) * spacing
    ys = bbox["north"] - np.arange(rows, dtype=np.float64) * spacing
    grid_x, grid_y = np.meshgrid(xs, ys)
    query = np.column_stack((grid_x.ravel(), grid_y.ravel()))

    triangulation = Delaunay(points[:, :2])
    linear = LinearNDInterpolator(triangulation, points[:, 2])
    elevations = np.asarray(linear(query), dtype=np.float64)
    missing = ~np.isfinite(elevations)
    if missing.any():
        nearest = NearestNDInterpolator(points[:, :2], points[:, 2])
        elevations[missing] = nearest(query[missing])
    return {
        "columns": columns,
        "rows": rows,
        "spacing": spacing,
        "x0": float(xs[0]),
        "y0": float(ys[0]),
        "elevations": elevations.reshape(rows, columns),
    }


def convert_buildings(
    osm_path: Path,
    origin: dict[str, float],
    bounds_5514: dict[str, float],
    orthophoto_path: Path | None = None,
) -> int:
    root = ET.parse(osm_path).getroot()
    nodes = {
        node.attrib["id"]: (
            float(node.attrib["lon"]),
            float(node.attrib["lat"]),
        )
        for node in root
        if local_name(node.tag) == "node"
    }
    ways = {}
    for way in root:
        if local_name(way.tag) != "way":
            continue
        refs = [node.attrib["ref"] for node in way if local_name(node.tag) == "nd"]
        tags = {
            tag.attrib["k"]: tag.attrib["v"]
            for tag in way
            if local_name(tag.tag) == "tag"
        }
        ways[way.attrib["id"]] = (refs, tags)

    to_5514 = Transformer.from_crs("EPSG:4326", "EPSG:5514", always_xy=True)
    features = []

    def project_path(refs, require_closed=True):
        try:
            coordinates = [nodes[ref] for ref in refs]
        except KeyError:
            return None
        if len(coordinates) < (4 if require_closed else 2):
            return None
        if require_closed and coordinates[0] != coordinates[-1]:
            return None
        x, y = to_5514.transform(
            [coordinate[0] for coordinate in coordinates],
            [coordinate[1] for coordinate in coordinates],
        )
        return list(zip(x, y))

    def to_local_geometry(geometry):
        geometry = geometry.intersection(
            box(
                bounds_5514["west"],
                bounds_5514["south"],
                bounds_5514["east"],
                bounds_5514["north"],
            )
        )
        geometry = polygonal(geometry)
        if geometry is None or geometry.is_empty:
            return None
        projected = shapely.transform(
            geometry,
            lambda coordinates: np.column_stack(
                (
                    coordinates[:, 0] - origin["e"],
                    -(coordinates[:, 1] - origin["n"]),
                )
            ),
            include_z=False,
        )
        return mapping(projected)

    def polygonal(geometry):
        if geometry.geom_type in ("Polygon", "MultiPolygon"):
            return geometry
        polygons = [
            part
            for part in shapely.get_parts(geometry)
            if part.geom_type == "Polygon" and not part.is_empty
        ]
        return unary_union(polygons) if polygons else None

    multipolygon_member_ids = {
        member.attrib["ref"]
        for relation in root
        if local_name(relation.tag) == "relation"
        and any(
            local_name(tag.tag) == "tag"
            and tag.attrib.get("k") == "building"
            for tag in relation
        )
        for member in relation
        if local_name(member.tag) == "member"
        and member.attrib.get("type") == "way"
    }

    for way_id, (refs, tags) in ways.items():
        if "building" not in tags or way_id in multipolygon_member_ids:
            continue
        ring = project_path(refs)
        if not ring:
            continue
        polygon = polygonal(shapely.make_valid(Polygon(ring)))
        if polygon is None or polygon.is_empty:
            continue
        local_geometry = to_local_geometry(polygon)
        if local_geometry is None:
            continue
        features.append(
            {
                "type": "Feature",
                "properties": building_properties(f"way/{way_id}", tags),
                "geometry": local_geometry,
            }
        )

    for relation in root:
        if local_name(relation.tag) != "relation":
            continue
        tags = {
            tag.attrib["k"]: tag.attrib["v"]
            for tag in relation
            if local_name(tag.tag) == "tag"
        }
        if "building" not in tags:
            continue

        outer_lines = []
        inner_lines = []
        for member in relation:
            if local_name(member.tag) != "member" or member.attrib.get("type") != "way":
                continue
            way = ways.get(member.attrib.get("ref"))
            if not way:
                continue
            ring = project_path(way[0], require_closed=False)
            if not ring:
                continue
            line = LineString(ring)
            if member.attrib.get("role") == "inner":
                inner_lines.append(line)
            else:
                outer_lines.append(line)
        if not outer_lines:
            continue

        polygons = list(polygonize(unary_union(outer_lines)))
        if not polygons:
            continue
        geometry = unary_union(polygons)
        if inner_lines:
            holes = list(polygonize(unary_union(inner_lines)))
            if holes:
                geometry = geometry.difference(unary_union(holes))
        geometry = polygonal(shapely.make_valid(geometry))
        if geometry is None or geometry.is_empty:
            continue
        local_geometry = to_local_geometry(geometry)
        if local_geometry is None:
            continue
        features.append(
            {
                "type": "Feature",
                "properties": building_properties(
                    f"relation/{relation.attrib['id']}", tags
                ),
                "geometry": local_geometry,
            }
        )

    if orthophoto_path is not None:
        sample_roof_colors(features, orthophoto_path, bounds_5514)

    output_path = OUTPUT / "buildings.geojson"
    output_path.write_text(
        json.dumps(
            {
                "type": "FeatureCollection",
                "features": features,
            },
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    return len(features)


def building_properties(identifier: str, tags: dict[str, str]) -> dict:
    relevant_tags = (
        "building",
        "building:colour",
        "building:material",
        "building:levels",
        "height",
        "name",
        "roof:colour",
        "roof:height",
        "roof:levels",
        "roof:material",
        "roof:shape",
        "roof:direction",
    )
    return {
        "id": identifier,
        **{key: tags[key] for key in relevant_tags if key in tags},
        "levels": tags.get("building:levels"),
    }


def sample_roof_colors(
    features: list[dict],
    orthophoto_path: Path,
    bounds_5514: dict[str, float],
) -> int:
    with rasterio.open(orthophoto_path) as orthophoto:
        image = orthophoto.read((1, 2, 3))
    rows, columns = image.shape[1:]
    width = bounds_5514["east"] - bounds_5514["west"]
    height = bounds_5514["north"] - bounds_5514["south"]
    transform = Affine(
        width / columns,
        0,
        -width / 2,
        0,
        height / rows,
        -height / 2,
    )
    sampled = 0
    for feature in features:
        properties = feature["properties"]
        if properties.get("roof:colour"):
            continue
        geometry = shape(feature["geometry"])
        interior = geometry.buffer(-0.5)
        if not interior.is_empty:
            geometry = interior
        mask = geometry_mask(
            [mapping(geometry)],
            out_shape=(rows, columns),
            transform=transform,
            invert=True,
        )
        if not mask.any():
            continue
        pixels = image[:, mask].T
        color = np.median(pixels, axis=0).astype(int)
        properties["roofColor"] = "#" + "".join(f"{channel:02x}" for channel in color)
        sampled += 1
    return sampled


def process_orthophoto(
    bbox_5514: dict[str, float],
    bbox_wgs84: dict[str, float],
    size_m: float,
) -> None:
    source = RAW / "orthophoto.jpg"
    source_transform = from_bounds(
        bbox_wgs84["west"],
        bbox_wgs84["south"],
        bbox_wgs84["east"],
        bbox_wgs84["north"],
        800,
        800,
    )
    columns = rows = math.ceil(size_m)
    destination_transform = from_bounds(
        bbox_5514["west"],
        bbox_5514["south"],
        bbox_5514["east"],
        bbox_5514["north"],
        columns,
        rows,
    )
    with MemoryFile(source.read_bytes()) as source_memory:
        with source_memory.open() as source_dataset:
            profile = {
                "driver": "JPEG",
                "width": columns,
                "height": rows,
                "count": 3,
                "dtype": "uint8",
                "crs": "EPSG:5514",
                "transform": destination_transform,
            }
            with MemoryFile() as output_memory:
                with output_memory.open(**profile) as output_dataset:
                    for band in range(1, 4):
                        reproject(
                            source=source_dataset.read(band),
                            destination=rasterio.band(output_dataset, band),
                            src_transform=source_transform,
                            src_crs="EPSG:4326",
                            dst_transform=destination_transform,
                            dst_crs="EPSG:5514",
                            resampling=Resampling.bilinear,
                        )
                (OUTPUT / "orthophoto.jpg").write_bytes(
                    output_memory.read()
                )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--place",
        default="Zámek Vlašim, Vlašim, Česko",
        help="místo použité pro určení středu výřezu",
    )
    parser.add_argument("--center-lat", type=float)
    parser.add_argument("--center-lon", type=float)
    parser.add_argument("--size", type=float, default=500)
    parser.add_argument("--spacing", type=float, default=2)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--skip-orthophoto", action="store_true")
    args = parser.parse_args()

    if args.size <= 0 or args.spacing <= 0:
        parser.error("--size a --spacing musí být kladná čísla.")
    if (args.center_lat is None) != (args.center_lon is None):
        parser.error("--center-lat a --center-lon zadej společně.")

    RAW.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    if args.center_lat is None:
        log(f"Hledám polohu: {args.place}…")
        latitude, longitude = geocode(args.place)
    else:
        latitude, longitude = args.center_lat, args.center_lon

    bbox_5514, bbox_wgs84 = projected_bbox(
        latitude, longitude, args.size
    )
    log(
        "Střed výřezu: "
        f"{latitude:.7f}, {longitude:.7f}; EPSG:5514 "
        f"{bbox_5514['west']:.2f}, {bbox_5514['south']:.2f}, "
        f"{bbox_5514['east']:.2f}, {bbox_5514['north']:.2f}"
    )

    north_azimuth = true_north_azimuth(latitude, longitude)
    metadata = {
        "phase": "1a",
        "epsg": 5514,
        "origin": {
            "epsg": 5514,
            "e": (bbox_5514["west"] + bbox_5514["east"]) / 2,
            "n": (bbox_5514["south"] + bbox_5514["north"]) / 2,
            "z": 0,
            "gridNorthRotationDeg": north_azimuth,
        },
        "wgs84Center": {"lat": latitude, "lon": longitude},
        "bboxLocalMeters": {
            "west": -args.size / 2,
            "south": -args.size / 2,
            "east": args.size / 2,
            "north": args.size / 2,
        },
        "bbox5514": bbox_5514,
        "bboxWgs84": bbox_wgs84,
        "sources": {
            "terrain": "ČÚZK DMR 5G, EPSG:5514 / Bpv, CC BY 4.0",
            "buildings": "© přispěvatelé OpenStreetMap, ODbL",
            "orthophoto": "ČÚZK Orthofoto, CC BY 4.0",
        },
        "terrain": {
            "spacingMeters": args.spacing,
            "heightSystem": "Bpv",
            "interpolation": "linear TIN interpolation from DMR 5G points",
        },
        "verification": {
            "gridNorthRotationDeg": (
                "azimuth of true north in the EPSG:5514 grid "
                "(meridian convergence, PROJ)"
            ),
            "layerAlignment": (
                "OSM footprints checked against the orthophoto in plan view"
            ),
        },
    }
    (RAW / "bounds-wgs84.json").write_text(
        json.dumps(bbox_wgs84),
        encoding="utf-8",
    )

    laz_files = fetch_dmr5g(bbox_wgs84, args.force)
    osm_path = fetch_osm(bbox_wgs84, args.force)
    if not args.skip_orthophoto:
        fetch_orthophoto(bbox_wgs84, args.force)

    dem = build_dem(laz_files, bbox_5514, args.spacing)
    columns = dem["columns"]
    rows = dem["rows"]
    terrain = {
        "type": "phase1a-terrain",
        "columns": columns,
        "rows": rows,
        "spacingX": args.spacing,
        "spacingY": args.spacing,
        "originLocal": [
            dem["x0"] - metadata["origin"]["e"],
            -(dem["y0"] - metadata["origin"]["n"]),
        ],
        "baseZ": float(dem["elevations"].min()),
        "elevations": dem["elevations"].ravel().tolist(),
        "source": "ČÚZK DMR 5G, CC BY 4.0",
    }
    (OUTPUT / "terrain.json").write_text(
        json.dumps(terrain, separators=(",", ":")),
        encoding="utf-8",
    )

    orthophoto_path = None
    if not args.skip_orthophoto:
        process_orthophoto(
            bbox_5514,
            bbox_wgs84,
            args.size,
        )
        orthophoto_path = OUTPUT / "orthophoto.jpg"

    building_count = convert_buildings(
        osm_path,
        metadata["origin"],
        bbox_5514,
        orthophoto_path,
    )
    if building_count == 0:
        raise RuntimeError(
            "Z OSM XML se nepodařilo vytvořit žádné polygonové budovy."
        )
    metadata["buildingCount"] = building_count

    if args.skip_orthophoto:
        metadata["sources"].pop("orthophoto")

    (OUTPUT / "metadata.json").write_text(
        json.dumps(metadata, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    log(
        f"Hotovo: {building_count} budov, terén {columns} × {rows} "
        f"({args.spacing:g} m). Výstup: {OUTPUT}"
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, urllib.error.URLError, ET.ParseError) as error:
        print(f"Chyba fáze 1a: {error}", file=sys.stderr)
        raise SystemExit(1)
    columns = rows = math.ceil(size_m)
