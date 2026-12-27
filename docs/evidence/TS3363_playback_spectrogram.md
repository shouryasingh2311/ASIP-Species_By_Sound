# TS3363 · Clip playback and spectrogram viewing

[Open the production workstation](https://asip-sound-review-workflow.vercel.app/) and select **Launch Synthetic Demo Mode (3 Clips)**. Choose DEMO_001 to reproduce the rising whistles below. The screenshot uses synthetic audio and provides workflow evidence only.

![DEMO_001 playing with a visible clip ID, the local audio safeguard and repeated rising whistles on the spectrogram](TS3363.png)

## What to check

1. Press Space to play or pause, R to restart and L to loop. Change playback speed between 0.5× and 1.25×. Click a whistle to seek and watch the playhead follow playback.
2. Compare Magma, Viridis and Grayscale. Switch between 8 kHz, 12 kHz and full Nyquist, then adjust the dB floor from −90 to −40 dB to change the visible noise floor.
3. The queue and viewer identify each recording by Clip ID only. The ID stays above the plot while seeking and changing display settings. The interface omits original filenames, folder paths and recording locations.

## Implementation on main

- [SpectrogramViewer.jsx](../../src/components/SpectrogramViewer.jsx) uses an HTML audio element and a temporary browser object URL. It revokes that URL when the viewer closes or switches clips.
- [spectrogram.js](../../src/lib/spectrogram.js) decodes audio locally, applies a 1,024-sample Hann window and uses a radix-2 FFT for each STFT frame. The hop starts at 256 samples and grows to limit the display to 1,200 columns. Canvas colors encode magnitude relative to the peak.
- [demoGenerator.js](../../src/lib/demoGenerator.js) builds three six-second mono WAV blobs in browser memory. Audio stays on the reviewer's device.

## Verification

The live page returned HTTP 200. Chrome played DEMO_001, rendered a nonblank STFT canvas and sought to the midpoint when the plot was clicked. The earlier production run for session `QA-1798389298357` checked playback and rendering for all three clips. Both `npm run build` and `npm test` passed on the shared base commit `9c8ad16`.
