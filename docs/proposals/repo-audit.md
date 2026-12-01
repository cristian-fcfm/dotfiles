# repo-audit

- **Estado**: borrador — se retoma cuando `pr-review` esté construida
- **Fecha**: 2026-12-01
- **Diseño**: —

## Problema

Me piden revisar repos completos de otros equipos (apps LLM y agentes sobre
datos) y decir si aguantan en producción. Sin una vara escrita, el veredicto es mi
criterio del día y sale distinto según el repo; y una auditoría sin pregunta
concreta acaba en una lista interminable que nadie prioriza. Faltas como no
correr tests en CI o versionar datos en git son justo lo que una auditoría debe
decir con evidencia.

## Apetito

2 ciclos, reutilizando las piezas de `pr-review` (niveles, baseline, aislamiento).

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 | Cristian | lanza `/skill:auditar <ruta de repo o subdirectorio>` (+) | comprueba que la sesión corre en `anthropic`; si no, para |
| V2 | agente | mapea el repo (+) | entrada, caminos críticos (prompts, tools, SQL, endpoints), tests, CI y docs |
| V3 | revisores | evalúan aislados y en solo lectura (+) | el mínimo de producción, los hechos de nivel 2 y las sugerencias, con `archivo:línea` |
| V4 | agente | redacta (+) | informe con veredicto **listo / no listo**, lo que falta para estar listo y notas privadas para Cristian |
| V5 | Cristian | revisa y entrega el informe (+) | fuera del sistema; el agente no publica nada |
| V6 | agente | cierra (+) | borra `$TMPDIR`; propone gaps anonimizados |

## Solución y patrón

Una auditoría que responde una sola pregunta, «¿está listo para producción?»,
contra una vara escrita. Patrón: **production readiness review** con rúbrica
(inspirada en ML Test Score, adaptada a apps LLM) sobre el mismo scatter-gather
aislado de `pr-review`.

## Decisiones clave

1. **Veredicto listo / no listo** y lista de lo que falta — la pregunta acota la
   auditoría; lo `blocking` es a la vez el feedback para el equipo.
2. **Bloquean el veredicto**:
   - el nivel 1: un checklist oficial de paso a producción, si existe, que
     reemplaza el mínimo;
   - el nivel 2: secretos y datos personales o confidenciales en git, y el
     baseline OWASP;
   - el **mínimo de 5 puntos**: tests de los caminos críticos y un CI que los
     corra, un README para correr y desplegar, un lockfile, logs sin datos
     personales, y evals o casos de regresión del LLM (`agentes-fiabilidad-01`).

   El resto es `non-blocking`.
3. **Excepción visible**: los evals bloquean aquí y no en un PR — el veredicto
   necesita vara mínima; la decisión 1 de `pr-review` responde otra pregunta.
4. **Reutiliza** `NIVELES.md`, `BASELINE-LLM.md` y el aislamiento de
   `pr-review` (solo lectura, `--no-context-files`, Anthropic fijado).
5. **Solo lectura**: se verifica que tests y CI existan y cubran, no que pasen.
6. **Entrada: una ruta**; en un repo grande, primero el mapa y luego
   profundizar en los caminos críticos. Revisores en `anthropic/claude-opus-5-5`.
7. **Informe efímero**: vive en `$TMPDIR` y lo entrega Cristian. Los secretos se
   señalan por ubicación, nunca por valor, con la recomendación de rotarlos. Al
   vault solo llegan gaps anonimizados.

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | veredictos sin vara, distintos en cada repo |
| Feedback sin veredicto | sin pregunta guía, la lista no se prioriza |
| Puntaje comparable entre repos | no es el caso real hoy; obliga a rúbrica cerrada |
| Toda la rúbrica bloquea | ruido: todo es urgente y nada lo es |
| Solo bloquean niveles 1–2 | un repo sin tests ni CI saldría «listo» |

## Riesgos aceptados

- Si el mapa no identifica bien los caminos críticos, el veredicto «listo» puede
  ser falso — acepta Cristian; mitigación: el mapa va en el informe y él lo revisa.
- El mínimo de 5 puntos es *ad hoc* hasta que aparezca un checklist oficial —
  acepta Cristian.

## Fuera de alcance

- Puntaje comparable entre repos — reabrir si me piden evaluar varios a la vez.
- Ejecutar tests, evals o el propio repo.
- Checklist de ML clásico — mismo `YAGNI:` que `pr-review`.
- Publicar el informe (issues, comentarios) o guardar el detalle en el vault.

## Criterios de aceptación

- [ ] **V1**: con la sesión fuera de `anthropic`, para antes de leer el repo.
- [ ] **V2**: el informe incluye el mapa de caminos críticos con rutas.
- [ ] **V3**: ningún paso ejecuta código del repo; los revisores corren sin `bash` y sin el `AGENTS.md` del repo en sus instrucciones.
- [ ] **V4**: un repo al que le falte cualquiera de los 5 puntos sale «no listo», con ese punto en lo que falta.
- [ ] **V4**: todo `blocking` lleva `archivo:línea` (o commit) y su fuente; un secreto aparece por ubicación, nunca por valor.
- [ ] **V4**: con un checklist oficial presente, el veredicto se juzga contra él y no contra el mínimo.
- [ ] **V6**: al cerrar no queda nada en `$TMPDIR` y solo los gaps confirmados llegan al vault.
- [ ] **Viaje**: en un repo personal de prueba sin CI y con un SQL por f-string, sale «no listo» con ambos en lo que falta.

## Preguntas abiertas

- ¿Existe un checklist oficial de paso a producción en mi área? Lo averigua
  Cristian por el canal formal; no bloquea el diseño.
- ¿Se mira también la configuración de GitHub (protección de ramas, checks
  requeridos)? Resuelve Cristian al retomarla.
- ¿Cómo se buscan secretos en el historial sin ejecutar nada del repo ni
  instalar herramientas? Se resuelve en el diseño.

## Referencias

- `docs/proposals/pr-review.md` y `docs/design/pr-review.md` (D1, D2, D5).
- [ML Test Score](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/) · [OWASP LLM Top 10 2025](https://genai.owasp.org/llm-top-10/)
- Gap en `aprendizaje.yaml` (2026-12-01): preparación para producción de sistemas ML/LLM.

## Revisiones

- **2026-12-01** — nace como borrador; se retoma tras construir `pr-review`.
