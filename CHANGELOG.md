# Changelog

What changed in each release of Guidebellum, newest first.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). [RELEASING.md](RELEASING.md) says what each number means for this site and how a release is made.

## [Unreleased]

The site is deployed whenever a change is merged, so what is merged after a release is live before it is written up here. Until the next release, it is in [the comparison with 1.7.1][unreleased].

## [1.7.1] - 2026-12-19

Sign In and Sign Up stand out in the header, and on a phone the header is one slim bar with a menu.

### Changed

- **Accounts.** The header has Sign Up beside Sign In, Sign In in black with a bright edge and Sign Up in blue, so both stand out from the art behind them. Once you are signed in, your name sits on the black plate.
- **Site.** On a phone the header is one slim bar that stays at the top, with Sign In and a menu that holds the sections and the sound switch.

### Fixed

- **Site.** In a browser that cannot open the site's menus, such as Safari 16, a menu no longer lies open over the top of the page.

## [1.7.0] - 2026-12-17

Boards show which squads carry an item, and players can link their socials.

### Added

- **Board Planner and Strategies.** A squad that carries an item has a small gold-edged tab with the item's picture on top of it, so a board shows at a glance which squads carry one. Where something stands right above the squad, the tab sits in its corner instead.
- **Accounts.** The account page has Socials, for your X, Instagram, Twitch and YouTube. They show under your name on your player page and on each of your strategies, as links with the handle, or as the networks' marks alone on a phone.

## [1.6.2] - 2026-12-17

The site says who it is for, and who the Verified badge is for.

### Changed

- **Site.** Guidebellum is the unofficial field manual for competitive Mechabellum, in the header, the footer, the page title and the picture a shared link shows.
- **Accounts.** The Verified badge is for content creators and for players with a high MMR, preferably in the global top 200 for 1v1 or 2v2. The request on the contact page asks for your MMR too.

## [1.6.1] - 2026-12-17

Room for a longer plan, and a correction to Hacker's matchups.

### Changed

- **Strategies.** A strategy's description can be up to 4,000 characters long, twice as long as before.
- **Units.** Hacker is strong against Sledgehammer and Steel Ball, and both show Hacker among the units they are weak against.

## [1.6.0] - 2026-12-17

Mechabellum's Update 2.2 is in, on the day it came out, and the Board Planner has room to write your plan beside the board.

### Added

- **Update 2.2.** The stats, techs, prices and cards are those of the new version. The marks on the unit cards say what it changed, on seven units: Centurion, Mountain, Phantom Ray, Raiden, Stormcaller, Tarantula and Vortex.
- **Powers and Upgrades.** The three new cards: Mining Outpost, the Vanguard Module and the Dominator Module. The two modules can be tried in the Unit Lab and given to a squad on the Board Planner.
- **Board Planner.** A strategy's title is typed over the board and its description beside it, where it can be hidden. The description can have headings, lists, and words in bold and italic, and looks as it will on the strategy's page. Both are kept in your browser until you save.
- **Board Planner.** A wall can be changed on the board itself. Point at it or tap it to swap its side or remove it, and where it stood a button puts it back.

### Changed

- **Board Planner.** Your Plan is four cards: specialists, starting lineups, powers and support cards, and the army upgrades, which were under the unit list. Each opens a window to pick in, and nothing is kept until you confirm. Up to five starting lineups can be picked, and a board saved with more keeps them.
- **Board Planner.** Each player's wall has a switch beside the board: left, right or off. 2v2 Compact has one place for a wall, so there it is on or off.
- **Board Planner.** The help under the board is a short legend of what you see on it, with the keys that work there, in place of several paragraphs.
- **Board Planner.** The board stands in the middle of its space. A wide screen has a wider description and four columns of units.
- **Strategies.** Edit on your own strategy opens it in the planner right away, and Save Changes saves the board, the title and the description together.
- **Strategies.** The list shows the strategies of every update together. The tag on each says which update it was created in, and keeps saying so when its author changes it.

### Removed

- **Board Planner.** The Anti-Armor Cannon and the Rapid-Fire Cannon, which Update 2.2 took out of the game. A board link from before opens without them. A strategy from before still shows its cannons on its own page until its author saves a changed board, and the planner tells them so.

## [1.5.5] - 2026-12-16

Whose a strategy is stands out, and a verified player is known by the game's own helmet.

### Changed

- **Strategies.** A verified author's name stands on an orange plate with the Mechabellum helmet, in the list and on the strategy's page. Any other author's name is in the site's display lettering, without a plate. Both open the player's page, as before.
- **Strategies.** On every card of the list, and of a player's page, the specialists and the units are on a line of their own under the name. On a wide card they stood beside it.
- **Accounts.** The Verified badge shows the helmet in place of a check mark.

## [1.5.4] - 2026-12-16

Tooltips open with a tap, so they work on a phone.

### Fixed

- **Tooltips.** On a phone or a tablet, a tap on an update mark, a tech or an item shows what it says, and the next tap closes it. No tooltip opened there before. In the Board Planner and the Unit Lab a tap still picks.
- **Tooltips.** A tooltip is no longer covered by the panels after it. In a narrow window that hid most of those on a unit's page, partly or fully.

## [1.5.3] - 2026-12-15

