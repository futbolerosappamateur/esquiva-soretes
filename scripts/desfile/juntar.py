# Junta en una lámina a la gente del desfile, con los dibujos de public/assets/gente (lo llama juntar.mjs).
import json
import os
import sys

from PIL import Image

assets = sys.argv[1]
pedido = json.loads(sys.stdin.read())
os.makedirs(os.path.join(assets, 'desfile'), exist_ok=True)
for escala in (4, 6):
    cuadros = []
    for g in pedido['gente']:
        base = os.path.join(assets, 'gente', f"{g['look']}@{escala}")
        with open(base + '.json', encoding='utf8') as f:
            datos = json.load(f)
        hoja = Image.open(base + '.webp').convert('RGBA')
        for i, p in enumerate(pedido['pasos']):
            c = datos['frames'][f'walk{p}']
            r = c['frame']
            cuadros.append((f"{g['id']}{i}", c, hoja.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))))
    # Por filas, hasta 3900 de ancho.
    x = y = fila = ancho = 0
    lugares = []
    for _, _, img in cuadros:
        if x + img.width + 2 > 3900:
            x, y, fila = 0, y + fila + 2, 0
        lugares.append((x, y))
        x += img.width + 2
        fila = max(fila, img.height)
        ancho = max(ancho, x)
    alto = y + fila
    assert alto <= 4096, alto
    lamina = Image.new('RGBA', (ancho, alto))
    frames = {}
    for (nombre, c, img), (x, y) in zip(cuadros, lugares):
        lamina.paste(img, (x, y))
        frames[nombre] = {**c, 'frame': {'x': x, 'y': y, 'w': img.width, 'h': img.height}}
    salida = os.path.join(assets, 'desfile', f'gente@{escala}')
    lamina.save(salida + '.webp', 'WEBP', quality=86, method=4, alpha_quality=95)
    with open(salida + '.json', 'w', encoding='utf8') as f:
        json.dump({'frames': frames, 'meta': {'image': f'gente@{escala}.webp', 'format': 'RGBA8888', 'size': {'w': ancho, 'h': alto}, 'scale': '1', 'displayScale': 1 / escala, 'smooth': True}}, f, separators=(',', ':'))
    print(f'  desfile/gente@{escala}.webp: {ancho}x{alto}, {os.path.getsize(salida + ".webp") // 1024} KB')
