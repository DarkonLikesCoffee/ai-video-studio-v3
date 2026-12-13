# SQLJoinsExplainer production plan

- Style: 2D motion graphics (chosen for clarity; the subject is relational data and table relationships).
- Technique: animated SVG tables, key-link paths, result rows, and SQL code panels in a Remotion composition.
- Output: vertical 1080×1920, 30 fps, 960 frames (32 seconds).
- Palette: deep navy #091522, panel #14283B, paper #F3F7F9, cyan #56DED1, amber #FFCC75, coral #FF8277.
- Story: introduce two related tables; highlight the shared student ID; show INNER JOIN retaining matching rows; show LEFT JOIN retaining all students and using NULL for the missing grade; recap both patterns with a code example.
- Motion: table cards enter from opposite directions; matching keys connect with animated pulses; rows appear in result panels; background grid, particles and parallax curves move at separate speeds; camera scale and heading transitions are frame-driven.
- Sound: generated English Kokoro narration with word-timed captions; no music on this first test so the narration remains clear.
- Transitions: spring-driven card entrances, short cross-fade of result modes, and an animated code recap.

## Content accuracy
The example data is intentionally small:
- students: (1, Nora), (2, Omar), (3, Lina)
- grades: (1, 7.5), (3, 8.0), (4, 6.5)
- INNER JOIN returns Nora and Lina only.
- LEFT JOIN from students returns all three students; Omar's grade is NULL.

## Review goals
Judge whether the 2D scene reads clearly at phone size, whether the table keys and result differences are immediately understandable, and whether the animation feels like a polished explainer rather than static slides. Check narration/caption timing, opening/ending frames, and all scene transitions.
