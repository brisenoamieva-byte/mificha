# Plantilla WhatsApp · partido domingo

Hábito semanal para que tutores actualicen rendimiento en 30 segundos.

## Meta Business — crear plantilla

- **Nombre:** `partido_domingo`
- **Categoría:** Utilidad (si Meta recomienda Marketing, usar Marketing)
- **Idioma:** Español (México) `es_MX`

### Cuerpo

```
Hola {{1}}. ¿Cómo le fue a {{2}} el fin de semana?

Anota goles, asistencias o minutos en 30 segundos:
{{3}}

MiFicha · tu ficha al día
```

### Muestras

- `{{1}}`: Paulina
- `{{2}}`: Maximiliano
- `{{3}}`: `https://www.mificha.mx/fut/entrar?next=%2Ffut%2Ftutor%3Fclaim_code%3DMF-94ENH%26step%3Drendimiento`

El deep link abre el paso **Rendimiento** (`step=rendimiento` / `#fin-de-semana`).

## Envío

```bash
node tmp/send-partido-domingo.mjs dry-run
node tmp/send-partido-domingo.mjs test
node tmp/send-partido-domingo.mjs all
```

Audiencia: fichas reclamadas con WhatsApp (no pending). Tras aprobar la plantilla en Meta, correr `all`.
