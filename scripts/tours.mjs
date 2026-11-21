/**
 * Guided tours for making homebrew, GM only, under Manage Tours (and offered once to a GM the first time the module is
 * on). They run on the system's own tour engine (Essence20Tour: optional steps, windows it opens and closes again,
 * tabs inside a window), with the homebrew windows added as places a step can point at.
 *
 * A step's `app` names a window to open first:
 *  - "settings": Configure Settings (with `tab` + `tabGroup: "categories"` for a category).
 *  - "gameLines", "homebrewExport", "houseRules": the system's homebrew windows. "gameLines" also adds a blank line when
 *    there are none to show - only in the window: nothing is saved unless the GM presses Save.
 *  - "guide": this module's Homebrew Guide journal.
 * A step with `homebrewFolder: true` opens this module's compendium folder in the sidebar first.
 */

import { MODULE_ID } from "./house-rules.mjs";

/** The tours in Manage Tours order: [file under tours/, id]. Renaming an id resets everyone's progress on it. */
export const TOURS = [
  ["start-here", "startHere"],
  ["game-lines", "gameLines"],
  ["house-rules", "houseRules"],
  ["export-homebrew", "exportHomebrew"],
];

/** The `app` keys a step may use. */
export const APP_KEYS = ["settings", "gameLines", "homebrewExport", "houseRules", "guide"];

/** The world flag that remembers the welcome offer was made. */
const OFFERED = "toursOffered";

/**
 * The tour class, built on the system's: it's only known once the system's tour engine has loaded.
 * @param {typeof foundry.nue.Tour} Essence20Tour
 */
export function homebrewTourClass(Essence20Tour) {
  const menuApp = (menu, id) => ({ id, open: async () => new (game.settings.menus.get(menu).type)() });

  return class HomebrewTour extends Essence20Tour {
    static STANDALONE_APPS = {
      ...Essence20Tour.STANDALONE_APPS,
      settings: { id: "settings-config", open: async () => new foundry.applications.settings.SettingsConfig() },
      gameLines: menuApp(`${MODULE_ID}.gameLines`, "essence20-game-lines"),
      homebrewExport: menuApp(`${MODULE_ID}.homebrewExport`, "essence20-homebrew-export"),
      houseRules: menuApp("essence20.houseRulesMenu", "essence20-house-rules"),
    };

    /** GM only, and only with the system's homebrew windows to show. */
    get canStart() {
      return !!(game.ready && game.user.isGM && game.essence20?.homebrew && game.settings.menus.has(`${MODULE_ID}.gameLines`));
    }

    async _preStep() {
      if (this.currentStep?.homebrewFolder) {
        await this.#openHomebrewFolder();
      }

      return super._preStep();
    }

    async _ensureApp(key) {
      if (key == "guide") {
        return this.#openGuide();
      }

      const app = await super._ensureApp(key);
      if (key == "gameLines" && app && !app.element?.querySelector(".game-lines-line")) {
        // A blank line to point at. It's only in the open window: closing it (as the tour does) saves nothing.
        app.element.querySelector('[data-action="addLine"]')?.click();
        await this._waitForRender(app);
      }

      return app;
    }

    /** Show the compendium sidebar with this module's folder open. */
    async #openHomebrewFolder() {
      ui.compendium.activate();
      await this._frame();
      const folder = document.querySelector(`#compendium .folder:has([data-pack^="${MODULE_ID}."])`);
      if (folder && !folder.classList.contains("expanded")) {
        folder.querySelector(".folder-header")?.click();
        await this._frame();
      }
    }

    /** Open the Homebrew Guide journal (or bring it forward). */
    async #openGuide() {
      const pack = game.packs.get(`${MODULE_ID}.guide`);
      const [entry] = pack ? await pack.getDocuments() : [];
      if (!entry) {
        return null;
      }

      const sheet = entry.sheet;
      if (sheet.rendered) {
        return this._attachIfDetached(sheet);
      }

      await sheet.render(true);
      await this._waitForRender(sheet);
      return this._track(sheet, true);
    }
  };
}

/** Register the tours (on "setup", like the system's: game.tours exists and i18n is live). */
export async function registerTours() {
  let Essence20Tour;
  try {
    ({ Essence20Tour } = await import(foundry.utils.getRoute("systems/essence20/module/tours/essence20-tour.mjs")));
  } catch (err) {
    console.warn(`${MODULE_ID} | The system's tour engine wasn't found, so the homebrew tours are off`, err);
    return;
  }

  const HomebrewTour = homebrewTourClass(Essence20Tour);
  for (const [file, id] of TOURS) {
    try {
      const tour = await HomebrewTour.fromJSON(`modules/${MODULE_ID}/tours/${file}.json`);
      game.tours.register(MODULE_ID, id, tour);
    } catch (err) {
      console.error(`${MODULE_ID} | Failed to register tour "${file}"`, err);
    }
  }
}

/** The first time a GM loads a world with the module on: offer the Start here tour, once per world. */
export async function offerStartHere() {
  if (!game.user.isGM || game.settings.get(MODULE_ID, OFFERED)) {
    return;
  }

  const tour = game.tours.get(`${MODULE_ID}.startHere`);
  if (!tour?.canStart || tour.status == foundry.nue.Tour.STATUS.COMPLETED) {
    return;
  }

  await game.settings.set(MODULE_ID, OFFERED, true);
  const start = await foundry.applications.api.DialogV2.confirm({
    window: { title: "E20Homebrew.Tours.Offer.Title", icon: "fa-solid fa-person-chalkboard" },
    content: `<p>${game.i18n.localize("E20Homebrew.Tours.Offer.Content")}</p>`,
    yes: { label: "E20Homebrew.Tours.Offer.Yes" },
    no: { label: "E20Homebrew.Tours.Offer.No" },
  });
  if (start) {
    tour.start();
  }
}

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, OFFERED, { scope: "world", config: false, type: Boolean, default: false });
});

Hooks.once("setup", registerTours);

Hooks.once("ready", () => {
  // After the system's own welcome offer has had its turn, and never while a tour is already running.
  window.setTimeout(() => {
    if (!foundry.nue.Tour.tourInProgress) {
      offerStartHere().catch(err => console.error(`${MODULE_ID} | Tour offer failed`, err));
    }
  }, 1500);
});
