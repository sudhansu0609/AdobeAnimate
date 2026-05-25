import sys
import os
import struct
import math

def read_wav(file_path):
    """
    Reads a WAV file by parsing its RIFF chunks manually.
    Avoids wave.Error limitations with IEEE float and extensible formats.
    """
    with open(file_path, 'rb') as f:
        riff_header = f.read(12)
        if len(riff_header) < 12 or riff_header[0:4] != b'RIFF' or riff_header[8:12] != b'WAVE':
            raise ValueError("Not a valid RIFF/WAVE file")
            
        chunk_list = []
        file_size = os.path.getsize(file_path)
        while f.tell() < file_size:
            chunk_header = f.read(8)
            if len(chunk_header) < 8:
                break
            chunk_id = chunk_header[0:4]
            chunk_size = struct.unpack('<I', chunk_header[4:8])[0]
            
            # Read chunk data
            chunk_data = f.read(chunk_size)
            # Handle padding byte if chunk_size is odd
            if chunk_size % 2 == 1:
                f.read(1) # consume padding byte
                
            chunk_list.append((chunk_id, chunk_data))
            
    return chunk_list

def parse_fmt(fmt_data):
    """
    Parses the format chunk. Correctly maps WAVE_FORMAT_EXTENSIBLE formats.
    """
    if len(fmt_data) < 16:
        raise ValueError("Invalid fmt chunk size")
        
    format_tag, num_channels, sample_rate, byte_rate, block_align, bits_per_sample = struct.unpack('<HHIIHH', fmt_data[:16])
    
    # Check for WAVE_FORMAT_EXTENSIBLE (0xFFFE / 65534)
    if format_tag == 65534:
        if len(fmt_data) < 40:
            raise ValueError("Invalid extensible fmt chunk size")
        # SubFormat GUID is at offset 24
        # First 2 bytes of SubFormat GUID represent the actual format tag (e.g. 1 for PCM, 3 for IEEE Float)
        subformat_tag = struct.unpack('<H', fmt_data[24:26])[0]
        format_tag = subformat_tag
        
    return {
        'format_tag': format_tag,
        'num_channels': num_channels,
        'sample_rate': sample_rate,
        'block_align': block_align,
        'bits_per_sample': bits_per_sample
    }

def process_data(data_bytes, fmt, threshold_db, chunk_ms):
    """
    Processes the raw data bytes in chunks and silences sections below threshold_db.
    """
    format_tag = fmt['format_tag']
    num_channels = fmt['num_channels']
    sample_rate = fmt['sample_rate']
    block_align = fmt['block_align']
    bits_per_sample = fmt['bits_per_sample']
    
    # Determine max value and offset based on format
    if bits_per_sample == 8:
        max_val = 127.5
        offset = 128
    elif bits_per_sample == 16:
        max_val = 32768.0
        offset = 0
    elif bits_per_sample == 24:
        max_val = 8388608.0
        offset = 0
    elif bits_per_sample == 32:
        if format_tag == 3: # float
            max_val = 1.0
            offset = 0
        else: # pcm
            max_val = 2147483648.0
            offset = 0
    else:
        raise ValueError(f"Unsupported bits per sample: {bits_per_sample}")
        
    threshold_amp = max_val * (10 ** (threshold_db / 20.0))
    
    chunk_frames = int(sample_rate * (chunk_ms / 1000.0))
    chunk_size = chunk_frames * block_align
    
    output_bytes = bytearray()
    
    for offset_idx in range(0, len(data_bytes), chunk_size):
        chunk = data_bytes[offset_idx:offset_idx + chunk_size]
        if len(chunk) == 0:
            break
            
        actual_frames = len(chunk) // block_align
        sample_count = actual_frames * num_channels
        
        if sample_count == 0:
            output_bytes.extend(chunk)
            continue
            
        samples = []
        if bits_per_sample == 8:
            unpacked = struct.unpack(f"<{sample_count}B", chunk[:sample_count])
            samples = [v - offset for v in unpacked]
        elif bits_per_sample == 16:
            samples = struct.unpack(f"<{sample_count}h", chunk[:sample_count * 2])
        elif bits_per_sample == 24:
            # 24-bit PCM parsing (3 bytes per sample)
            for i in range(0, sample_count * 3, 3):
                if i + 3 <= len(chunk):
                    val = int.from_bytes(chunk[i:i+3], byteorder='little', signed=True)
                    samples.append(val)
        elif bits_per_sample == 32:
            if format_tag == 3:
                samples = struct.unpack(f"<{sample_count}f", chunk[:sample_count * 4])
            else:
                samples = struct.unpack(f"<{sample_count}i", chunk[:sample_count * 4])
                
        # Calculate RMS
        if len(samples) > 0:
            sum_sq = sum(float(v) ** 2 for v in samples)
            rms = math.sqrt(sum_sq / len(samples))
        else:
            rms = 0.0
        
        # Noise Gate decision
        if rms < threshold_amp:
            # Write absolute silence
            if bits_per_sample == 8:
                silence = struct.pack(f"<{sample_count}B", *([128] * sample_count))
            elif bits_per_sample == 16:
                silence = struct.pack(f"<{sample_count}h", *([0] * sample_count))
            elif bits_per_sample == 24:
                silence = b'\x00' * (sample_count * 3)
            elif bits_per_sample == 32:
                if format_tag == 3:
                    silence = struct.pack(f"<{sample_count}f", *([0.0] * sample_count))
                else:
                    silence = struct.pack(f"<{sample_count}i", *([0] * sample_count))
            
            # Align padding exactly
            if len(silence) < len(chunk):
                silence += b'\x00' * (len(chunk) - len(silence))
            output_bytes.extend(silence[:len(chunk)])
        else:
            output_bytes.extend(chunk)
            
    return bytes(output_bytes)

