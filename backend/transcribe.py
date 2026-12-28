"""Run on demand, using one CPU model at a time."""
import sys
from faster_whisper import WhisperModel

model = WhisperModel("tiny", device="cpu", compute_type="int8", cpu_threads=2)
segments, _ = model.transcribe(sys.argv[1], beam_size=1, vad_filter=True)
print(" ".join(segment.text.strip() for segment in segments))
