"""Build the offline atlas. See docs/WORLD.md for input sources and licensing."""
import collections
import gzip
import io
import json
from pathlib import Path
import re
import struct
import sys

import numpy as np
import osmium
from rasterio.features import rasterize
from affine import Affine
from scipy import ndimage
from shapely import LineString, Polygon, Point, STRtree, box
from shapely.ops import linemerge, unary_union

src = Path(sys.argv[1])
out = Path('public/world/malta')
out.mkdir(parents=True, exist_ok=True)
# Local equirectangular grid in metres. x increases east, z increases south.
def project(lon, lat):
    return (10000 + (lon - 14.15) * 90200, (36.1 - lat) * 111000)

origin = project(14.4914148, 35.9229977)
# Place the pub door on the south frontage, facing across Schreiber Street.
pub = Point(origin[0] - .4, origin[1] + 2.6)
bar = box(pub.x - 4.2, pub.y - .4, pub.x + 4, pub.y + 9.5)
coast, roads, homes, trees = [], [], [], []
surfaces = []
kinds = ['yes','house','apartments','church','hotel','industrial','school','garage','commercial','greenhouse','roof','tower']
widths = {'trunk':9, 'primary':8, 'secondary':7, 'tertiary':6, 'residential':5, 'unclassified':5,
          'living_street':4,'pedestrian':4,'service':3.4,'track':2.8,'footway':1.8,'path':1.4,'steps':2,'cycleway':2}
def number(s):
    m = re.match(r'\d+(?:\.\d+)?', s or '')
    return float(m[0]) if m else 0

def building(poly, t):
    if not poly.is_valid:
        poly = poly.buffer(0)
    if poly.is_empty or poly.geom_type != 'Polygon' or poly.area < 2:
        return
    name = t.get('building','yes')
    if name in ('cathedral','chapel','basilica'): name = 'church'
    if name in ('warehouse','hangar'): name = 'industrial'
    if name in ('detached','residential','terrace'): name = 'house'
    height = number(t.get('height')) or number(t.get('building:levels')) * 3.2
    homes.append((poly, min(height, 200), kinds.index(name) if name in kinds else 0))

class Malta(osmium.SimpleHandler):
    def node(self,n):
        if n.tags.get('natural')=='tree':
            trees.append(project(n.location.lon,n.location.lat))
    def way(self,w):
        t = w.tags
        road = t.get('highway','').removesuffix('_link')
        shore = t.get('natural') == 'coastline'
        if not shore and road not in widths: return
        pts = [project(n.lon,n.lat) for n in w.nodes]
        if len(pts)<2: return
        if shore: coast.append(LineString(pts))
        if road in widths and t.get('tunnel')!='yes':
            width = min(18,number(t.get('width')) or widths[road])
            roads.append((LineString(pts).simplify(.25),width))
    def area(self,a):
        # Paint built-up blocks first, then gardens, followed by paved plazas.
        t = a.tags
        kind = None
        if t.get('amenity') == 'parking' and t.get('parking','surface') == 'surface':
            kind = 105
        elif t.get('highway') in ('pedestrian','footway','service') or t.get('leisure') == 'outdoor_seating':
            kind = 104
        elif t.get('landuse') in ('grass','forest','meadow','orchard','farmland') or t.get('leisure') in ('park','garden','pitch') or t.get('natural') in ('wood','scrub'):
            kind = 103
        elif t.get('landuse') in ('residential','retail','industrial','commercial'):
            kind = 102
        if kind:
            for ring in a.outer_rings():
                p = Polygon([project(n.lon,n.lat) for n in ring])
                if p.area > 6:
                    surfaces.append((kind,p.buffer(0).simplify(.65)))
        if a.tags.get('building','no')=='no': return
        for ring in a.outer_rings():
            building(Polygon([project(n.lon,n.lat) for n in ring]), a.tags)

Malta().apply_file(str(src/'malta.pbf'),locations=True)
islands = [Polygon(line) for line in linemerge(coast).geoms if line.is_ring]
islands.sort(key=lambda a:-a.area)
print('Islands',len(islands),[(round(p.area/1e6,3),tuple(round(n) for n in p.bounds)) for p in islands[:12]],flush=True)
assert 305e6 < sum(p.area for p in islands) < 330e6
print('OSM',len(homes),len(roads),len(trees),'pub',pub,flush=True)
# Keep surveyed footprints in preference to overlapping satellite detections.
mapped = STRtree([a for a,_,_ in homes])
streets = STRtree([r for r,_ in roads])
count = len(homes)
for file in sorted(src.glob('part-*.csv.gz')):
    with gzip.open(file) as data:
        for row in data:
            entry = json.loads(row)
            p = Polygon([project(*xy) for xy in entry['geometry']['coordinates'][0]])
            if not p.is_valid or p.area < 6: continue
            # Satellite outlines often just graze the adjoining house.
            # Subtract overlaps and road corridors and keep usable remnants.
            hits = mapped.query(p,predicate='intersects')
            if len(hits):
                q = p.difference(unary_union([homes[k][0] for k in hits]))
                if q.area < p.area*.35: continue
                p = q
            hits = streets.query(p,predicate='intersects')
            if len(hits):
                p = p.difference(unary_union([roads[k][0].buffer(roads[k][1]*.5,quad_segs=2) for k in hits]))
            for part in getattr(p,'geoms',[p]):
                if part.geom_type=='Polygon' and part.area > 6 and part.area > part.length*.65:
                    homes.append((part,max(0,entry['properties'].get('height',0)),0))