def write_wav(file_path, chunk_list):
    """
    Writes a list of chunks back to a WAV file, preserving chunk alignment and padding.
    """
    total_riff_size = 4
    for chunk_id, chunk_data in chunk_list:
        total_riff_size += 8 + len(chunk_data)
        if len(chunk_data) % 2 == 1:
            total_riff_size += 1
            
    with open(file_path, 'wb') as f:
        f.write(b'RIFF')
        f.write(struct.pack('<I', total_riff_size))
        f.write(b'WAVE')
        
        for chunk_id, chunk_data in chunk_list:
            f.write(chunk_id)
            f.write(struct.pack('<I', len(chunk_data)))
            f.write(chunk_data)
            if len(chunk_data) % 2 == 1:
                f.write(b'\x00')

def apply_noise_gate(input_path, output_path, threshold_db=-45.0, chunk_ms=20):
    """
    Parses and applies noise gating to the WAV file.
    """
    if not os.path.exists(input_path):
        print(f"Error: Input file '{input_path}' not found.")
        return False
        
    try:
        chunk_list = read_wav(input_path)
        
        # Locate format and data chunks
        fmt_chunk_idx = -1
        data_chunk_idx = -1
        
        for idx, (chunk_id, chunk_data) in enumerate(chunk_list):
            if chunk_id == b'fmt ':
                fmt_chunk_idx = idx
            elif chunk_id == b'data':
                data_chunk_idx = idx
                
        if fmt_chunk_idx == -1:
            print("Error: 'fmt ' chunk not found in WAV file.")
            return False
        if data_chunk_idx == -1:
            print("Error: 'data' chunk not found in WAV file.")
            return False
            
        fmt = parse_fmt(chunk_list[fmt_chunk_idx][1])
        data_bytes = chunk_list[data_chunk_idx][1]
        
        print(f"  Format: {'IEEE Float' if fmt['format_tag'] == 3 else 'PCM'} ({fmt['bits_per_sample']}-bit)")
        print(f"  Channels: {fmt['num_channels']}")
        print(f"  Sample Rate: {fmt['sample_rate']} Hz")
        print(f"  Data Size: {len(data_bytes)} bytes")
        
        # Process data
        new_data_bytes = process_data(data_bytes, fmt, threshold_db, chunk_ms)
        
        # Replace and write out
        chunk_list[data_chunk_idx] = (b'data', new_data_bytes)
        write_wav(output_path, chunk_list)
        
        print(f"✓ Noise gate applied successfully!")
        print(f"  Input:  {input_path}")
        print(f"  Output: {output_path}")
        print(f"  Threshold: {threshold_db} dB")
        return True
        
    except Exception as e:
        print(f"Error processing WAV file: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("WAV DIGITAL NOISE GATE (PREPROCESSOR FOR RHUBARB)")
        print("Usage:   python wav_noise_gate.py <input.wav> [threshold_db]")
        print("Example: python wav_noise_gate.py dialogue.wav -48")
        sys.exit(1)
        
    input_file = sys.argv[1]
    db_thresh = -45.0
    
    if len(sys.argv) >= 3:
        try:
            db_thresh = float(sys.argv[2])
        except ValueError:
            print(f"Warning: Invalid threshold value '{sys.argv[2]}'. Using default -45.0 dB.")
            
    base, ext = os.path.splitext(input_file)
    if ext.lower() != ".wav":
        print("Error: This script only supports .wav audio files.")
        sys.exit(1)
        
    output_file = base + "_gated" + ext
    apply_noise_gate(input_file, output_file, db_thresh)
