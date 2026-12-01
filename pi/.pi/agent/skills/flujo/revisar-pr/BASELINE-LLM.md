# Baseline de revisión — Apps LLM, agentes y datos

Guía de detección para el eje Estándares en cambios que tocan prompts, llamadas
a modelos, grafos de agentes o acceso a datos. Cada entrada indica qué buscar en
el diff, su nivel de autoridad según `NIVELES.md` y la fuente pública que se
cita en el comentario.

Fuentes de referencia:
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/)
- [Google Cloud BigQuery — Parameterized queries](https://cloud.google.com/bigquery/docs/parameterized-queries)
- *Building Applications with AI Agents* (O'Reilly), cap. 2.

## Nivel 2 — Hechos técnicos de riesgo (`issue (blocking)` si están verificados)

### LLM01 — Prompt Injection

- **Qué buscar en el diff**: entrada de usuario, resultado de una tool externa o
  fragmentos recuperados por RAG interpolados directamente dentro del system
  prompt o mezclados con instrucciones sin delimitación ni separación de roles
  (`system` vs `user`/`tool`).
- **Nivel**: Nivel 2.
- **Fuente a citar**: OWASP LLM Top 10 2025 — LLM01:2025 Prompt Injection
  (`https://genai.owasp.org/llmrisk/llm01-prompt-injection/`).

### LLM02 y LLM07 — Datos sensibles o secretos en prompts y logs

- **Qué buscar en el diff**: PII, credenciales, tokens o contenido confidencial
  enviados al proveedor del modelo sin filtrado previo, volcados en trazas/logs
  de observabilidad (LLM02), o incrustados en system prompts como secretos o
  reglas internas que no deben filtrarse al usuario (LLM07).
- **Nivel**: Nivel 2.
- **Fuente a citar**: OWASP LLM Top 10 2025 — LLM02:2025 Sensitive Information
  Disclosure / LLM07:2025 System Prompt Leakage
  (`https://genai.owasp.org/llm-top-10/`).

### LLM05 — Improper Output Handling

- **Qué buscar en el diff**: texto generado por el modelo pasado sin validación
  estricta a un sumidero de ejecución o consulta: SQL ejecutado desde texto
  libre, `json.loads` sin validar contra un schema Pydantic/JSON Schema en el
  borde, comandos de shell, `eval`/`exec` o HTML renderizado sin escapar.
- **Nivel**: Nivel 2.
- **Fuente a citar**: OWASP LLM Top 10 2025 — LLM05:2025 Improper Output Handling
  (`https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/`).

### LLM06 — Excessive Agency

- **Qué buscar en el diff**: tools de LangGraph/agentes expuestas con más
  alcance o privilegios de los que la tarea requiere (escritura o borrado cuando
  basta lectura, consultas arbitrarias en lugar de operaciones acotadas, acciones
  destructivas o externas sin puerta de confirmación humana).
- **Nivel**: Nivel 2.
- **Fuente a citar**: OWASP LLM Top 10 2025 — LLM06:2025 Excessive Agency
  (`https://genai.owasp.org/llmrisk/llm062025-excessive-agency/`).

### LLM10 — Unbounded Consumption

- **Qué buscar en el diff**: llamadas a modelos o bucles de agentes sin cotas
  explícitas: clientes LLM/HTTP sin `timeout`, generaciones sin `max_tokens`,
  grafos LangGraph sin `recursion_limit` o bucles de reintento sin tope ni
  backoff.
- **Nivel**: Nivel 2.
- **Fuente a citar**: OWASP LLM Top 10 2025 — LLM10:2025 Unbounded Consumption
  (`https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/`).

### SQL dinámico sin parámetros

- **Qué buscar en el diff**: consultas SQL armadas con `f"..."`, `.format()` o
  concatenación de cadenas con valores externos o generados por el modelo, en
  lugar de consultas parametrizadas — en BigQuery, `QueryJobConfig(query_parameters=...)`
  con `ScalarQueryParameter`/`ArrayQueryParameter`; en DB-API/SQLAlchemy,
  placeholders vinculados. (Si un identificador de tabla/columna no admite
  parámetro, exigir allowlist cerrada antes de interpolar.)
- **Nivel**: Nivel 2.
- **Fuente a citar**: Google Cloud BigQuery — Running parameterized queries
  (`https://cloud.google.com/bigquery/docs/parameterized-queries`) y OWASP SQL
  Injection Prevention.

## Nivel 3 — Fiabilidad y evolucionabilidad (`suggestion (non-blocking)`)

### Cambios de comportamiento del agente sin evidencia ni eval

- **Qué buscar en el diff**: cambios en system/user prompts, selección o versión
  de modelo, `temperature`/parámetros de muestreo, descripciones o esquemas de
  tools, o enrutamiento del grafo sin acompañar en el PR ni casos de evaluación
  automatizados ni ejemplos reproducibles de entrada/salida antes y después.
- **Nivel**: Nivel 3.
- **Fuente a citar**: *Building Applications with AI Agents*, cap. 2 (validación
  de agentes con tests unitarios, de integración y escenarios reales — nunca
  citar el `id` interno del vault en el comentario al autor).

YAGNI: ML clásico (leakage, skew, baseline de métricas) — techo: primer repo que entrene o evalúe modelos
