# Golf Clash Optimizer — user guide

## Install
1. Download [GolfClashOptimizer.exe](https://github.com/kalt3n/golf-clash-optimizer/releases/latest/download/GolfClashOptimizer.exe) and put it in a folder of its own. There is nothing to install.
2. Open it. The app is unsigned (signing costs money), so Windows may show “Windows protected your PC”. Choose **More info → Run anyway** for this file.
3. The welcome screen asks how many bags you've unlocked, whether you want a desktop shortcut, and how you want to add your clubs. Then a short tutorial shows you around; **Skip tutorial** closes it, and Settings → **Show the tutorial** brings it back.

Your data is saved next to the .exe in `GolfClashOptimizer-data\`. Every change saves automatically, and the previous save is kept as `state.json.bak`. To move to another computer, copy the .exe and that folder together, or use Settings → Save full backup.

The desktop shortcut opens the app file where it is now. If you move the file, press Settings → **Add it again**. You aren't asked when the app file is on the desktop itself.

## Updates
Each time it starts, the app looks for a newer version on GitHub while you use it. When one is found it is downloaded and checked, and you can press **Use it now** or just carry on: it's used the next time you start. Your clubs, bags and settings are untouched.
- Only the version file and the update itself are downloaded. Nothing about you or your clubs is sent.
- Without internet the app works as usual.
- If a download is damaged it isn't installed. If a new version doesn't load, the app goes back to the previous one by itself.
- Now and then a version may need a new app file. The app says so and links to it: download it and put it in place of the old one. Your data stays where it is.
- An `updates` folder next to the .exe, or up to three folders above it, works too.

## Everyday use
The left side has eight sections. Pages of a section are tabs along the top, and the bag buttons at the top right set the bag you're working on for every bag page.
- **Home**: your bag from tee to green. Yellow buttons equip a better club you own. *What to do next* lists switches, card-ready upgrades and the closest builds for all your bags.
- **Clubs → My clubs**: level and cards *into that level* for each club: the first number on its card bar (Quarterback at level 8 showing 120/1000 → 120). Raising a level subtracts the cards used. Level 0 means locked. *Import screenshots* walks you through it: choose Apple or Android, take screenshots of Golf Bag › Clubs, get them onto your PC, and choose them or drop them into the window. They're read on your PC; nothing is uploaded. The app then asks about any card it isn't sure of, one at a time, and shows all your clubs next to what it read. Click a card to change it. Nothing is saved until you click **Save**. If iCloud.com downloads several photos as a zip, choose the zip itself: you don't have to unzip it. HEIC pictures can't be read. For those, choose **More Download Options → Most Compatible** on iCloud.com.
- **Clubs → Compare clubs**: click equipped clubs or pick 2–6 from the list, set any level, and see stats, wind per ring, every model's score, and which club each model picks and why.
- **Bags → Loadout**: equip clubs, choose the template and scoring model, apply the recommended loadout.
- **Bags → Tour bag**: pick your tour and the app chooses clubs that meet the published minimum stats of its holes. The courses are the ones in the game as of December 2026. The game swaps them every three seasons; if yours differ, remove a course with **×**, or choose **Add courses** and find it by name. Your list is kept.
- **Bags → Roadmap**: BCIS (green) is your best club now, Next BIS (amber) the closest meaningful upgrade, BIS (purple) the endgame best.
- **Bags → Upgrades**: action labels per slot and which upgrades help the most bags per card.
- **Bags → Try a bag**: test a template and model; nothing changes until you confirm **Apply**.
- **Bags → Model picks**: the club each model recommends in every slot.
- **Guides**: how to play every hole of your tour, chosen for the clubs in your bag, its template and the wind, plus guides to power slicing and dunking. Holes nobody has written about get a plan from their minimum stats, or say that nothing is published.
- **Perks**: see below.
- **Wind cards**: pick bags; preview, export PDF or print at actual size. Wind per ring = 3 − accuracy ÷ 50, times the ring number.
- **Models**: compare models, set your own CUS sliders, and see what each template is for.
- **Settings**: bags unlocked, perks, sand wedge rule, power slices, which models Compare models shows, theme, tutorial, updates, backups, imports and exports.

## Perks (WIP) (DOES NOT WORK)
Golf Clash publishes how perks work but not their names or stat values, so the app starts with none. Add each perk you see in the game with the numbers on its card, including penalties. Then:
- each bag shows the best Star, Tri and Shield set, found by checking every combination together with the best clubs;
- BCIS and Next BIS assume the best perks you own, and BIS the best of every perk you recorded;
- **Equip this set** puts them in the bag. The app never does it by itself;
- a perk you don't own shows what it would add and whether your Equipment Level opens its Perk Pool;
- *What to look for in a perk* shows which stat is worth most on each club, even before you record any.

Turn perks off in Settings → *Include perks in recommendations*.

## Tournaments
Choose the **Tournaments** template for 9-hole and 18-hole tournaments. Models → Templates → Tournaments explains what it is based on, how it tested against the other templates, and whether it changes anything for the clubs you own today.

## Short irons
A short iron must have at least 40 backspin to dunk. Clubs below that show **DUNK MIN NOT MET** and aren't recommended. Wedges, rough irons and sand wedges are eligible whatever their backspin.

## Models
- **ROB**, the default: fitted to what ten independent sources say about which club is better. Driver distance counts most.
- **TCB**: the 2019 community tier list blended with other community advice.
- **CUS**: your own sliders.

## Power slices
Off by default (Settings, Tour bag or Guides → Power slicing). When on, ROB's driver choice also learns from an expert's logged power slices, and the tour guides offer routes that need the shot. In tests it made no measurable difference to which drivers ROB prefers.

## Sand wedge rule
On by default (Settings): backspin doesn't count for sand wedges in any model, because their high pitch holds the green without it. ROB leaves it out either way.