print('Extra buildings',len(homes)-count,flush=True)
# 1024m squares. Only coastal squares need a high resolution distance image.
# Rows in the grid run south, so flip geometry via the raster transform.
tiles = collections.defaultdict(io.BytesIO)
def record(points,typ,value):
    pts = np.rint(np.array(points)*10).astype('int32')
    i,j = pts[0]//10240
    local = pts - [i*10240,j*10240]
    assert np.max(abs(local)) < 32768
    tiles[(int(i),int(j))].write(struct.pack('<BHH',typ,round(value*10),len(pts))+local.astype('<i2').tobytes())

removed = 0
for poly,height,kind in homes:
    if poly.intersects(bar):
        poly = poly.difference(bar.buffer(.2,join_style='mitre'))
        removed+=1
    for shape in getattr(poly,'geoms',[poly]):
        if shape.area>1:
            record(shape.simplify(.15).exterior.coords[:-1],kind,height)
for line,w in roads:
    pts = list(line.coords)
    for k in range(0,len(pts)-1,20):
        record(pts[k:k+21],100,w)
for point in trees: record([point],101,0)
print('Adjusted pub neighbours',removed,flush=True)

# Smooth radar returns from urban roofs. Sample heights every 32m.
def dem(n):
    with gzip.open(src/f'N{n}E014.hgt.gz') as f:
        return np.frombuffer(f.read(),dtype='>i2').reshape(3601,3601)
hgt = np.vstack([dem(36)[:-1],dem(35)]).astype(np.float32)
hgt = ndimage.gaussian_filter(np.clip(hgt,0,300),1.25)
z,x = np.mgrid[-1024:41985:32, 9216:55297:32]
heights = ndimage.map_coordinates(hgt,[(.9+z/111000)*3600,(.15+(x-10000)/90200)*3600],order=1)
# Radar catches roofs instead of street level. Put the low waterfront
# streets on a narrow quay and constrain the approach grade. Preserve cliffs.
def grid(shapes):
    return rasterize(shapes, out_shape=heights.shape,
                     transform=Affine(32,0,9200,0,32,-1040), all_touched=True)
shore = grid([p.exterior for p in islands])
access = grid([r for r,w in roads if w>=3.4])
quays = (shore>0) & (ndimage.maximum_filter(access,3)>0) & (heights < 20)
heights = np.minimum(heights, 2 + 5 * ndimage.distance_transform_edt(~quays))
blob = io.BytesIO()
blob.write(struct.pack('<HH',*heights.shape))
blob.write(np.rint(heights).astype('uint8').tobytes())
patches = {}
idx = STRtree(islands)
for i in range(9,54):
    for j in range(-1,41):
        # 4m per sample with a 32m border before distance transform.
        x0,z0=i*1024-32,j*1024-32
        shapes = idx.query(box(x0,z0,x0+1088,z0+1088),predicate='intersects')
        if not len(shapes): continue
        a = rasterize([islands[k] for k in shapes],out_shape=(273,273),transform=Affine(4,0,x0-2,0,4,z0-2))
        if a.all(): patches[i,j]=b''
        elif a.any():
            d = ndimage.distance_transform_edt(a)-ndimage.distance_transform_edt(1-a)
            patches[i,j]=np.clip(4*d[8:-8,8:-8]-np.sign(d[8:-8,8:-8])*2,-30,30).astype('int8').tobytes()
blob.write(struct.pack('<H',len(patches)))
for (i,j),a in patches.items():
    blob.write(struct.pack('<hhI',i,j,len(a)));blob.write(a)
for (i,j),data in tiles.items():
    a=data.getvalue()
    blob.write(struct.pack('<hhI',i,j,len(a)));blob.write(a)
# Negative tile columns hold surface overlays after the street data, keeping
# the byte offsets used to seed the buildings stable. Clip long boundaries.
tiles.clear()
for kind,poly in surfaces:
    if poly.is_empty: continue
    x0,z0,x1,z1 = (int(c//1024) for c in poly.bounds)
    for i in range(x0,x1+1):
        for j in range(z0,z1+1):
            cut = poly.intersection(box(1024*i,1024*j,1024*(i+1),1024*(j+1)))
            for p in getattr(cut,'geoms',[cut]):
                if p.geom_type == 'Polygon' and p.area>1:
                    record(p.exterior.coords[:-1],kind,0)
                    for ring in p.interiors:
                        record(ring.coords[:-1],103,0)
print('Surface areas',len(surfaces),flush=True)
for (i,j),data in tiles.items():
    a=data.getvalue()
    blob.write(struct.pack('<hhI',-i,j,len(a)));blob.write(a)
(out/'islands.bin.gz').write_bytes(gzip.compress(blob.getvalue(),compresslevel=7,mtime=0))
rings = [[[round(x),round(z)] for x,z in p.simplify(22).exterior.coords] for p in islands]
(out/'coasts.json').write_text(json.dumps(rings,separators=(',',':')))
print('Total', len(tiles),len(patches),blob.tell(),flush=True)

highways = [[[round(x),round(z)] for x,z in r.simplify(12).coords] for r,w in roads if w>=7]
(out/'routes.json').write_text(json.dumps(highways,separators=(',',':')))
