import math
import struct
import zlib

def write_png(buf, width, height, filename):
    # PNG signature
    png = b'\x89PNG\r\n\x1a\n'
    # IHDR
    ihdr = b'IHDR' + struct.pack('!IIBBBBB', width, height, 8, 6, 0, 0, 0)
    png += struct.pack('!I', len(ihdr)-4) + ihdr + struct.pack('!I', zlib.crc32(ihdr))
    # IDAT
    raw_data = b''
    for row in buf:
        raw_data += b'\x00' + row
    compressed = zlib.compress(raw_data)
    idat = b'IDAT' + compressed
    png += struct.pack('!I', len(idat)-4) + idat + struct.pack('!I', zlib.crc32(idat))
    # IEND
    iend = b'IEND'
    png += struct.pack('!I', 0) + iend + struct.pack('!I', zlib.crc32(iend))
    
    with open(filename, 'wb') as f:
        f.write(png)

def draw_icon(size=512):
    width, height = size, size
    cx, cy = width / 2, height / 2
    
    # Background: Dark Blue #0f172a (15, 23, 42)
    # Gold: #fbbf24 (251, 191, 36)
    
    buffer = []
    
    for y in range(height):
        row = bytearray()
        for x in range(width):
            # Distance from center
            dx, dy = x - cx, y - cy
            dist = math.sqrt(dx*dx + dy*dy)
            angle = math.atan2(dy, dx)
            
            # Base color (Background)
            r, g, b, a = 15, 23, 42, 255
            
            # --- Draw Octagram Star (Two squares rotated) ---
            # Parametric equation for star shape or just distance fields
            # Simple approach: Check if inside rotated squares
            
            # Square 1 (Regular)
            in_sq1 = abs(dx) < size * 0.35 and abs(dy) < size * 0.35
            
            # Square 2 (Rotated 45 deg)
            # Rotate coords by 45 deg
            rot_x = dx * math.cos(math.pi/4) - dy * math.sin(math.pi/4)
            rot_y = dx * math.sin(math.pi/4) + dy * math.cos(math.pi/4)
            in_sq2 = abs(rot_x) < size * 0.35 and abs(rot_y) < size * 0.35
            
            # Star shape is the union of these two squares? No, octagram is usually outline.
            # Let's draw an 8-pointed star using polar coords
            
            # 8 points
            n = 8
            # angle normalized 0 to 2pi
            phi = angle
            if phi < 0: phi += 2*math.pi
            
            # Star radius function
            # r(theta) = R / cos(theta - 2pi*k/n) ... simpler:
            # Vary radius between r_inner and r_outer
            
            # Simple decorative circle at edge
            if size * 0.42 < dist < size * 0.45:
                r, g, b = 251, 191, 36 # Gold ring
            
            # Star Logic
            # Angle segment
            sector = 2 * math.pi / 8
            rel_angle = (phi % sector) - (sector/2)
            
            # Star boundary
            outer_r = size * 0.35
            inner_r = size * 0.25
            
            # Interpolate radius based on angle to create sharp points
            # This is a bit complex for raw pixels, let's stick to simple geometry
            
            # Let's just draw a large letter "Quran" or Symbol
            # Drawing a crescent (Simpler)
            
            # Crescent
            cres_cx = cx
            cres_cy = cy
            cres_r = size * 0.3
            
            # Circle 1
            if dist < cres_r:
                # Circle 2 (subtractive to make crescent)
                # shift up and right
                off_x = cres_r * 0.3
                off_y = -cres_r * 0.1
                dist2 = math.sqrt((dx-off_x)**2 + (dy-off_y)**2)
                
                if dist2 > cres_r * 0.8:
                    r, g, b = 251, 191, 36 # Gold
            
            # Text placeholder (dot in center)
            if dist < size * 0.05:
                r, g, b = 251, 191, 36

            row.extend([r, g, b, a])
        buffer.append(row)
        
    return buffer

if __name__ == '__main__':
    print("Generating icon...")
    buf = draw_icon(512)
    write_png(buf, 512, 512, 'assets/icon.png')
    print("Done.")
