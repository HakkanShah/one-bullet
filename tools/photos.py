# Downloads CC0 photo surfaces from Poly Haven and packs each into two small files:
# <kind>.webp   colour divided by its own average, so the game can tint it any colour
# <kind>-n.webp surface direction in red and green, roughness in blue
# usage: python photos.py <out dir>
import io, subprocess, sys
import numpy as np
from PIL import Image
PICK = dict(brick='red_brick_03', concrete='concrete_wall_008', metal='metal_plate_02', paint='blue_metal_plate', rust='rusty_metal_04', wood='wood_planks', plaster='painted_plaster_wall', asphalt='asphalt_04', corrugated='container_side', strata='cliff_side', rough='rock_face_03', tile='large_floor_tiles_02', parquet='herringbone_parquet', snow='snow_03')
def get(n, maps, mode):
    for m in maps:
        b = subprocess.run(['curl', '-sf', '-m', '40', f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{n}_{m}_1k.jpg'], capture_output=True).stdout
        if len(b) > 2000: return np.asarray(Image.open(io.BytesIO(b)).convert(mode).resize((1024, 1024), Image.LANCZOS), np.float32) / 255
for k, n in PICK.items():
    d, no, ro = get(n, ['diff', 'diffuse', 'col', 'col_1', 'col_01', 'coll1'], 'RGB'), get(n, ['nor_gl', 'nor'], 'RGB'), get(n, ['rough'], 'L')
    print(k, n, [x is not None for x in (d, no, ro)], flush=True)
    if d is None or no is None: continue
    lin = d ** 2.2; lin = np.clip(lin / lin.mean((0, 1)) * .4, 0, 1)
    Image.fromarray((lin ** (1 / 2.2) * 255).astype('uint8')).save(f'{sys.argv[1]}/t-{k}.webp', quality=80, method=6)
    if ro is None: ro = np.full(no.shape[:2], .5, 'f')
    p = np.dstack([no[..., 0], no[..., 1], np.clip(ro / max(ro.mean(), .05) * .5, 0, 1)])
    Image.fromarray((p * 255).astype('uint8')).resize((768, 768), Image.LANCZOS).save(f'{sys.argv[1]}/t-{k}-n.webp', quality=82, method=6)
