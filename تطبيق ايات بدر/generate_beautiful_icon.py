import math
import struct
import zlib

def write_png(buf, width, height, filename):
    # Helper to write raw RGBA buffer to PNG
    # buf is a list of bytearrays (rows), each computed as (r,g,b,a) for each pixel
    
    # 1. Signature
    png = b'\x89PNG\r\n\x1a\n'
    
    # 2. IHDR
    ihdr = b'IHDR' + struct.pack('!IIBBBBB', width, height, 8, 6, 0, 0, 0)
    png += struct.pack('!I', len(ihdr)-4) + ihdr + struct.pack('!I', zlib.crc32(ihdr))
    
    # 3. IDAT
    # Prepare scanlines: filter byte (0) + RGBA data
    raw_data = b''
    for row in buf:
        raw_data += b'\x00' + row
        
    compressed = zlib.compress(raw_data)
    idat = b'IDAT' + compressed
    png += struct.pack('!I', len(idat)-4) + idat + struct.pack('!I', zlib.crc32(idat))
    
    # 4. IEND
    iend = b'IEND'
    png += struct.pack('!I', 0) + iend + struct.pack('!I', zlib.crc32(iend))
    
    with open(filename, 'wb') as f:
        f.write(png)

def draw_star_icon(size=512):
    width, height = size, size
    cx, cy = width / 2, height / 2
    radius = size * 0.4
    
    # Create empty buffer (transparent background initially, or dark blue)
    # Background: Dark Blue #0f172a (15, 23, 42)
    bg_r, bg_g, bg_b, bg_a = 15, 23, 42, 255
    buffer = [bytearray([bg_r, bg_g, bg_b, bg_a] * width) for _ in range(height)]
    
    # Gold Color: #fbbf24 (251, 191, 36)
    fg_r, fg_g, fg_b = 251, 191, 36
    
    def set_pixel(x, y, r, g, b, alpha=255):
        if 0 <= x < width and 0 <= y < height:
            # Simple alpha blending
            idx = x * 4
            buffer[y][idx] = r
            buffer[y][idx+1] = g
            buffer[y][idx+2] = b
            buffer[y][idx+3] = alpha

    # Draw Octagram (8-pointed star)
    points = []
    for i in range(16):
        angle = i * (math.pi / 8)
        r = radius if i % 2 == 0 else radius * 0.7  # Outer and inner radius
        px = int(cx + r * math.cos(angle))
        py = int(cy + r * math.sin(angle))
        points.append((px, py))
        
    # Draw simple lines connecting points
    for i in range(len(points)):
        p1 = points[i]
        p2 = points[(i+1) % len(points)]
        
        # Bresenham's line algorithm or simple interpolation
        x1, y1 = p1
        x2, y2 = p2
        dx = abs(x2 - x1)
        dy = abs(y2 - y1)
        sx = 1 if x1 < x2 else -1
        sy = 1 if y1 < y2 else -1
        err = dx - dy
        
        thickness = 8 # Thick lines for visibility
        
        while True:
            # Draw a thick point
            for tx in range(-thickness//2, thickness//2):
                for ty in range(-thickness//2, thickness//2):
                    set_pixel(x1+tx, y1+ty, fg_r, fg_g, fg_b)
            
            if x1 == x2 and y1 == y2:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x1 += sx
            if e2 < dx:
                err += dx
                y1 += sy

    # Draw Center Circle (simplified calligraphy placeholder)
    center_r = int(radius * 0.25)
    for y in range(cy - center_r, cy + center_r):
        for x in range(cx - center_r, cx + center_r):
            if (x-cx)**2 + (y-cy)**2 <= center_r**2:
                 set_pixel(x, y, fg_r, fg_g, fg_b)

    return buffer

if __name__ == '__main__':
    buf = draw_star_icon(512)
    write_png(buf, 512, 512, 'assets/icon.png')
    print("Beautiful icon generated.")
