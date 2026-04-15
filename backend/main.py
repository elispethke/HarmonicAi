"""
HarmoniqAI — Analysis API
FastAPI server that receives audio uploads and returns MusicAnalysis JSON.
"""

import logging
import os
import tempfile
import time
import uuid
import warnings
from pathlib import Path

# Suppress verbose output from Basic Pitch and TF/CoreML
logging.getLogger('basic_pitch').setLevel(logging.ERROR)
logging.getLogger('tensorflow').setLevel(logging.ERROR)
logging.getLogger('coremltools').setLevel(logging.ERROR)
warnings.filterwarnings('ignore')

from fastapi import FastAPI, File, Form, HTTPException, UploadFile # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore

from analyzer import analyze_audio

app = FastAPI(title='HarmoniqAI Analysis API', version='1.0.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['POST', 'GET'],
    allow_headers=['*'],
)


@app.get('/health')
def health() -> dict:
    return {'status': 'ok', 'service': 'harmoniqai-analysis'}


@app.post('/analyze')
async def analyze(
    audio: UploadFile = File(...),
    duration_ms: int  = Form(default=30000),
) -> dict:
    """
    Analyze an uploaded audio file.

    - **audio**: WAV, M4A, MP3 or any format supported by librosa/ffmpeg
    - **duration_ms**: recording duration in milliseconds

    Returns a MusicAnalysis-compatible JSON object.
    """
    # Validate file size (max 50 MB)
    MAX_SIZE = 50 * 1024 * 1024
    content  = await audio.read()
    if len(content) > MAX_SIZE:
        raise HTTPException(status_code=413, detail='Audio file too large (max 50 MB)')

    # Detect extension from MIME or filename
    mime = audio.content_type or ''
    filename = audio.filename or ''
    if 'wav' in mime or filename.endswith('.wav'):
        suffix = '.wav'
    elif 'm4a' in mime or filename.endswith('.m4a'):
        suffix = '.m4a'
    elif 'mp3' in mime or 'mpeg' in mime or filename.endswith('.mp3'):
        suffix = '.mp3'
    else:
        suffix = Path(filename).suffix or '.wav'

    # Write to temp file
    tmp_path = os.path.join(tempfile.gettempdir(), f'harmoniq_{uuid.uuid4().hex}{suffix}')
    try:
        with open(tmp_path, 'wb') as f:
            f.write(content)

        result = analyze_audio(tmp_path, duration_ms)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Analysis failed: {str(e)}')
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass

    return {
        'id':            f'backend_{int(time.time() * 1000)}',
        'source':        'voice',
        'createdAt':     int(time.time() * 1000),
        'key':           result['key'],
        'bpm':           result['bpm'],
        'confidence':    result['confidence'],
        'chords':        result['chords'],
        'sections':      result['sections'],
        'pitchDeviation': result['pitchDeviation'],
        'durationMs':    duration_ms,
    }
