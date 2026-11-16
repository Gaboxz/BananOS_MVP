# BananOS

## Estructura del proyecto

```
bananos/
├── backend/
│   ├── app/
│   │   ├── core/        # Configuración, conexión a BD, seguridad
│   │   ├── models/      # Tablas (SQLModel)
│   │   ├── schemas/     # Entrada y salida de la API (Pydantic)
│   │   ├── api/
│   │   │   └── routes/  # Endpoints
│   │   └── services/    # Reglas de negocio
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/         # Llamadas al backend
│       ├── components/
│       └── pages/
├── database/
│   ├── migrations/      # Migraciones (Alembic)
│   └── seed/            # Datos de prueba
└── docs/                # ERS, diagramas, fichas
```
