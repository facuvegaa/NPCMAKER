import edge_tts
import asyncio
import os
import uuid
from pathlib import Path
import subprocess
import platform

class TTSService:
    def __init__(self, output_dir="temp_audio/tts_output"):
        """
        Inicializa el servicio TTS usando edge-tts (Microsoft Edge TTS)
        """
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
        # Voces disponibles en español
        self.voices = {
            "hombre": "es-ES-AlvaroNeural",      # Voz masculina
            "mujer": "es-ES-ElviraNeural",       # Voz femenina
            "anciano": "es-ES-AlonsoNeural",     # Voz masculina mayor
            "anciana": "es-ES-MariaNeural",      # Voz femenina mayor
            "joven": "es-ES-NilNeural",          # Voz joven masculina
            "joven_f": "es-ES-EstrellaNeural"    # Voz joven femenina
        }
        
        # Configurar el reproductor según el sistema operativo
        self.system = platform.system()
        print(f"✅ TTS Service inicializado en {self.system}")

    def speak(self, text, voice_type="hombre", play_audio=True):
        """
        Convierte texto a voz y opcionalmente lo reproduce
        
        Args:
            text (str): Texto a convertir a voz
            voice_type (str): Tipo de voz (hombre, mujer, anciano, etc.)
            play_audio (bool): Si es True, reproduce el audio inmediatamente
            
        Returns:
            dict: Información del archivo de audio generado
        """
        if not text or not text.strip():
            return {"error": "Texto vacío", "file": None}
        
        try:
            # Seleccionar la voz
            voice = self.voices.get(voice_type, self.voices["hombre"])
            
            # Generar nombre de archivo único
            filename = f"tts_{uuid.uuid4().hex[:8]}.mp3"
            filepath = self.output_dir / filename
            
            # Ejecutar edge-tts de forma síncrona
            self.run_edge_tts(text, voice, filepath)
            
            # Reproducir audio si se solicita
            audio_url = f"/temp_audio/tts_output/{filename}"
            
            if play_audio:
                self.play_audio(filepath)
            
            return {
                "success": True,
                "file": filename,
                "path": str(filepath),
                "url": audio_url,
                "voice": voice_type
            }
            
        except Exception as e:
            print(f"❌ Error en TTS: {e}")
            return {
                "success": False,
                "error": str(e),
                "file": None
            }

    async def speak_async(self, text, voice_type="hombre", play_audio=False):
        """
        Versión asíncrona de speak para usar con FastAPI
        """
        if not text or not text.strip():
            return {"success": False, "error": "Texto vacío", "file": None}
        
        try:
            # Seleccionar la voz
            voice = self.voices.get(voice_type, self.voices["hombre"])
            
            # Generar nombre de archivo único
            filename = f"tts_{uuid.uuid4().hex[:8]}.mp3"
            filepath = self.output_dir / filename
            
            # Ejecutar edge-tts de forma asíncrona
            await self.run_edge_tts_async(text, voice, filepath)
            
            # No reproducir audio en el servidor para aplicaciones web
            
            return {
                "success": True,
                "file": filename,
                "path": str(filepath),
                "url": f"temp_audio/tts_output/{filename}",
                "voice": voice_type
            }
            
        except Exception as e:
            print(f"❌ Error en TTS async: {e}")
            return {
                "success": False,
                "error": str(e),
                "file": None
            }

    async def run_edge_tts_async(self, text, voice, output_path):
        """
        Ejecuta edge-tts de forma asíncrona nativa
        """
        tts = edge_tts.Communicate(text=text, voice=voice)
        await tts.save(str(output_path))

    def run_edge_tts(self, text, voice, output_path):
        """
        Ejecuta edge-tts de forma síncrona usando asyncio
        """
        async def async_tts():
            tts = edge_tts.Communicate(text=text, voice=voice)
            await tts.save(str(output_path))
        
        # Usar el loop actual si existe, sino crear uno nuevo
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                # Si hay un loop corriendo, usar threading para ejecutar en nuevo loop
                import threading
                result = None
                exception = None
                
                def run_in_thread():
                    nonlocal result, exception
                    try:
                        asyncio.run(async_tts())
                        result = True
                    except Exception as e:
                        exception = e
                
                thread = threading.Thread(target=run_in_thread)
                thread.start()
                thread.join()
                
                if exception:
                    raise exception
            else:
                asyncio.run(async_tts())
        except RuntimeError:
            # No hay loop, crear uno nuevo
            asyncio.run(async_tts())

    def play_audio(self, filepath):
        """
        Reproduce el archivo de audio según el sistema operativo
        """
        try:
            filepath_str = str(filepath)
            
            if self.system == "Linux":
                # Para Raspberry Pi/Linux
                subprocess.run([
                    "mpg123", 
                    "-q",  # Modo silencioso
                    filepath_str
                ], check=False)
                
            elif self.system == "Darwin":  # macOS
                subprocess.run([
                    "afplay",
                    filepath_str
                ], check=False)
                
            elif self.system == "Windows":
                subprocess.run([
                    "start",
                    filepath_str
                ], shell=True, check=False)
                
            else:
                print(f"⚠️  Sistema {self.system} no soportado para reproducción automática")
                
        except Exception as e:
            print(f"⚠️  No se pudo reproducir audio: {e}")

    def get_available_voices(self):
        """
        Devuelve las voces disponibles
        """
        return list(self.voices.keys())

    def cleanup_old_files(self, max_files=20):
        """
        Limpia archivos antiguos para evitar llenar el disco
        """
        try:
            files = list(self.output_dir.glob("*.mp3"))
            files.sort(key=lambda x: x.stat().st_mtime, reverse=True)
            
            if len(files) > max_files:
                for file in files[max_files:]:
                    file.unlink()
                print(f"🧹 Limpiados {len(files) - max_files} archivos antiguos")
                
        except Exception as e:
            print(f"⚠️  Error limpiando archivos: {e}")