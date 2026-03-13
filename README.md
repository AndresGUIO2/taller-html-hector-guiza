# PokéShowdown: Grand Tournament

Una aplicación web interactiva que simula un torneo Pokémon profesional de 16 participantes, con combates tácticos por turnos y gestión de equipos.

## Objetivo
Proyecto desarrollado para el **Taller Evaluativo 1** de **Ingeniería Web**. El sistema integra la PokéAPI para ofrecer una experiencia de juego profunda, centrada en la modularidad y el diseño UI/UX premium.

## Características Avanzadas
- **Sistema de Torneo**: Bracket de eliminación directa con 16 entrenadores (Octavos, Cuartos, Semis y Final).
- **Combate por Turnos**: Cada Pokémon cuenta con 4 movimientos reales. El jugador debe seleccionar el ataque para reducir los HP del oponente.
- **Team Builder**: Interfaz lateral para gestionar un equipo de hasta 6 Pokémon. No puedes iniciar el torneo sin un equipo completo.
- **Creador de Perfil**: Modal interactivo para personalizar tu nombre de entrenador.
- **Arquitectura Robusta**: Código dividido en módulos (`api.js`, `ui.js`, `tournament.js`, `app.js`) para facilitar el mantenimiento.

## Estructura
```text
IngWeb01/
├── css/
│   └── styles.css      # Estilos premium y responsive
├── js/
│   ├── api.js          # Consumo de PokéAPI (Pokémon + Movimientos)
│   ├── ui.js           # Renderizado de Brackets, Arena y Sidebar
│   ├── tournament.js   # Lógica de emparejamientos y participantes
│   └── app.js          # Motor del juego y orquestación
└── index.html          # Estructura principal
```

## Instrucciones de Uso
1. Abre `index.html`.
2. Crea tu perfil de entrenador.
3. Busca y añade 6 Pokémon a tu equipo usando el buscador superior.
4. Haz clic en **"Iniciar Torneo"** en el sidebar.
5. ¡Lucha hasta llegar a la gran final!

## Autor
- **Hector Güiza** - [andres.guiza@udea.edu.co]
