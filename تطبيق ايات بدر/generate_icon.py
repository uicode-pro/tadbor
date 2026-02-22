import struct
import zlib
import os

def make_png(width, height, color):
    # PNG signature
    png = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr = b'IHDR' + struct.pack('!IIBBBBB', width, height, 8, 2, 0, 0, 0)
    png += struct.pack('!I', len(ihdr)-4) + ihdr + struct.pack('!I', zlib.crc32(ihdr))
    
    # IDAT chunk
    # We need to prepend a filter type byte (0) to each scanline
    # data is (r, g, b)
    line_data = b'\x00' + bytes(color) * width
    raw_data = line_data * height
    compressed = zlib.compress(raw_data)
    idat = b'IDAT' + compressed
    png += struct.pack('!I', len(idat)-4) + idat + struct.pack('!I', zlib.crc32(idat))
    
    # IEND chunk
    iend = b'IEND'
    png += struct.pack('!I', 0) + iend + struct.pack('!I', zlib.crc32(iend))
    
    return png

if __name__ == '__main__':
    os.makedirs('assets', exist_ok=True)
    # Gold-ish color: #fbbf24 -> (251, 191, 36)
    with open('assets/icon.png', 'wb') as f:
        f.write(make_png(512, 512, (251, 191, 36)))
        
    print("Icon generated.")
