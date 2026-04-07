import os
import tempfile
from pathlib import Path
from typing import Optional

import pyttsx3
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Agri Claim TTS Service", version="1.0.0")

SUPPORTED_LANGS = {"en", "ta", "hi", "mr"}
VOICE_HINTS = {
    "en": ("english", "en-", "en_", "india", "hindi english"),
    "ta": ("tamil", "ta-", "ta_"),
    "hi": ("hindi", "hi-", "hi_"),
    "mr": ("marathi", "mr-", "mr_"),
}


class TTSRequest(BaseModel):
    text: str
    lang: Optional[str] = None


def detect_language(text: str) -> str:
    for char in text:
        cp = ord(char)
        if 0x0B80 <= cp <= 0x0BFF:
            return "ta"
        if 0x0900 <= cp <= 0x097F:
            # Devanagari script is used by Hindi and Marathi. Default to Hindi.
            return "hi"
    return "en"


def normalize_lang(text: str, lang: Optional[str]) -> str:
    requested = str(lang or "").strip().lower()
    if requested in SUPPORTED_LANGS:
        return requested
    return detect_language(text)


def pick_voice_id(engine: pyttsx3.Engine, lang: str) -> Optional[str]:
    hints = VOICE_HINTS.get(lang, ())
    for voice in engine.getProperty("voices"):
        languages = getattr(voice, "languages", []) or []
        sample = " ".join(
            [
                str(getattr(voice, "id", "")),
                str(getattr(voice, "name", "")),
                " ".join(str(item) for item in languages),
            ]
        ).lower()
        if any(hint in sample for hint in hints):
            return getattr(voice, "id", None)
    return None


def synthesize_wav(text: str, lang: str) -> bytes:
    engine = pyttsx3.init()
    voice_id = pick_voice_id(engine, lang)
    if voice_id:
        engine.setProperty("voice", voice_id)
    engine.setProperty("rate", int(os.getenv("TTS_RATE", "165")))
    engine.setProperty("volume", 1.0)

    fd, temp_path = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    wav_path = Path(temp_path)
    try:
        engine.save_to_file(text, str(wav_path))
        engine.runAndWait()
        if not wav_path.exists():
            raise RuntimeError("TTS engine did not generate audio")
        return wav_path.read_bytes()
    finally:
        try:
            wav_path.unlink(missing_ok=True)
        except Exception:
            pass


@app.get("/health")
def health():
    return {"status": "ok", "service": "tts_service"}


@app.post("/tts")
def tts(payload: TTSRequest):
    text = str(payload.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="text is required")

    lang = normalize_lang(text, payload.lang)
    if lang not in SUPPORTED_LANGS:
        lang = "en"

    try:
        wav_bytes = synthesize_wav(text, lang)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"TTS unavailable: {exc}") from exc

    headers = {
        "Content-Type": "audio/wav",
        "Content-Disposition": 'inline; filename="speech.wav"',
        "X-TTS-Lang": lang,
    }
    return StreamingResponse(iter([wav_bytes]), media_type="audio/wav", headers=headers)
