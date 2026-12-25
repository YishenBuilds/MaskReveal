# Soundtrack sources

`assets/soundtrack.wav` is synthesised entirely by these two scripts (no samples).
To rebuild it (needs Python 3, NumPy and FFmpeg):

```sh
cd tools
python3 audio.py && python3 music.py
cp out/audio_music.wav ../assets/soundtrack.wav
```

With NumPy 2.0.2 and FFmpeg 9.0.2 on macOS arm64 the output is byte-identical to
the committed file. Other versions may differ in the last bits.
