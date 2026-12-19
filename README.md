# <img src="app/icon.svg" alt="" width="28" height="28"> Guidebellum

An unofficial reference for [Mechabellum](https://store.steampowered.com/app/669330/Mechabellum/), built to make the game easier to learn. Every unit, tech, item, reinforcement card and specialist is on a page you can read outside a match. A calculator, the Unit Lab, puts them on a unit and shows the stats and the cost it ends at. The Board Planner is the deployment grid, to lay out your squads and the enemy's before a match. Under Strategies, players publish their boards with a plan for each, and vote on one another's.

![The unit grid with the filter and sort controls above it, an update mark on the cards of changed units and one tech tooltip open](docs/screenshots/home.webp)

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

The home page lists all 33 units as cards, in the order of the game's collection screen. Each card shows the unit's techs. Hover one, or tap it on a phone, to see what it does and what it costs.

Above the cards is a filter menu with the game's tags and the six unit costs. Tick Air and Anti-Aerial, say, and only the units with both tags stay. Tags a unit gains from a tech count too.

The cards can also be sorted by any stat, highest first or lowest first: cost, HP, speed, ATK, splash range, attack interval, range or target. While a sort is on, each card shows its value for that stat.

A unit the last balance update changed carries a mark in the top corner of its card, and of its artwork on its own page: two chevrons up for a buff, two down for a nerf, and one of each where the update did both. Hover or tap the mark to see what changed.

Every unit has its own page with:

- the units it is strong against and weak against, near the top
- its stats as the game shows them, with a stepper from level 1 to 9 so you can see how HP and attack grow, how much EXP the squad needs for its next level and how much it gives when killed
- the formation the squad deploys in and how many squares of the grid it takes up
- its tags, such as Swarm or High Speed, each with the game's explanation (tags a unit only gets from a tech are marked)
- every tech with its cost and effect
- the items the unit can mount in 1v1 and 2v2
- the upgrade cards for that unit that can be offered between rounds
- a link that opens the unit in the lab

![Stats with the two EXP rows, tech and items on a unit page](docs/screenshots/unit.webp)

Techs are listed in the same order everywhere. The ones many units share come first, so Range Enhancement sits in the same spot on every unit that has it, and a unit's own techs follow.

### Powers and Upgrades

Between rounds the game offers both players the same reinforcements, and each picks one. One page lists every card that can come up in 1v1 and 2v2, 131 of them in five groups:

- Battlefield Powers, the abilities the commander uses on the battlefield
- Army Upgrades, which change every unit or a whole class of them
- Unit Upgrades, which change one unit and are listed under it
- Supply and Support: supply, deployment and devices
- Equipment, the items to mount on a unit

Each group is a row of cards to drag, swipe or step through. A card is drawn the way the game deals it, with the same frame, the same picture and the color of its level: gray, blue, yellow or red. That way a card on the page is the one you will see in a match. Each has the game's description and the cost. A power states its cooldown, and a card that is only offered in some rounds says so. A unit's upgrades run from the cheapest to the most expensive.

A filter narrows the page by category and by card color, which is the card's level and, for most cards, its price. What the Research Center and the Command Center sell is not on the page. The lab has the part of it that changes a unit's stats.

![Battlefield powers and army upgrades as rows of cards drawn like the game's](docs/screenshots/upgrades.webp)

### Specialists

A match opens with a specialist and a starting lineup, and both move the HP you start on. The page opens on a pair drawn by chance, a different one on every visit. Pick one of each and the page shows that Initial HP, the sum that gives it, and where it stands between the lowest start and the highest. The specialist you picked is there with its card art and what it does. Where it hands something out, a power, a free squad or items, that is shown under its description with its picture, the round it comes in and what it is. The Missile Specialist's Heavy Missile Strike is one of these: the game never deals it as a card, so it is on no other page. The lineup has one picture for each unit, with the number of its squads in the corner and the unit's numbers in a tooltip.

Below are the 16 specialists and the 29 starting lineups as tiles, from the most starting HP to the least. Each tile shows what it adds to your starting HP or takes from it. Point at a tile and the page says what it would start you on in place of your pick, and the bar marks where that is before you pick it. In 2v2 the page takes an opening for you and one for your teammate, and adds the two up.

![A specialist and a starting lineup picked, the Initial HP they give, and the other specialists as tiles](docs/screenshots/specialists.webp)

### Unit Lab

A calculator for one unit. Pick a unit, set its level, then add tech, reinforcement cards, an item, a specialist and the upgrades bought at the Research Center and the Command Center. The page shows the unit's panel as it comes out next to its plain numbers, and adds up what the whole thing costs.

It keeps to the game's limits. A unit carries as many techs as the loadout the game hands it, which is four for most units and six for the three titans. Each tech on a unit makes its next one cost 200 more, so the page prices them in the order they are picked. A card the game lets you take more than once has a counter. A unit mounts one item, or two with the Equipment Expansion army upgrade. A match opens with one specialist, so the lab takes one, and it offers only the specialists that change the unit's stats or its tech prices. Where a tech only counts against aircraft or against ground units, that number gets a row of its own, such as ATK vs air.

Under the panel's rows the lab adds one figure the game does not show: damage per second, the ATK over the attack interval, for one unit and for the whole squad. The panel's ATK is that of one hit, so a unit that fires several in one attack, or whose beam grows as it holds, deals more than the figure.

Only what the unit panel shows is counted. A second shot, a shield or a burn stays in the description, and a card that changes none of the panel's numbers or prices is left off the page.

![Marksman in the lab at level 3 with three techs at rising prices, beside its stats and total cost](docs/screenshots/lab.webp)

### Strategies

A strategy is a board from the planner with a title and, if its author wants one, a plan written under it: what to open with, what to build next, what it is meant to beat. The plan can have headings, lists, and words in bold and italic, and it looks in the editor as it will on the page. The title is written over the board and the plan beside it, where it can be hidden, and both are kept in the browser until they are saved. Changing a strategy leaves what was written for a new one alone. Save Strategy in the planner publishes the board that is on it. The strategy gets a page of its own, with the board drawn squad for squad, and a link to share.

The Strategies tab lists them all. The list can be narrowed to one board, 1v1, 2v2 or 2v2 Compact. It shows the strategies of every update, newest first, and Top Rated sorts them by score. Each strategy is a card with its board seen the way a match shows it, from the player's end and from above, beside the title, the author and the update it was created in. Every card looks at its board from the same place, and a 2v2 Compact board has the teammate's side beside it, dimmed.

A signed-in player votes a strategy up or down, once, and not on their own. The score is the votes added up. A player's page, at `/players/` and their username, has everything they published and what its scores come to. Under the name are the player's X, Instagram, Twitch and YouTube, where they added them, and the same links are under the author's name on each of their strategies.

Anyone can open a strategy in the planner. Edit This Board makes a copy to change, and saving the copy publishes it as a new strategy that names the one it is based on. For its author the button says Edit and opens the strategy itself. Save Changes then saves the board, the title and the plan together. A strategy can be deleted there and on its own page.

Some accounts carry a Verified badge. It says the account belongs to someone known in the community: a content creator or a player with a high MMR, preferably in the global top 200 for 1v1 or 2v2. It is asked for through the contact box.

![The Strategies tab with two strategies as cards. Each card shows its board from the player's end, its title, its author, the specialists and units it is built on, and its score between the two vote buttons](docs/screenshots/strategies.webp)

### Board Planner

The planner is opened from the Strategies tab. New Strategy starts an empty board, and Undo there brings back the board you had before. Edit This Board on a strategy opens a copy of that one. A board's link opens it as well.

The battlefield from above, square for square: your field with its two towers and the buildings a match starts with, the enemy's field across from it with theirs, and the flanks. Pick 1v1, 2v2 or 2v2 Compact, and in 2v2 which side of the team you are on. Then set squads down the way you would in a match. A square is 10 m, and the ground is marked the way the game marks its own: a landing pad between the two towers, and a line down the middle of each field with arrowheads towards the other side. On a wide screen the board takes the room the screen has, past the column the other pages keep to.

A squad takes the squares the game gives it, five by two for a pack of Crawlers and seven by seven for a War Factory, and it can be turned a quarter, which is what the game calls switching formation. It shows its unit's portrait, and the board names the squad the pointer rests on. A squad that carries an item has a gold-edged tab with the item's picture on top of its first square, or tucked into its corner when something stands right above it or it is on the top row. As in the game, a squad cannot stand on another squad, on a Command Center or Research Center or on a building, and it cannot stick out of a field or a flank.

A match starts each player with a Defensive Wall, and so does the board. Under the unit list a switch for each of you stands it on the left or the right, as the game deals it either way, or takes it down once it is sold, which frees its squares. The wall answers on the board too: point at it or tap it to swap its side or remove it, and where it stood a button puts it back. On 2v2 Compact it has one place to stand. Update 2.2 took the two cannons out of the game. A strategy saved before it still shows its cannon on its own page, and the planner opens its board without it, and tells its author that saving a changed board takes the cannon off.

Blue ground is yours and red ground is the enemy's. Your flanks lie beside the enemy's field. The enemy's lie beside yours, which is where a flank attack on you lands. Nobody can deploy to a flank before round 2. A squad set down on red ground is an enemy squad, so you can lay out what you expect to face and plan against it. While you place or drag a squad it shows green on your ground, red on the enemy's, and yellow hazard stripes where it cannot stand.

Several squads can be picked and moved at once, the way files are on a computer. Drag over empty ground to draw a box, and every squad it touches is picked; hold Shift, Ctrl or ⌘ to add the box to what is already picked, or to click squads in and out one by one. Ctrl A or ⌘ A picks all your squads, or all the enemy's when an enemy squad is picked. Dragging any squad of the group moves the whole group, and so do the arrow keys. As in the game, the move goes through only if every squad can stand where it lands. If one cannot, it shows the hazard stripes, the others go grey, and on letting go they all stay where they were. Delete takes the whole group off, and Undo brings back a group move in one step.

Select a squad to see its range as a ring, with the metres written on it. A unit that reaches further against aircraft than against ground units, or the other way, has two rings: a solid one for the ground and a dashed one for the air. A plate slides down from the top of the screen with the squad's name, cost and reach, and stays in view however far the page is scrolled. The grid and the range are in the same metres, so the ring shows what a unit reaches from where it stands, and what an enemy unit reaches on your side.

Under the plate are the squad's level and item, and the tech and reinforcement cards of its unit. The plate of a unit you are placing has the same controls from the moment you take it from the list: a level and an item set there go to the next squad you set down and to that one only, so no squad gets them unseen. As in the game, tech and cards are bought for a unit, so every squad of that unit on the same side has them, while a level and an item belong to one squad. All of a unit's tech is there, and it carries four at once, or six for a titan. A plus opens every item and every card there is to add, and a squad carries one item. What changes how far a unit reaches has a mark on it. What a whole army has bought counts as well. See Your Plan below. The ring follows whatever changes reach.

Under the board is Your Plan, for what a match gives you that has no square to stand on: up to three specialists, up to five starting lineups, and the powers and support cards. Beside them is what a whole army has bought, for you and for the enemy: its reinforcement cards and the upgrades of the two centers, among them Advanced Targeting System and the Command Center's Enhanced Range, which add range. Each list opens over the page, and nothing in it is kept until you confirm. Your Plan travels in the board's link with everything on the board, and a strategy's page shows it as what its author recommends.

![Your Plan as four cards: three specialists, three starting lineups, five powers and cards, and the army upgrades of both sides with the range they add](docs/screenshots/your-plan.webp)

Two counters add up the squads and what they cost, yours and the enemy's. The layout is kept in the page address with everything set on it, packed into a short code after `/board/`, so copying the link shares the board, and the browser brings the last one back on the next visit. A late fight of some forty squads, with their levels, tech, cards and items, makes a link of about 400 characters, where spelled out it would take 2,700. Pasted into Discord or anywhere else that previews links, it shows a picture of the board with the units of both sides. Links copied before the code existed still open.

![The Board Planner with a title over the board and a description with headings and a list beside it. The 1v1 board has twenty squads on your field and flank and fifteen enemy squads in red across from them, each side with its two towers and a Defensive Wall. A Marksman is picked, with its level, tech and item under its plate, and its two range rings reach into the enemy's field: 225 m on the ground and 255 m in the air](docs/screenshots/board.webp)

### Counter lists

Every unit page names the units it is strong against and the ones it is weak against. The game has no counter table to import, so these lists are written by hand and they are opinion. Each pair is judged at the same supply cost with no tech: what the unit is built for in the game's own words, what it can and cannot shoot at, and how its numbers work out against the other's. Tech changes many of these matchups, so read the lists as a place to start. Corrections are welcome.

Some matchups only hold with a tech, and each list names those apart, under a line: the units a unit beats only with a tech of its own, and the units that beat it only once they have a tech of theirs. The techs are named beside each one: a line each where any one of them does it, and joined by a plus where it takes them together. A Crawler is strong against a Marksman and weak against a Marksman with Assault Mode, so its page shows both. These are opinion as well.

### Accounts

Everything on the site can be read without an account. An account is for publishing strategies, voting on them and linking your socials beside them, and for nothing else.

An account is made with a username, an email address and a password, or by signing in with Google or Discord and picking a username. A username is 3 to 20 letters, digits, hyphens and underscores. It counts as the same name whatever its capitals. A player can change it 15 days after picking it, and a verified player's stays as it is. Publishing and voting wait until the email address is confirmed through the link the site sends. A forgotten password is reset through an emailed link.

The account page lists the ways the account can be signed in to. It connects and disconnects the services, adds a password, and deletes the account, which takes its strategies and its votes with it. Under Socials it takes a handle, or the address of a profile, for X, Instagram, Twitch and YouTube. Each is checked against that network's rules for a name, and the site writes the link itself, so a link can only lead to that network. A player can save them ten times an hour. An email address is shown to its owner alone.

Signing in sets two cookies: one holds the session, and one tells the pages that somebody is signed in. A visitor who never signs in gets none. The [privacy page](https://www.guidebellum.com/privacy) says what is kept and how to have it deleted.

### The contact box and the Admin page

The footer links to a contact box, for a mistake in the guide, an idea, a question, or a request for the Verified badge. A message is kept until it is answered, and the answer comes by email from the site's own address.

The site has an Admin page for its owner alone. It has the messages and the replies to them, the accounts that carry the badge, and the way to hide or delete a strategy and to delete an account. Only the account whose confirmed email address the host's settings name can open it. To everyone else its address answers like any address with nothing at it.

### On every page

Buttons, tabs and links can make the sounds the game's own menus make, one when the pointer comes onto them and one when they are pressed. The sounds are off until a visitor asks for them: the button in the top right corner of the header, or in its menu on a phone, reads "Sound Off", turns them on and off, and the choice is remembered. Pressing something from the keyboard makes no sound, so nothing talks over a screen reader.

Every page ends with an invitation to play. Mechabellum has a Free Edition on Steam, and the full game is sold there and on the Epic Games Store. The two buttons are plain links with no referral in them.

The footer below it lists the site's sections and the game's own places: its site, its two store pages and its Discord. It links to the contact box and the privacy page, and it says who owns what: the site is fan made and unofficial, and the game with everything taken from it belongs to Game River and Dreamhaven.

![The invitation to play above the footer, with a button for Steam and one for the Epic Games Store](docs/screenshots/footer.webp)

The site counts its visits with [PostHog](https://posthog.com): which pages are opened, which country and which site a visitor came from, and what is done with the filters, the lab and the planner. It sets no cookie and keeps nothing in the browser to do it, so there is no consent banner to click away, and a visitor who comes back the next day is counted as a new one. The screen is never recorded.

The site is built to level AA of WCAG 2.2. Everything can be reached and used from the keyboard, and a link at the top of every page skips to its content. A tooltip stays while the pointer is on it, and Escape puts it away. On a touch screen a tap opens it and the next tap closes it, except on links and buttons, which keep their taps. Text and the outlines of controls keep the contrast the guideline asks for. Lighthouse and axe find nothing on any page, but no tool checks every rule, so a report of something that is hard to use is welcome.

## Where the data comes from

Stats, techs, tags, items, powers, upgrades, specialists, lineups and all artwork are taken from the game's own files, version 2.2.0.0, instead of being typed in by hand. The game is patched often, so check that version against yours before trusting a number.

Three pictures come from elsewhere. The Mechabellum logo above the footer is the copy the Steam client keeps for its library, which is larger than the one inside the game. The Steam and Epic Games logos on the two store buttons are those companies' own marks.

Twenty-four items in those files are left out. The game allows them in 1v1 and 2v2, yet nothing in such a match gives them, neither a card nor a specialist. Some belong to other modes: the developers' notes for Update 2.2 keep HESH Ammo and High-Incendiary Ammo to 4-Player Brawl and Survival, and list the War-Forged items under Star Expedition. Others are most likely the items of the Experimental Equipment rule in Rift mode, a link the files do not spell out.

Three numbers are worked out from those files instead of read off them. The EXP a squad gives when killed is the EXP of one of its units, which the files have, times the units in the squad. A reinforcement card with no price of its own is priced by its level, using the game's price table. The starting HP adds the specialist's change and the lineup's change to the base HP of the mode. In 2v2 the page also adds the two teammates' HP into a team total. The files give the base HP of each player and say nothing of a total for the team, so that sum is the page's own.

The lab works its numbers out from the same files. The change each tech, item, card, specialist and tower upgrade makes is stored there as a number, and a level multiplies HP and ATK. What the files do not say is how several changes to one stat combine. The lab adds bonuses together and multiplies penalties in, which is the rule the [game's wiki](https://mbwiki.dreamhaven.com/mechanics/buffs-debuffs-items/) gives. It also adds seconds to an attack interval before it applies percentages, and that order is my own reading. If a number in the lab disagrees with the game, look there first.

Two things in the lab come from the game on screen instead of its files. HP and ATK lose their decimals instead of being rounded: an Abyss with 3859 ATK and a tech worth 35% more shows 5209, and the product is 5209.65. And the 200 that each tech adds to the price of the next is nowhere in the files, which only hold a per-unit setting that would replace it and is left at zero in 1v1 and 2v2. Both were checked in the Testing Grounds.

The boards are read from the game's map files: the size of every field and flank, where each player's two towers stand, and the first round a flank can be used. The buildings a match starts with come from the same files, with their sizes. The two cannons are kept from version 2.1.0.3, the last to have them, for the strategies saved before Update 2.2. The files give where a building stands without saying what that is measured from. The page measures from the middle of a player's field, which puts each cannon in line with a tower. One square of the grid is 10 metres. The files give a squad's size, a tower's size and a range in those metres, which is why a range ring can be drawn on the grid. The ring is drawn from the middle of a squad, and that is a choice of mine: in a squad of many, each unit measures from where it stands. With a level, tech, an item or upgrades on a squad, its range is worked out by the lab's arithmetic, so the two pages cannot disagree. The Siege maps of 2v2 are not on the page, since a player's own side there is laid out as in 1v1.

The two button sounds are the game's own clips, the ones its menus play on a hover and on a press. They are stored without loss, with only the silence at their end cut off. The game does not play a clip the same way twice: it draws a volume and a pitch from a small range each time, and the site draws from the same ranges. The files also give each sound a limit of 7. I read that as the most copies of it that play at once, which is what keeps a pointer swept over a row of buttons from rattling, and the site keeps to it. One number is mine: the press plays at six tenths of the game's level, chosen by ear. The hover is as the game has it, well under the press.

Two things do not come from the game's files. The matchups are opinion, with and without tech, and they are kept in files of their own for that reason.

The update marks are the other. The files hold the numbers as they are now and nothing of what they were, so what an update changed is written down by hand from [the developers' notes](https://store.steampowered.com/news/app/669330/view/726931999235768413). The marks show the last update that changed a unit, which is Update 2.2 of 17 December 2026. Where the files hold a number the notes give, the two agree. Calling a change a buff or a nerf is my reading of it: a unit with only buffs is marked buffed, one with only nerfs is marked nerfed, and one with both is marked rebalanced. Only changes to a unit and its techs count. Powers, items, the reinforcement pool and bug fixes are left out.

## Built with

- [Next.js](https://nextjs.org) 16 with the App Router. The guide's pages are prerendered at build time. A strategy's page is built when it is first asked for, and kept until something on it changes.
- React 19 and TypeScript.
- [Tailwind CSS](https://tailwindcss.com) 4, with the utilities written in the components.
- Xolonium, the display typeface the game itself uses, and Barlow Condensed for text.
- [Swiper](https://swiperjs.com) for the rows of cards on the powers and upgrades page.
- [Postgres](https://www.postgresql.org) for accounts, strategies, votes and messages, read and written through [Drizzle ORM](https://orm.drizzle.team). The site's own database is at [Supabase](https://supabase.com).
- [Better Auth](https://www.better-auth.com) for accounts and for signing in.
- [Resend](https://resend.com) for the emails: confirming an address, resetting a password, and the replies from the contact box.
- [PostHog](https://posthog.com) to count visits. Its script is fetched after the page has loaded, and it is reached through the site's own address.

The game's data is plain JSON in `data/`, read through small typed helpers in `lib/`, and the guide needs no database. Accounts, strategies, votes and the messages from the contact box are kept in Postgres. For the guide and the planner the server does three small things at request time. It answers what country a visit comes from, which the host tells it and the visit count needs. To an app that fetches a board's link to preview it, it answers the board's name and where its picture is, and it draws that picture, both from the code in the link. A browser that opens a board's link is sent the one board page, the same at every address, so opening a board costs the server nothing. Strategies add signing in, publishing and voting, and the lists, which the browser fetches and the host's network keeps for a minute.

The pictures in `public/` are the game's own files, and a page is not sent those. `scripts/pictures.mjs` makes a WebP copy of each, at its own size and at every smaller width a page might show it at, into `public/_pictures/`, which git ignores. `lib/site/picture-loader.ts` then asks for the smallest copy that is wide enough. A copy's address ends in a version that changes when any picture does, so a browser is told to keep a copy for a year and does not ask for it again on the next page. The copies are made before the development server starts and before a build, and only where a picture is new or has changed. The host could resize pictures as they are asked for instead, but its free plan resizes only so many a month, and past that a picture it has not resized before does not load at all. `data/pictures.json` lists the copies and holds the version, and a test fails when either no longer matches the pictures.

A board link's code counts units, items, tech and upgrades by their place in the lists of `data/board-codes.json`. A new name goes at the end of its list and no name ever moves. The build stops when a change would make a link already shared mean another board. After a name is added it stops once more, until the list is sealed again in `lib/board/guard.ts` with the two values its message gives. It also stops if the game grows past what a code can say, such as a level above 15.

## Running it locally

You need Node.js 20.12 or newer.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

That is enough for the guide, the lab and the planner. Accounts and Strategies need a Postgres database and the settings further down. So does `npm run build`, which first brings the database's tables up to date from the migrations in `drizzle/`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Makes the copies of the pictures, then starts the development server |
| `npm run build` | Builds the site for production |
| `npm run pictures` | Makes the copies of the pictures, after one was added, changed or removed |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the tests, which needs Node.js 22.18 or newer |
| `npm run test:db` | Runs the tests that need a database, against the one `TEST_DATABASE_URL` names. They empty its tables, so give them a database of their own |
| `npm run db:generate` | Writes a migration after a change to `lib/server/db/schema.ts`, or to a rule its checks are built from, such as the length of a title |

The settings go in `.env.local`, which git ignores:

| Setting | What it is for |
| --- | --- |
| `POSTGRES_URL` | The database the site reads and writes, through a connection pooler where there is one |
| `POSTGRES_URL_NON_POOLING` | The same database over a direct connection, for the migrations |
| `BETTER_AUTH_SECRET` | A long random text that sessions are signed with |
| `BETTER_AUTH_URL` | The site's own address, `http://localhost:3000` on your machine |
| `RESEND_API_KEY`, `EMAIL_FROM` | A [Resend](https://resend.com) key, and the address the site's emails go out from. Without them no email is sent, so a new account's address cannot be confirmed |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sign-in with Google. Left out, the site does not offer it |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Sign-in with Discord, the same way |
| `OWNER_EMAIL` | The email address of the account that may open the Admin page, and where the notice of a new message goes. Left out, nobody can open the page |
| `TEST_DATABASE_URL` | A database for `npm run test:db` alone |

A copy of the site counts nothing. To count visits in yours, make a project at PostHog and put its token in `.env.local`:

```bash
NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=phc_your_token
```

The token is public by design, since all it can do is send events. `next.config.ts` sends them to PostHog's servers in the United States, so change the two addresses there if your project is kept in the EU. Turn on cookieless tracking in the project's settings as well, or PostHog drops what the site sends. The country comes from a header that Vercel adds, so on another host the map stays empty.

## Project layout

```
app/          the pages, a folder for each address, and the parts of the Admin page
components/   interface pieces, styled with Tailwind
data/         units, tags, items, levels, reinforcements, tower upgrades, openings, boards, the lists behind board links, button sounds, matchups and the last game update as JSON
drizzle/      the database's migrations
lib/          everything that is not drawn: typed access to the data, the rules, and the server's work
public/       artwork, icons and button sounds from the game
scripts/      makes the copies of the pictures that pages are sent
tests/        the tests, in folders named like those in lib/ that hold the code they check
```

`components/` and `lib/` are split the same way, by what a thing is about:

| Folder | What it is about |
| --- | --- |
| `board` | The board: what a layout is, its placement rules and ranges, the code of a board link. The planner, the board as a page draws it and the pictures of a shared one have a folder each under `components/board/`, and `board-look.ts` there has the geometry and the colors that all of them draw with |
| `strategies` | Strategies and votes: their rules, the lists and the pages |
| `accounts` | Signing in, usernames and passwords |
| `game` | In `lib/` only: typed access to units, items, reinforcements, tower upgrades and openings, and the lab's arithmetic |
| `units`, `lab`, `openings` | In `components/` only: the unit pages with their items and reinforcement cards, the Unit Lab, and the opening builder |
| `site` | What every page shares: the header and footer, addresses, analytics, sounds and pictures |
| `ui` | In `components/` only: the controls and small pieces the rest is put together from |
| `server` | In `lib/` only: what reads and writes the database, signs players in and sends the emails. None of it reaches a browser |

What a page asks the server to do is in `actions.ts`, in `lib/strategies/`, `lib/accounts/`, `app/contact/` and `app/admin/`.

## Releases

The site is deployed from `main` whenever a change is merged, so a release does not put anything live. It gives a state of the site a number, and [CHANGELOG.md](CHANGELOG.md) says what changed since the one before. The numbers follow [Semantic Versioning](https://semver.org): the first goes up when something a visitor relies on stops working, such as a shared board link, the second when there is something new, and the third for fixes. [RELEASING.md](RELEASING.md) has the rules and the steps.

## Contributing

Issues and pull requests are welcome, especially corrections to the data.

## License

The source code in this repository is released under the [MIT License](LICENSE).

Mechabellum and all related names, artwork and game assets belong to their respective owners and are not covered by that license. This is an unofficial fan project and is not affiliated with or endorsed by the game's developer or publisher.
