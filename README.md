# Essence20 Homebrew

Make your own Essence20 content in Foundry VTT v14, and share it.

- **Game Lines** (Configure Settings): your own game line - "M.A.S.K.", "Voltron" - on one of the five book lines' rules,
  with its own switches (Morph, Transform, Alt Modes on Vehicles and Zords, Spells, Grid Power...), its own words
  ("Lion" for "Zord") and Specializations. Pick it as the world's Game Line and its rules apply to everyone.
  Energy damage reads as its family does (Energy for Power Rangers, Transformers and My Little Pony, Element for
  G.I. Joe) unless the line's words say otherwise.
- **Export Homebrew** (Configure Settings): the world's homebrew - lines, house rules, items, actors, tables, journals -
  as a module zip of its own, ready to install or share.
- **House rules**: four examples a GM can switch on for every character, plus your own.
- **Compendiums already set up**, in a "Homebrew" folder, with **worked examples** of the fields that matter: a Perk
  with a rule and a prerequisite, a Power, a piece of gear.
- **A guide, in Foundry** (the *Homebrew Guide* compendium): what goes where, how the Compendium Browser finds your
  items, the Rules tab, prerequisites, house rules, and sharing.
- **Guided tours** (GM only, under **Manage Tours**): *Start here*, *Make a game line*, *House rules* and *Export
  Homebrew* walk through the screens one step at a time. A GM is offered *Start here* once, the first time the module
  is on in a world.

Without this module the system plays the books: no homebrew screens. Turning it off keeps every line already made -
they're stored in the world.

## Build in your world, then Export Homebrew

1. Turn this module on, and under **Configure Settings → Game Lines** make your line (or skip it, for content on a
   book line).
2. Build in the world: Roles, Perks, gear, Threats - ordinary world items and actors - then put them in compendiums of
   the world's own (Compendium sidebar → Create Compendium), in one compendium folder per line. Export Homebrew
   exports those compendiums. The examples in the Homebrew compendiums show the fields that matter.
3. **Configure Settings → Export Homebrew**: pick what goes in, give it a name, and download the zip. It's a module of
   its own - your line, house rules and compendiums - that installs like any other, with no copy of this one needed.

You don't need to copy or rename this module, and shouldn't edit its compendiums - an update would replace them.

**Book Roles in a homebrew world** play by the world's line, not their book's, unless your line is built on the same
family. A My Little Pony Role in a world on a G.I. Joe-family line gets no Spells tab, for example. To mix in another
line's Roles, turn the switch they need (Spells, Morph...) on in your line's Rules, or use **Crossover** as the world's
Game Line so each Role keeps its own book's rules.

## Showing up in the Compendium Browser

Every loaded Item compendium is in the browser - nothing to register. The book groups come from the compendium's
folder, the book name from its label, the page from the item's Source page, the tabs from item types, the filters from
a Perk's or Power's type, traits, Gear Type and a Power's Availability, and "Qualifies for" from its prerequisites. Search is by
name. The guide in Foundry has the full table.

## House rules

`scripts/house-rules.mjs` registers four example house rules (Essence20 6.0.7 or later). The GM turns them on under
**Configure Settings → House Rules**, and while one is on every character and Threat in the world uses it:

- **Heroic Initiative** - everyone rolls Initiative with an Edge (a rules example).
- **Everyone Knows Initiative** - no untrained Snag on Initiative (a rules example).
- **Extra General Perk** - every character chooses one more General Perk at level 1, on top of their Role's (a rules
  example, a `LevelPick` rule). Switched on mid-campaign, existing characters get it as a pick to make; add a
  `when` such as `["self:line:pr"]` to give it to only some characters.
- **Extra Edges and Snags Count** - two or more Edges also give ↑1, two or more Snags ↓1 (a code example, through the
  `essence20.preRollOptions` hook).

The quickest way to make your own needs no code: on the House Rules page, **New House Rule** - name it, then add its
rules with the same guided editor an item's Rules tab uses (or drop an item on it to copy its rules). Those are kept
in the world. Export Homebrew carries world house rules into your module. To write one in code instead, see `RULE_HOUSE_RULES`:
an `id`, a label, a hint and its `rules` - the same JSON an item's Rules tab writes. Rolls list the house rule as the source of what it
changes. The guide in Foundry has a page on it.

## For people who keep their content in git

`packs/_source/` holds each compendium's contents as JSON (one file per document). Foundry only reads the compiled
`packs/<name>` folders, which git ignores. With the world closed, `npm install` once, then `npm run build` compiles
the JSON into them; `npm test` checks the manifest and the JSON. To go the other way - edit in Foundry, then save as
JSON - use the Foundry CLI's `package unpack`.

The release workflow (`.github/workflows/release.yml`) builds and attaches `module.json` and `module.zip` whenever
you publish a GitHub release; a pre-release goes out on a separate beta channel.

## License

[MIT No Attribution](LICENSE): use it, copy it and change it freely, no credit needed. The examples and guide were
written for this module.
