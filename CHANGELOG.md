# Changelog

What changed in each release of Guidebellum, newest first.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). [RELEASING.md](RELEASING.md) says what each number means for this site and how a release is made.

## [Unreleased]

The site is deployed whenever a change is merged, so what is merged after a release is live before it is written up here. Until the next release, it is in [the comparison with 1.4.0][unreleased].

## [1.4.0] - 2026-12-06

A board's link is short, and a chat shows the board it leads to.

### Added

- **Board Planner.** A board's link pasted into a chat, such as Discord or Steam, shows the board itself: a picture of both sides' squads, towers and buildings, with the board's name and how many squads each side has.

### Changed

- **Board Planner.** A board's link is several times shorter. The layout is packed into a code after `/board/`, so a late fight of some forty squads makes a link of about 400 characters where it made one of 2,700. Links copied before this still open.

## [1.3.0] - 2026-12-06

Several squads can be moved at once on the Board Planner.

### Added

- **Board Planner.** Squads can be picked together and moved as one. Drag over empty ground to draw a box around them, hold Shift, Ctrl or ⌘ to click squads in and out, or press Ctrl A or ⌘ A to pick all of yours. Dragging one of them or pressing the arrow keys moves the whole group, and Delete takes it off. As in the game, the group moves only if every squad can stand where it lands; if one cannot, they all stay where they were.

### Changed

- **Board Planner.** A picked squad stands out with a white ring and a glow, and the controls under its plate stand clear of the board.

## [1.2.0] - 2026-12-05

The specialists page starts somewhere new on every visit.

### Changed

- **Specialists.** The page opens on a specialist and a starting lineup drawn by chance, a different pair on every visit, where it used to open on the same pair every time. In 2v2 the teammate is dealt a pair as well, never the same specialist or lineup as yours.

## [1.1.0] - 2026-12-05

The first changes asked for by a player who tried the site.

### Added

- **Specialists.** What a specialist hands out is shown under its description, with its picture and the round it comes in: a power with what it does, a free squad with its rank, or the items it draws from. The Missile Specialist's Heavy Missile Strike is there too, which the game never deals as a card and the site did not have.
- **Unit Lab.** Damage per second, the ATK over the attack interval, for one unit and for the whole squad.

### Changed

- **Sounds.** They are off until turned on, and the switch says so in words: "Sound Off".
- **Powers and Upgrades.** The filter narrows the cards by color, which is their level, in place of cost.

## [1.0.0] - 2026-12-05

The first release. The data is from version 2.1.0.3 of the game.

### Added

- **Units.** All 33 units as cards with their techs, a filter by tag and cost, and a sort by any stat. A unit the last balance update changed carries a mark that says what changed.
- **Unit pages.** A page for every unit: its stats from level 1 to 9, its formation and the squares it takes, its tags, its techs, the items it can mount and the upgrade cards it can be offered.
- **Counter lists.** On every unit's page, the units it is strong against and weak against, and the matchups that only hold with a tech. They are written by hand and they are opinion.
- **Powers and Upgrades.** The 131 reinforcement cards of 1v1 and 2v2 in five groups, drawn the way the game deals them, with a filter by category and cost.
- **Specialists.** The 16 specialists and the 29 starting lineups, with the HP an opening starts on, for 1v1 and for a team in 2v2.
- **Unit Lab.** A calculator for one unit. It takes a level, tech, reinforcement cards, an item, a specialist and the upgrades of the two centers, and shows the unit's panel and what it all costs.
- **Board Planner.** The deployment grid of 1v1, 2v2 and 2v2 Compact, with the towers and the buildings a match starts with. It takes squads for both sides, draws range rings that follow level, tech, items and upgrades, and keeps the layout in a link that can be shared.
- **Sounds.** The game's own two button sounds, with a switch that is remembered.
- **Accessibility.** Every page is built to level AA of WCAG 2.2 and can be used from the keyboard.

[unreleased]: https://github.com/JoaoDanielRamos/guidebellum/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.4.0
[1.3.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.3.0
[1.2.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.2.0
[1.1.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.1.0
[1.0.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.0.0
