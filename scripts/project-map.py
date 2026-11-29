"""Project the downloaded DataV geography into the atlas's fixed view box."""
from pathlib import Path
import json
from math import cos, radians, sin, sqrt
import sys

src = json.loads(Path(sys.argv[1]).read_text())
parallels = tuple(map(radians, (25, 47)))
n = (sin(parallels[0]) + sin(parallels[1])) / 2
c = cos(parallels[0]) ** 2 + 2 * n * sin(parallels[0])
r0 = sqrt(c - 2 * n * sin(radians(35))) / n

def albers(point):
    lng, lat = map(radians, point)
    radius = sqrt(c - 2 * n * sin(lat)) / n
    theta = n * (lng - radians(105))
    return radius * sin(theta), radius * cos(theta) - r0

def project(point):
    x, y = albers(point)
    return round(389 + 739 * x, 1), round(288 + 739 * y, 1)

def polygons(feature):
    geometry = feature['geometry']
    return geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]

def path(polys, projection):
    return ' '.join('M' + 'L'.join(f'{x:g},{y:g}' for x, y in map(projection, ring)) + 'Z'
                    for poly in polys for ring in poly)

labels = {
    110000: (116.57, 42.05), 120000: (120.25, 39.8), 130000: (115.4, 38.05),
    140000: (111.8, 37.1), 150000: (111.1, 43.3), 210000: (123.1, 41.3),
    220000: (126.8, 43.6), 230000: (128, 48.3), 310000: (124.1, 31.2),
    320000: (119.25, 33.2), 330000: (120.0, 29.2), 340000: (117.0, 32.15),
    350000: (118.2, 26.3), 360000: (115.2, 27.1), 370000: (119.3, 36.7),
    410000: (113.2, 34.15), 420000: (112.2, 30.55), 430000: (111.7, 27.5),
    440000: (113.35, 23.75), 450000: (108.35, 23.55), 460000: (109.8, 18.4),
    500000: (108.5, 30.0), 510000: (102.7, 30.9), 520000: (106.3, 26.8),
    530000: (101.6, 25.15), 540000: (88.7, 31.5), 610000: (108.8, 35.0),
    620000: (100.0, 38.2), 630000: (96.0, 35.8), 640000: (106.2, 37.4),
    650000: (85.2, 41.5), 710000: (122.4, 23.7), 810000: (117.5, 22.0),
    820000: (113.3, 20.0)
}
callouts = {110000: (116.4, 39.92), 120000: (117.25, 39.14),
            310000: (121.45, 31.25), 710000: (120.95, 23.75),
            810000: (114.16, 22.31), 820000: (113.55, 22.18)}
main, south, dashes = {}, [], []
for f in src['features']:
    code = f['properties']['adcode']
    rings = polygons(f)
    if code == '100000_JD':
        dashes = rings
        continue
    visible = [p for p in rings if max(pt[1] for ring in p for pt in ring) >= 17.65]
    main[code] = {'path': path(visible, project), 'label': project(labels[code])}
    if code in callouts:
        main[code]['callout'] = project(callouts[code])
    if code in (450000, 440000, 350000, 460000, 710000, 810000, 820000):
        south.extend(p for p in rings if
                     min(pt[1] for ring in p for pt in ring) <= 24.8 and
                     max(pt[0] for ring in p for pt in ring) >= 103.5)

def inset(point):
    return round(603 + (point[0] - 105) * 5.05, 1), round(365 + (23.4 - point[1]) * 5.1, 1)

result = {'shapes': main, 'inset': {'land': path(south, inset), 'dashes': path(dashes, inset)}}
target = Path(__file__).resolve().parents[1] / 'dist/assets/map.json'
target.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
