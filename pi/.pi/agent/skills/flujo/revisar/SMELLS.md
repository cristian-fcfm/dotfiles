# Baseline de smells (Fowler)

Baseline del eje Estándares para la detección de smells de código. Fuente:
«Refactoring» (Fowler, 2ª ed.), via `code-review` de mattpocock/skills.

## Reglas que lo acotan

1. **La regla documentada del repo siempre gana.** Si `AGENTS.md`, un ADR o una
   convención del repo piden explícitamente lo que aquí parece un smell, no es
   un hallazgo.
2. **Cada smell es un judgement call, nunca una violación dura.** Se reporta con
   severidad baja y el arreglo propuesto, no como error.

## Los 12 smells

- **Mysterious Name** — el nombre no dice qué hace o usa jerga ajena al dominio.
  → Renombrar al lenguaje del glosario (`CONTEXT.md` si existe).
- **Duplicated Code** — la misma lógica en dos sitios.
  → Extraer a una función/módulo compartido; si la duplicación es casual (dos
  dominios que evolucionan por separado), documentar por qué no se unifica.
- **Feature Envy** — una función accede más a los datos de otro módulo que a los
  suyos. → Mover la función junto a los datos que usa.
- **Data Clumps** — el mismo grupo de datos viaja siempre junto.
  → Agruparlos en un tipo/objeto propio.
- **Primitive Obsession** — un dominio rico modelado con tipos primitivos.
  → Introducir un tipo con validación/invariantes en el borde.
- **Repeated Switches** — el mismo `switch`/disparo por tipo repetido en varios
  sitios. → Polimorfismo o tabla de despacho única.
- **Shotgun Surgery** — un cambio conceptual obliga a editar muchos ficheros.
  → Consolidar la responsabilidad en un módulo.
- **Divergent Change** — un módulo cambia por motivos distintos y no
  relacionados. → Separar en módulos que cambian por una sola razón.
- **Speculative Generality** — abstracciones, flags o config "para después" que
  nadie usa todavía. → Borrarlo; es la delete-list de sobre-ingeniería.
- **Message Chains** — `a.b().c().d()`: el cliente conoce la estructura interna
  de otro. → Ocultar el delegado detrás de un método con intención.
- **Middle Man** — una clase que solo delega. → Eliminarla y llamar al real.
- **Refused Bequest** — una subclase que no quiere parte de la herencia.
  → Composición o reestructurar la jerarquía.

## Cómo reportar

Solo reporta smells **introducidos o empeorados por el diff**, no pre-existentes.
Apóyate en el punto de **Mantenibilidad** del eje: cada smell es una instancia
concreta de «¿lo entenderé en 3 meses?». Nunca lo conviertas en un bloqueo: su
severidad natural es menor y la decisión final es de Cristian.
