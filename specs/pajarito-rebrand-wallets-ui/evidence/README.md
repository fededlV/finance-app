# Browser check (`S7.2`, `S3.3`)

- **Date:** `2026-12-22`. Installed Chrome (headless), Web export of this change, every API call answered by a stub with invented data.
- **Captures:** `1440-light.png`, `1440-dark.png`, `375-light.png`, `375-dark.png`. Order, left to right and top to bottom: login, register, Inicio, Movimientos, Análisis, Billeteras, new wallet form, Ajustes, new movement, edit movement. The window is taller than a real one to show full pages.
- **Columns:** `scroll-x` is the horizontal page scroll in px. `console` counts console errors, warnings and uncaught exceptions. `beyond-edge` lists text past the right edge: the only case is the category chip row in Movimientos, which scrolls horizontally by design.
- **`SWITCH`:** the window is resized across the breakpoint on `/transacciones`; path, sidebar and bottom bar are shown before and after.

```text
ajustes      1440  dark   scroll-x=0 console=0 beyond-edge=[]
ajustes      1440  light  scroll-x=0 console=0 beyond-edge=[]
ajustes      375   dark   scroll-x=0 console=0 beyond-edge=[]
ajustes      375   light  scroll-x=0 console=0 beyond-edge=[]
analisis     1440  dark   scroll-x=0 console=0 beyond-edge=[]
analisis     1440  light  scroll-x=0 console=0 beyond-edge=[]
analisis     375   dark   scroll-x=0 console=0 beyond-edge=[]
analisis     375   light  scroll-x=0 console=0 beyond-edge=[]
billeteras   1440  dark   scroll-x=0 console=0 beyond-edge=[]
billeteras   1440  light  scroll-x=0 console=0 beyond-edge=[]
billeteras   375   dark   scroll-x=0 console=0 beyond-edge=[]
billeteras   375   light  scroll-x=0 console=0 beyond-edge=[]
editar       1440  dark   scroll-x=0 console=0 beyond-edge=[]
editar       1440  light  scroll-x=0 console=0 beyond-edge=[]
editar       375   dark   scroll-x=0 console=0 beyond-edge=[]
editar       375   light  scroll-x=0 console=0 beyond-edge=[]
form         1440  dark   scroll-x=0 console=0 beyond-edge=[]
form         1440  light  scroll-x=0 console=0 beyond-edge=[]
form         375   dark   scroll-x=0 console=0 beyond-edge=[]
form         375   light  scroll-x=0 console=0 beyond-edge=[]
inicio       1440  dark   scroll-x=0 console=0 beyond-edge=[]
inicio       1440  light  scroll-x=0 console=0 beyond-edge=[]
inicio       375   dark   scroll-x=0 console=0 beyond-edge=[]
inicio       375   light  scroll-x=0 console=0 beyond-edge=[]
login        1440  dark   scroll-x=0 console=0 beyond-edge=[]
login        1440  light  scroll-x=0 console=0 beyond-edge=[]
login        375   dark   scroll-x=0 console=0 beyond-edge=[]
login        375   light  scroll-x=0 console=0 beyond-edge=[]
movimientos  1440  dark   scroll-x=0 console=0 beyond-edge=[]
movimientos  1440  light  scroll-x=0 console=0 beyond-edge=[]
movimientos  375   dark   scroll-x=0 console=0 beyond-edge=["Salud","Servicios","Educación","Ropa"]
movimientos  375   light  scroll-x=0 console=0 beyond-edge=["Salud","Servicios","Educación","Ropa"]
nuevo        1440  dark   scroll-x=0 console=0 beyond-edge=[]
nuevo        1440  light  scroll-x=0 console=0 beyond-edge=[]
nuevo        375   dark   scroll-x=0 console=0 beyond-edge=[]
nuevo        375   light  scroll-x=0 console=0 beyond-edge=[]
register     1440  dark   scroll-x=0 console=0 beyond-edge=[]
register     1440  light  scroll-x=0 console=0 beyond-edge=[]
register     375   dark   scroll-x=0 console=0 beyond-edge=[]
register     375   light  scroll-x=0 console=0 beyond-edge=[]
SWITCH 375: /transacciones side=false bar=true -> /transacciones side=true bar=false
SWITCH 1440: /transacciones side=true bar=false -> /transacciones side=false bar=true
```
