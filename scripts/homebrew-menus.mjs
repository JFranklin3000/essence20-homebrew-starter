/**
 * The system's homebrew authoring screens, under Configure Settings. The windows themselves live in the system
 * (game.essence20.homebrew) - this module only puts them on the settings page, so a table that plays the books never
 * sees them. Turning the module off keeps every line already made: they're stored in the world, not here.
 */

import { MODULE_ID } from "./house-rules.mjs";

Hooks.once('init', () => {
  // The system's init runs first (system scripts load before modules'), so its API is in place.
  const apps = game.essence20?.homebrew;
  if (!apps?.GameLinesConfig || !apps?.HomebrewExport) {
    Hooks.once('ready', () => {
      if (game.user.isGM) {
        ui.notifications.warn(game.i18n.localize('E20Homebrew.SystemTooOld'));
      }
    });
    return;
  }

  // Game Lines (the system's apps/game-lines-config.mjs): make a line on a book line's rules.
  game.settings.registerMenu(MODULE_ID, 'gameLines', {
    name: 'E20.GameLinesMenuLabel',
    label: 'E20.GameLinesMenuButton',
    hint: 'E20.GameLinesMenuHint',
    icon: 'fa-solid fa-tv',
    type: apps.GameLinesConfig,
    restricted: true,
  });

  // Export Homebrew (the system's apps/homebrew-export.mjs): the world's homebrew as a module zip.
  game.settings.registerMenu(MODULE_ID, 'homebrewExport', {
    name: 'E20.HomebrewExportMenuLabel',
    label: 'E20.HomebrewExportMenuButton',
    hint: 'E20.HomebrewExportMenuHint',
    icon: 'fa-solid fa-file-zipper',
    type: apps.HomebrewExport,
    restricted: true,
  });
});
