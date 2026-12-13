# Silly Goose uitbreiden

Korte gids voor de volgende fase (nieuwe vijanden, bosses en moves).

## Hoe de game loopt

- `js/main.js` simuleert in vaste stappen van 1/120 s en tekent één keer per beeldverversing. Posities worden tussen twee stappen geïnterpoleerd, zodat het op 60 en 120 Hz even soepel en even snel is.
- Een treffer zet een korte hit-stop (een paar bevroren frames), laat de camera schudden en het geraakte personage trillen. De waarden staan in `FightScene`, bij `hitstop = ...`.
- `js/fighter.js` onthoudt aanvalsknoppen `INPUT_BUFFER` seconden. Een knop die net te vroeg is ingedrukt, komt er dus alsnog uit.

## Animatie (`js/art.js`)

- `poseOf(f)` zegt waar elk lichaamsdeel *heen wil* (bijv. `reach`, `heavy`, `crouch`, `block`).
- `animatedPose(f)` laat de pose daar vloeiend naartoe bewegen. Aanvallen hebben een opbouw (negatieve waarde), een snelle klap en een rustiger herstel.
- Een nieuwe move: voeg hem toe aan `ATTACKS` in `fighter.js` en geef hem een `case` in `attackPose()` in `art.js`. Wil je een veeg-effect, voeg dan een regel toe aan `SWOOSH`.

## Een nieuwe vijand

1. Voeg een item toe aan `OPPONENTS` in `js/opponents.js` (naam, stage, stats, AI, specials, teksten).
2. Voeg een `LOOKS`-item toe in `js/art.js`. Je kiest kleuren (`legs`, `sleeve`, `skin`, `shoes`), maten (`h`, `shoulder`, `hip`, `legW`, `armW`) en schrijft een `torso()` en `head()`. Armen, benen (met knieën), handen, schoenen, loopcyclus, schaduw en squash/stretch krijg je automatisch.
   - Handig: `baggy`, `legStripe`, `legCuff` (joggingbroek), `sleeveTop` (t-shirtmouw), `patch` (elleboogstukken), `cuff`, `bell` (wijde mouwen), `hunch` (voorover), `guard` (vuisten omhoog), `noLegs` (mantel).
3. Voeg een `ULTIMATES`-item toe in `main.js` voor de eigen super.
4. Bekijk het resultaat met de galerij: `?scene=gallery&pose=idle` (ook `walk`, `light`, `heavy`, `uppercut`, `low`, `block`, `hit`, `jump`, `crouch`, `ko`, `win`; met `&phase=startup` of `recovery`).

## Testen

`node --test tests/*.test.mjs`. Debug-links: `?scene=fight&stage=5`, `?scene=ending`, `?scene=memories`, `?scene=gallery`.

## Moves (13 dec)

- Nieuw voor iedereen: sweep (← + SLAP, laag), Honk Slam (→ + SLAP, overhead), worp (BLOCK + PECK, onblokbaar), breaker (→ + BLOCK tijdens een combo, ½ meter), amplified HONK (BLOCK + HONK, ¼ meter). Laag blokken = ↓ + BLOCK. In `ATTACKS` betekent `hits: 'low'` dat je laag moet blokken en `hits: 'overhead'` dat je hoog moet blokken.
- Pamela (`PAMELA_MOVES` in `fighter.js`, logica in `updateAssists` in `combat.js`, tekening in `drawPamela` in `art.js`): niets = pounce, ↑ = val uit de lucht (stun), ↓ = haarbal (vertraagt), ← = dutje (houdt projectielen tegen).
- FINISH THEM: bij de beslissende K.O. tegen een gewone vijand geeft ↓ → HONK een SILLYALITY (vijand wordt cadeau ingepakt). Teksten per vijand in `SILLY_LINES` in `main.js`. Niet bij Toerna en Nathan (Nathan heeft zijn eigen finale).
