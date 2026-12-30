# Meme Fighters

A funny 3D one-on-one fighting game on a Philippine street: Boss Mason against Bulalord.
Play against the computer, on one keyboard, or online with a friend.

**Play:** https://kairu0123.github.io/meme-fighters/

## On your phone

On an iPhone, open the link in Safari, tap Share, then **Add to Home Screen**. On Android, tap **Install the app** in the game's menu.
Fights against the computer also work without internet.

## Online

One player taps **Play a friend online**, then **Make a room**, and sends the four-letter code or the link.
The two devices connect directly to each other. PeerJS's free public server only introduces them.

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html`: the page, camera and effects
- `fight.js`: rules, controls, computer player and menus
- `net.js`: online rooms and keeping both fights in step
- `rig.js`, `collide.js`, `power.js`, `stage.js`, `voice.js`: bodies, collisions, effects, street and sound
- `sw.js`, `manifest.webmanifest`, `icons/`: installing it on a phone
- `fonts/`: Bangers and Barlow, both under the Open Font License
- `lib/`: three.js and PeerJS, both under the MIT license
