import sounddevice as sd
import numpy as np
import whisper
import queue
import json
import threading
import tempfile
import wave
import os

class VoiceService:
    def __init__(self, model_size="base"):
        """
        Inicializar servicio de voz con Whisper
        model_size: 'tiny', 'base', 'small', 'medium', 'large'
        - tiny: más rápido, menos preciso
        - base: buen balance velocidad/precisión (recomendado)
        - small: mejor precisión, un poco más lento
        """
        print(f"🔄 Cargando modelo Whisper '{model_size}'...")
        self.model = whisper.load_model(model_size)
        self.sample_rate = 16000
        self.audio_queue = queue.Queue()
        self.is_recording = False
        print(f"✅ Modelo Whisper '{model_size}' cargado correctamente")
        
    def record_and_transcribe(self, duration=5):
        """Grabar audio y transcribir con Whisper"""
        print("🎤 Grabando... (habla ahora)")
        
        recording = []
        
        def callback(indata, frames, time, status):
            if self.is_recording:
                recording.append(indata.copy())
        
        self.is_recording = True
        try:
            with sd.InputStream(callback=callback, channels=1, 
                              samplerate=self.sample_rate, dtype='float32'):
                sd.sleep(duration * 1000)
        finally:
            self.is_recording = False
        
        # Concatenar audio
        if not recording:
            return ""
            
        audio_data = np.concatenate(recording, axis=0).flatten()
        
        # Transcribir con Whisper
        try:
            result = self.model.transcribe(
                audio_data,
                language='es',  # Forzar español
                fp16=False,     # Para compatibilidad
                verbose=False
            )
            transcription = result["text"].strip()
            print(f"📝 Transcripción: {transcription}")
            return transcription
        except Exception as e:
            print(f"❌ Error en transcripción: {e}")
            return ""
    
    def transcribe_audio_file(self, file_path):
        """Transcribir un archivo de audio"""
        try:
            result = self.model.transcribe(
                file_path,
                language='es',
                fp16=False,
                verbose=False
            )
            return result["text"].strip()
        except Exception as e:
            print(f"❌ Error transcribiendo archivo: {e}")
            return ""
    
    def transcribe_audio_chunk(self, audio_chunk):
        """Transcribir un chunk de audio (para WebSocket)"""
        try:
            # Convertir bytes a numpy array
            audio_np = np.frombuffer(audio_chunk, dtype=np.int16).astype(np.float32) / 32768.0
            
            # Usar Whisper para transcribir
            result = self.model.transcribe(
                audio_np,
                language='es',
                fp16=False,
                verbose=False
            )
            return result["text"].strip()
        except Exception as e:
            print(f"❌ Error en transcripción de chunk: {e}")
            return ""
    
    def save_audio_to_temp_file(self, audio_data, sample_rate=16000):
        """Guardar audio en archivo temporal para Whisper"""
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_file:
            with wave.open(tmp_file.name, 'wb') as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)  # 16-bit
                wav_file.setframerate(sample_rate)
                wav_file.writeframes((audio_data * 32767).astype(np.int16).tobytes())
            return tmp_file.name