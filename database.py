import sqlite3
import json
from datetime import datetime

DB_FILE = "dnd_npc.db"

def init_database():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    # NPCs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS npcs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            voice_type TEXT DEFAULT 'hombre',
            personality TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Personajes Jugadores (PJs)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS player_characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            race TEXT,
            class TEXT,
            level INTEGER DEFAULT 1,
            background TEXT,
            notes TEXT
        )
    """)
    
    # Interacciones (Memoria)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS interactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            npc_id INTEGER,
            pc_id INTEGER,
            player_text TEXT,
            npc_response TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (npc_id) REFERENCES npcs(id),
            FOREIGN KEY (pc_id) REFERENCES player_characters(id)
        )
    """)
    
    # Hechos conocidos
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS known_facts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            npc_id INTEGER,
            pc_id INTEGER,
            fact TEXT,
            importance INTEGER DEFAULT 1
        )
    """)
    
    conn.commit()
    conn.close()

def get_all_npcs():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM npcs")
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "voice_type": r[2], "personality": r[3]} for r in rows]

def create_npc(data):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO npcs (name, voice_type, personality) VALUES (?, ?, ?)",
        (data["name"], data.get("voice_type", "hombre"), data.get("personality", ""))
    )
    npc_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return npc_id

def get_all_pcs():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM player_characters")
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "race": r[2], "class": r[3], "level": r[4], "background": r[5], "notes": r[6]} for r in rows]

def create_pc(data):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO player_characters (name, race, class, level, background, notes) VALUES (?, ?, ?, ?, ?, ?)",
        (data["name"], data.get("race", ""), data.get("class", ""), 
         data.get("level", 1), data.get("background", ""), data.get("notes", ""))
    )
    pc_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return pc_id

def log_interaction(npc_id, pc_id, player_text, npc_response):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        """INSERT INTO interactions (npc_id, pc_id, player_text, npc_response) 
           VALUES (?, ?, ?, ?)""",
        (npc_id, pc_id, player_text, npc_response)
    )
    conn.commit()
    conn.close()

def get_interaction_history(npc_id, pc_id, limit=5):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        """SELECT player_text, npc_response, timestamp 
           FROM interactions 
           WHERE npc_id=? AND pc_id=? 
           ORDER BY timestamp DESC LIMIT ?""",
        (npc_id, pc_id, limit)
    )
    rows = cursor.fetchall()
    conn.close()
    return rows

# Añade al final de database.py:

def get_npc_info(npc_id):
    """Obtener información de un NPC específico"""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM npcs WHERE id = ?", (npc_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            "id": row[0],
            "name": row[1],
            "voice_type": row[2],
            "personality": row[3]
        }
    return None

def get_all_interactions():
    """Obtener todas las interacciones (para memoria)"""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT i.*, n.name as npc_name, p.name as pc_name
        FROM interactions i
        LEFT JOIN npcs n ON i.npc_id = n.id
        LEFT JOIN player_characters p ON i.pc_id = p.id
        ORDER BY i.timestamp DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    
    return [{
        "id": r[0],
        "npc_id": r[1],
        "pc_id": r[2],
        "player_text": r[3],
        "npc_response": r[4],
        "timestamp": r[5],
        "npc_name": r[6],
        "pc_name": r[7]
    } for r in rows]