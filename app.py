from fastapi import FastAPI, WebSocket, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn
import json
import os

from services.voice_service import VoiceService
from services.llm_service import LLMService
from services.tts_service import TTSService
from services.memory_service import MemoryService
import database as db

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/temp_audio", StaticFiles(directory="temp_audio"), name="temp_audio")

# Inicializar base de datos
db.init_database()

# Inicializar servicios
voice = VoiceService(model_size="base")  # Usar Whisper base
llm = LLMService()
tts = TTSService()
memory = MemoryService()

@app.get("/")
async def serve_ui():
    return FileResponse("static/index.html")

@app.get("/api/npcs")
async def get_npcs():
    return db.get_all_npcs()

@app.post("/api/npc")
async def create_npc(npc_data: dict):
    npc_id = db.create_npc(npc_data)
    return {"id": npc_id, **npc_data}

@app.get("/api/pcs")
async def get_pcs():
    return db.get_all_pcs()

@app.post("/api/pc")
async def create_pc(pc_data: dict):
    pc_id = db.create_pc(pc_data)
    return {"id": pc_id, **pc_data}

@app.post("/api/transcribe")
async def transcribe_audio():
    """Captura audio y transcribe"""
    text = voice.record_and_transcribe()
    return {"text": text, "status": "success"}

@app.post("/api/generate")
async def generate_response(data: dict):
    """Genera respuesta del NPC con memoria"""
    npc_id = data["npc_id"]
    pc_id = data.get("pc_id")
    player_text = data["player_text"]
    
    # Obtener contexto de memoria
    context = memory.get_conversation_context(npc_id, pc_id)
    
    # Generar respuesta
    response = llm.generate_response(npc_id, context, player_text)
    
    # Guardar en memoria
    memory.log_interaction(npc_id, pc_id, player_text, response)
    
    return {"response": response}

@app.post("/api/speak")
async def speak_text(data: dict):
    """Convierte texto a voz"""
    result = await tts.speak_async(data["text"])
    if result.get("success"):
        return {"file": result["file"], "status": "playing"}
    else:
        return {"file": None, "status": "error", "error": result.get("error")}

@app.websocket("/ws/voice")
async def websocket_voice(websocket: WebSocket):
    """WebSocket para audio en tiempo real"""
    await websocket.accept()
    try:
        while True:
            # Recibir audio del frontend
            audio_data = await websocket.receive_bytes()
            # Transcribir
            text = voice.transcribe_audio_chunk(audio_data)
            # Enviar texto de vuelta para aprobación
            await websocket.send_json({"type": "transcription", "text": text})
    except Exception as e:
        print(f"Error en WebSocket: {e}")
