# My Ooga

genXbtc, my character for [Ooga Booga Land](https://oogabooga.land).

```
ooga.json                                                    the character this repository holds
characters/rules-without-rulers/character.json               the baked character: the only file the island reads
characters/rules-without-rulers/src/rules-without-rulers.js  the editable source it is baked from
```

## Changing it

You need a checkout of [oogaboogaland](https://github.com/OogaBoogaX/oogaboogaland) beside this repository.

1. Edit the source file here, then copy it into the checkout's `src/characters/`.
2. In the checkout, run `npm run build`, then bake:
   `npm run character:bake -- rules-without-rulers ../ooga-characters/characters/rules-without-rulers/character.json`
3. Restore the checkout's own copy, then commit and push here.

Pushing the source alone changes nothing on the island: bake it first. Never edit `character.json` by hand.
The full guide is section 10 of
[make-your-ooga.md](https://github.com/OogaBoogaX/oogaboogaland/blob/rock/docs/make-your-ooga.md#10-your-own-character-repository).
