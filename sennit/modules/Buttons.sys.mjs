/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Sennit's own buttons in the toolbar. A person can move them or take them away, as any other. Private windows have only Focus. */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  CustomizableUI: "moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs",
});

/**
 * @param {object} what
 * @param {string} what.id
 * @param {string} what.label
 * @param {string} what.tooltiptext
 * @param {string} [what.after] the button it stands behind when it is new in an older profile
 * @param {string|null} [what.area] null for one that waits in Customize Toolbar
 * @param {Function} what.act gets the window it was pressed in
 * @param {boolean} [what.inPrivate] whether private windows have it too
 */
export const addButton = ({ id, label, tooltiptext, after, area, act, inPrivate = false }) => {
  const { CustomizableUI } = lazy;
  if (CustomizableUI.getWidget(id)?.provider == CustomizableUI.PROVIDER_API) {
    return;
  }
  const had = CustomizableUI.getPlacementOfWidget(id, false, true);
  CustomizableUI.createWidget({
    id,
    type: "button",
    localized: false,
    label,
    tooltiptext,
    defaultArea: area === undefined ? CustomizableUI.AREA_NAVBAR : area,
    showInPrivateBrowsing: inPrivate,
    onCreated: node => node.setAttribute("aria-haspopup", "dialog"),
    onCommand: event => act(event.target.ownerDocument.defaultView),
  });
  const beside = after && CustomizableUI.getPlacementOfWidget(after);
  if (!had && CustomizableUI.getPlacementOfWidget(id) && beside?.area == CustomizableUI.AREA_NAVBAR) {
    CustomizableUI.moveWidgetWithinArea(id, beside.position + 1); // Firefox puts a new one last.
  }
};
