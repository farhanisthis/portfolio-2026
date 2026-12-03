"""Build review images from the user's extracted frame and rendered stills."""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
VIEWPORT = (200, 248, 1400, 998)


def board(rows, output, tile_width=600, tile_height=375):
    cols = len(rows[0])
    height = tile_height + 34
    page = Image.new('RGB', (cols * tile_width, height * len(rows)), '#14111b')
    draw = ImageDraw.Draw(page)
    font = ImageFont.truetype('segoeui.ttf', 19)
    for row_index, row in enumerate(rows):
        for col_index, (name, label) in enumerate(row):
            image = Image.open(output / name).convert('RGB')
            image.thumbnail((tile_width, tile_height), Image.Resampling.LANCZOS)
            x, y = col_index * tile_width, row_index * height
            page.paste(image, (x + (tile_width-image.width)//2, y + (tile_height-image.height)//2))
            draw.text((x+12,y+tile_height+5),label,font=font,fill='#f3edf9')
    return page


def compare(output):
    reference = Image.open(output/'reference-original.png').convert('RGB').crop(VIEWPORT)
    reference.save(output/'reference-matched-viewport.png')

    # Optical comparison uses the same black backdrop and soft floor proxy.
    browser = Image.open(output/'browser-optical.png').convert('RGBA')
    background = Image.new('RGBA',(1200,750),(2,1,3,255))
    background.paste(browser.crop((0,645,1200,750)),(0,645))
    cycles = Image.open(ROOT/'cycles-raw.png').convert('RGBA')
    clay = Image.open(ROOT/'clay-raw.png').convert('RGBA')
    Image.alpha_composite(background,cycles).convert('RGB').save(output/'cycles-optical.png')
    Image.alpha_composite(Image.new('RGBA',(1200,750),(33,31,39,255)),clay).convert('RGB').save(output/'cycles-clay.png')
    cycles.save(output/'cycles-transparent.png')

    color=np.asarray(reference,dtype=np.int16)
    saturation=color.max(axis=2)-color.min(axis=2)
    mask=np.zeros((750,1200),dtype=bool)
    # Restrict the reference mask to the object area so text and gallery dots
    # do not affect it. A simple threshold can include a few halo pixels.
    mask[65:585,580:995]=(saturation[65:585,580:995]>20)&(color.max(axis=2)[65:585,580:995]>40)
    model=np.asarray(cycles)[:,:,3] > 127
    overlap=np.sum(mask & model)/np.sum(mask | model)

    def extent(pixels):
        yy,xx=np.where(pixels)
        return [int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]

    combined=np.zeros((750,1200,3),dtype=np.uint8)
    combined[:]=[21,17,29]
    combined[mask & ~model]=[163,124,240]
    combined[model & ~mask]=[255,170,104]
    combined[mask&model]=[217,212,226]
    Image.fromarray(combined).save(output/'silhouette-overlay.png')
    (output/'mask-measurements.json').write_text(json.dumps({
        'sourcePixelThreshold': {'saturationRange':20,'maximumChannel':40},
        'referenceBounds':extent(mask),
        'benchmarkBounds':extent(model),
        'intersectionOverUnion':round(float(overlap),4),
    },indent=2)+'\n',encoding='utf-8')

    board([[('reference-matched-viewport.png','Supplied shot · 0.75 s'),
            ('browser-optical.png','Three.js · benchmark')]],output).save(output/'reference-and-browser.jpg',quality=95)
    board([[('reference-matched-viewport.png','Supplied shot'),
            ('cycles-optical.png','Blender Cycles'),
            ('browser-optical.png','Three.js')],
           [('silhouette-overlay.png','Silhouette · violet reference · amber benchmark'),
            ('cycles-clay.png','Cycles · neutral clay'),
            ('browser-clay.png','Browser · neutral clay')]],output,tile_width=540,tile_height=337).save(output/'full-comparison.jpg',quality=94)
    board([[('browser-base.png','01 · Dark base'),('browser-rim.png','02 · Directed coloured rims')],
           [('browser-optical.png','03 · Optical strips and rims'),('cycles-optical.png','04 · Cycles optical benchmark')]],output).save(output/'material-and-lighting.jpg',quality=94)


if __name__=='__main__':
    compare(Path(sys.argv[1]))
