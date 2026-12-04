# Guidebellum

An unofficial reference for [Mechabellum](https://store.steampowered.com/app/669330/Mechabellum/), built to make the game easier to learn. Every unit, tech, item, reinforcement card and specialist is on a page you can read outside a match.

![The unit grid with the filter and sort controls above it and one tech tooltip open](docs/screenshots/home.webp)

## The game

Mechabellum is an auto-battler made by Game River and published by Dreamhaven. It left early access in September 2024.

Each round, both players spend supply on units, upgrades and tech, place their army on their own half of the battlefield, and then watch the two sides fight with no further input. The loser of the round takes damage, and the match ends when one side runs out of HP. It is played 1v1 or 2v2, and there is a free-for-all and a survival mode as well.

Because you see the other army after every round, most of the game is about answering it. Every unit is good against some things and folds to others, and a single tech or item can turn a matchup around.

## Why this site exists

Mechabellum is quick to pick up and slow to understand. The rules fit in a paragraph. What takes time is everything you are expected to know while you play:

- 33 units, each with its own stats and tags and between five and ten techs, 241 techs in all
- 26 items a unit can mount, with rules about which units can carry which
- 131 reinforcement cards that can be offered between rounds
- 16 specialists and 29 starting lineups a match can open with

The game explains all of it, but mostly at the moment you have to decide: in a tooltip, on a card, with the round timer running. A new player ends up choosing between things they are reading for the first time, and losing to things they have never seen.

Guidebellum is my attempt to lower that barrier. It lays the same information out on plain pages that you can browse, filter and sort with no clock running. You can look up what a unit does before you buy it, check what a tech costs, or work out after a loss what the thing that beat you was.

It is written for people who are new to the game. It should be just as useful to anyone who wants a number without starting a match to find it.

## What the site has

### Units

The home page lists all 33 units as cards, in the order of the game's collection screen. Each card shows the unit's techs. Hover one to see what it does and what it costs.

Above the cards is a filter menu with the game's tags and the six unit costs. Tick Air and Anti-Aerial, say, and only the units with both tags stay. Tags a unit gains from a tech count too.

The cards can also be sorted by any stat, highest first or lowest first: cost, HP, speed, ATK, splash range, attack interval, range or target. While a sort is on, each card shows its value for that stat.

Every unit has its own page with:

- the units it is strong against and weak against, at the top
- its stats as the game shows them, with a stepper from level 1 to 9 so you can see how HP and attack grow
- the formation the squad deploys in and how many squares of the grid it takes up
- its tags, such as Swarm or High Speed, each with the game's explanation (tags a unit only gets from a tech are marked)
- every tech with its cost and effect
- the items the unit can mount in 1v1 and 2v2
- the upgrade cards for that unit that can be offered between rounds

![Stats, tech and items on a unit page](docs/screenshots/unit.webp)

Techs are listed in the same order everywhere. The ones many units share come first, so Range Enhancement sits in the same spot on every unit that has it, and a unit's own techs follow.

### Powers and Upgrades

Between rounds the game offers both players the same reinforcements, and each picks one. One page lists every card that can come up in 1v1 and 2v2, 131 of them in five groups:

- Battlefield Powers, the abilities the commander uses on the battlefield
- Army Upgrades, which change every unit or a whole class of them
- Unit Upgrades, which change one unit and are listed under it
- Supply and Support: supply, deployment and devices
- Equipment, the items to mount on a unit

Each card has the game's description and the cost, and says so when it is only offered in some rounds. A filter narrows the page by category and cost. What the Research Center and the Command Center sell is not on the page.

![Army upgrades and the first unit upgrades on the powers and upgrades page](docs/screenshots/upgrades.webp)

### Specialists

The 16 specialists a match can open with, each with what it does and how much HP it adds or takes away. Below them are the 29 starting lineups, which change the starting HP as well. Pick a specialist and a mode to see the HP each lineup would start you on.

![The specialist cards, each with its effect and its change to the starting HP](docs/screenshots/specialists.webp)

### Counter lists

The strong against and weak against lists are still empty. The game has no counter table to import, so they have to be written by hand, and that work has not landed yet.

## Where the data comes from

Stats, techs, tags, items, powers, upgrades, specialists, lineups and all artwork are taken from the game's own files, version 2.1.0.3, instead of being typed in by hand. The game is patched often, so check that version against yours before trusting a number.

Fifteen items in those files are left out. The game allows them in 1v1 and 2v2, yet nothing in such a match gives them, neither a card nor a specialist. They are most likely the items of the Experimental Equipment rule in Rift mode, a link the files do not spell out.

Two numbers are worked out from those files instead of read off them. A reinforcement card with no price of its own is priced by its level, using the game's price table. The starting HP adds the specialist's change and the lineup's change to the base HP of the mode.

The matchups are the exception. They are opinion, and they are kept in a separate file for that reason.

## Built with

- [Next.js](https://nextjs.org) 16 with the App Router. Every page is prerendered at build time.
- React 19 and TypeScript.
- [Tailwind CSS](https://tailwindcss.com) 4, with the utilities written in the components.
- Xolonium, the display typeface the game itself uses, and Barlow Condensed for text.

The data is plain JSON in `data/`, read through small typed helpers in `lib/`. There is no database and no API.

## Running it locally

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the site for production |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |

## Project layout

```
app/          the unit grid, one page per unit, powers and upgrades, specialists
components/   interface pieces, styled with Tailwind
data/         units, tags, items, levels, upgrades, openings and matchups as JSON
lib/          typed access to the data, the stat list and the item rules
public/       artwork and icons from the game
```

## Contributing

Issues and pull requests are welcome, especially corrections to the data.

## License

The source code in this repository is released under the [MIT License](LICENSE).

Mechabellum and all related names, artwork and game assets belong to their respective owners and are not covered by that license. This is an unofficial fan project and is not affiliated with or endorsed by the game's developer or publisher.
