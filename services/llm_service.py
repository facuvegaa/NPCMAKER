import requests
import json

class LLMService:
    def __init__(self, ollama_url="http://localhost:11434"):
        self.ollama_url = ollama_url
        self.model = "llama3.2:3b"  # Modelo ligero para Raspberry Pi
        
    def generate_response(self, npc_id, context, player_message):
        """Generar respuesta del NPC usando Ollama"""
        
        # Obtener personalidad del NPC desde la BD
        import database as db
        npc_info = db.get_npc_info(npc_id)  # Necesitarías implementar esta función
        
        prompt = f"""
        Eres {npc_info['name']}. {npc_info['personality']}
        
        {context}
        
        El jugador dice: "{player_message}"
        
        Responde de forma breve y natural, manteniendo tu personalidad.
        Respuesta:
        """
        
        try:
            response = requests.post(
                f"{self.ollama_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.7}
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                return result["response"].strip()
            else:
                return f"(Error con el LLM: {response.status_code})"
                
        except Exception as e:
            return f"(No se pudo generar respuesta: {str(e)})"