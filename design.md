# 末日生存 · design

**The moment** (0-8 s, by itself): a burning army helicopter comes in low over your head from behind, spinning, and drives into the street ahead: blast, a hundred pieces flung past you. Its wreck keeps burning in the square.

**What it is**: co-op zombie survival in an overgrown ruined town at dusk. Scavenge crates, shoot, hold out.

**Loop**: wake in the square -> move or fire wakes the horde -> wave comes 8 s later from the town's edge -> shoot (开枪), run to crates for ammo / med kits -> wave cleared, 10 s breath -> next wave.

**Win**: hold all 5 waves (milestone won, "活下来了"). **Lose**: go down at 0 life (milestone lost) — back on your feet at the square 1.4 s later, wave still running.

**Numbers** (all her picks):
- player life 100, heals 4/s after 6 s unhurt
- pistol: 34 per hit (3 to drop a zombie), 0.28 s between shots, starts 15 rounds
- zombie: 100 life, swipe 12 every 1.6 s within 1.5 m, pace 0.9 + 0.25/wave
- wave n: 3 + 2n zombies, one every 2.2 s, at most 8 up at once
- crates: ammo +15 or med +40, refill 40 s; 8 crates

**Open**: more weapons (shotgun, bat) in crates? night falling wave by wave? barricades?

**Decisions**
- 2025: built from the creator's brief (doomsday zombie survival, ruined overgrown town at dusk).
