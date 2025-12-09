#!/usr/bin/env python3
"""
Script para ejecutar la aplicación D&D NPC Assistant
"""
import uvicorn
import os

if __name__ == "__main__":
    # Configurar el puerto (usa el puerto 8000 por defecto)
    port = int(os.environ.get("PORT", 8000))
    
    # Ejecutar uvicorn con la aplicación como string
    uvicorn.run(
        "app:app",           # Import string: "nombre_archivo:variable_app"
        host="0.0.0.0",      # Escuchar en todas las interfaces
        port=port,           # Puerto
        reload=True,         # Recarga automática en desarrollo
        log_level="info",    # Nivel de log
        workers=1            # Un solo worker (suficiente para desarrollo)
    )