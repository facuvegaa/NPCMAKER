import database as db
from datetime import datetime, timedelta

class MemoryService:
    def get_conversation_context(self, npc_id, pc_id):
        """Obtener contexto de conversación previa"""
        
        context_parts = []
        
        # 1. Obtener historial reciente
        history = db.get_interaction_history(npc_id, pc_id, limit=3)
        if history:
            context_parts.append("Historial reciente:")
            for player_text, npc_response, timestamp in history:
                context_parts.append(f"Jugador: {player_text}")
                context_parts.append(f"Tú: {npc_response}")
        
        # 2. Obtener hechos conocidos
        facts = self.get_known_facts(npc_id, pc_id)
        if facts:
            context_parts.append("\nHechos que recuerdas:")
            for fact in facts:
                context_parts.append(f"- {fact}")
        
        return "\n".join(context_parts)
    
    def get_known_facts(self, npc_id, pc_id):
        """Obtener hechos importantes sobre este PJ"""
        # Esto se podría implementar con extracción automática
        # Por ahora, devolver algunos hechos de ejemplo
        return [
            "Le vendiste una espada la semana pasada",
            "Regateó exitosamente por un descuento",
            "Pertenece al Gremio de Aventureros"
        ]
    
    def log_interaction(self, npc_id, pc_id, player_text, npc_response):
        """Guardar interacción en la base de datos"""
        db.log_interaction(npc_id, pc_id, player_text, npc_response)
        
        # Extraer y guardar hechos importantes automáticamente
        self.extract_and_save_facts(npc_id, pc_id, player_text, npc_response)
    
    def extract_and_save_facts(self, npc_id, pc_id, player_text, npc_response):
        """Extraer hechos importantes de la conversación"""
        # Implementación simple: buscar palabras clave
        keywords = {
            "oro": "transacción monetaria",
            "poción": "item vendido/comprado",
            "mapa": "información compartida",
            "secreto": "información confidencial"
        }
        
        for keyword, category in keywords.items():
            if keyword in (player_text + npc_response).lower():
                # Guardar como hecho conocido
                self.save_fact(npc_id, pc_id, 
                              f"{category} relacionado con '{keyword}'")
    
    def save_fact(self, npc_id, pc_id, fact_text):
        """Guardar un hecho en la base de datos"""
        conn = db.sqlite3.connect(db.DB_FILE)
        cursor = conn.cursor()
        cursor.execute(
            """INSERT INTO known_facts (npc_id, pc_id, fact) 
               VALUES (?, ?, ?)""",
            (npc_id, pc_id, fact_text)
        )
        conn.commit()
        conn.close()