The code behind the site got shorter, by about a thousand lines. Nothing on the pages is different: every address, every shared link, every account and every strategy works as before.

### Changed

- **Code.** What was still written more than once is written once, and what nothing used is gone. The tests have a folder of their own. The [README](README.md#project-layout) says where things are.

## [1.5.2] - 2026-12-15

The code behind the site was put in order, so that the next changes are quicker to make and easier to get right. Nothing on the pages is different: every address, every shared link and every layout saved in a browser works as before.

### Changed

- **Code.** Files are sorted by what they are about, each thing has the one name the site shows for it, and the rules that were written in several places are written once. The [README](README.md#project-layout) says where things are.

## [1.5.1] - 2026-12-15

The board is easier to read, and a unit's page shows its cards the way the game deals them.

### Changed

- **Unit pages.** The upgrades a unit can be offered are shown as the game's own cards, the same ones as on Powers & Upgrades, in a row to drag, swipe or step through. They were small boxes.
- **Strategies.** A strategy's page no longer has a black box around the board. Each half of the board has a thin edge and a soft light in its own color.
- **Strategies.** A card in the list, and on a player's page, no longer shows how the plan begins. The plan is read on the strategy's own page.
- **Board Planner and Strategies.** The towers stand on gold plates, on both sides, so they are found at a glance among the squads. The small pictures in the list and the picture of a shared link show them too.
- **Board Planner and Strategies.** The H between the towers has no box around it any more.

### Removed

- **Accounts.** Sign-in with Steam. An account is made with Discord, with Google, or with an email address and a password. No account had used Steam.

## [1.5.0] - 2026-12-14

Strategies: players publish their boards with a plan, and vote on one another's. It is the largest release since 1.0.

### Added

- **Strategies.** A new tab for sharing how you play. A strategy is a board from the planner with a title and a plan written under it: what to open with, what to build next, what it is meant to beat. Save Strategy in the planner publishes the board that is on it.
- **Strategies.** Every strategy has a page and a link of its own. The page draws the board squad for squad and names the level, tech and item of the squad the pointer rests on, each with its picture. Beside it are both armies with what they cost, and the specialists, starting lineups and cards the author recommends.
- **Strategies.** The list shows each strategy as a card, with its board seen the way a match shows it, from the player's end and from above. It can be narrowed to 1v1, 2v2 or 2v2 Compact, it keeps to the current update unless older ones are asked for, and it is sorted by New or by Top Rated.
- **Strategies.** Votes. A signed-in player votes a strategy up or down, once, and not on their own, and the score is what Top Rated sorts by. Every player has a page, at `/players/` and their username, with what they published and what its scores come to.
- **Strategies.** Edit This Board opens anyone's strategy in the planner as a copy. Saving the copy publishes a new strategy that names the one it is based on. An author changes their own board, title and plan in place, or deletes the strategy.
- **Accounts.** An account is made with a username, an email address and a password, or by signing in with Steam, Discord or Google. It is for publishing and voting and for nothing else: every page of the guide reads the same without one. The account page changes the username, connects and disconnects the services, adds a password, and deletes the account with its strategies and votes.
- **Accounts.** A Verified badge marks an account that belongs to someone known in the community, such as a pro, a caster or a content creator.
- **Board Planner.** Your Plan, under the board: up to three specialists, the starting lineups you would take, and the powers and support cards. It travels in the board's link with everything on the board.
- **Board Planner.** A plus opens every item and every card for a squad, and every army card and center upgrade for a side. Before, only the ones that change range were offered.
- **Units.** A unit's page shows how much EXP the squad needs for its next level and how much it gives when killed, at every level.
- **Contact.** A contact box, linked from the footer, for a mistake in the guide, an idea, a question or a request for the Verified badge. The answer comes by email.
- **Privacy.** A page that says what the site keeps about a visit and about an account, who else handles it, and how to have it deleted.

### Changed

- **Board Planner.** The planner is opened from the Strategies tab, through New Strategy, in place of a tab of its own. Its address is the same, and every board link shared before still opens.
- **Board Planner.** The ground is marked the way the game marks its own: a plain 10 m grid, a landing pad between the two towers, and a line down the middle of each field with arrowheads towards the other side.
- **Board Planner.** The picture a board's link shows in a chat no longer says how many squads each side has. The rows of units in it already show that.
- **Pictures.** A page is sent each picture at the width it shows it, from copies made when the site is built, and a browser keeps them from one visit to the next.

### Fixed

- **Board Planner.** A message posted in a chat before the board's picture changed its look keeps its picture: the older address is sent on to the current one.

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

[unreleased]: https://github.com/JoaoDanielRamos/guidebellum/compare/v1.7.1...HEAD
[1.7.1]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.7.1
[1.7.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.7.0
[1.6.2]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.6.2
[1.6.1]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.6.1
[1.6.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.6.0
[1.5.5]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.5
[1.5.4]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.4
[1.5.3]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.3
[1.5.2]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.2
[1.5.1]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.1
[1.5.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.5.0
[1.4.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.4.0
[1.3.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.3.0
[1.2.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.2.0
[1.1.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.1.0
[1.0.0]: https://github.com/JoaoDanielRamos/guidebellum/releases/tag/v1.0.0
