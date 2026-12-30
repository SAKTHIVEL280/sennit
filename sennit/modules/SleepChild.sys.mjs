/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Answers for one page or frame what putting it to sleep or closing it would lose, as Sleep.busyWith names it. */

const TEXT = "textarea, input:not([type=hidden], [type=checkbox], [type=radio], [type=button], [type=submit], [type=reset])";

export class SennitSleepChild extends JSWindowActorChild {
  receiveMessage() {
    if (this.hasText(this.document)) {
      return "text";
    }
    return this.isPlaying() ? "media" : this.hasRequests() || this.hasWorker() ? "work" : "";
  }

  /** Uploads, streams and live connections are all requests of the page. */
  hasRequests() {
    const { loadGroup } = this.docShell.QueryInterface(Ci.nsIDocumentLoader);
    return [...loadGroup.requests].some(request => request.QueryInterface(Ci.nsIRequest).isPending());
  }

  /** What a worker does cannot be seen from here. */
  hasWorker() {
    const manager = Cc["@mozilla.org/dom/workers/workerdebuggermanager;1"].getService(Ci.nsIWorkerDebuggerManager);
    const { innerWindowId } = this.manager;
    return [...manager.getWorkerDebuggerEnumerator()].some(worker =>
      worker.QueryInterface(Ci.nsIWorkerDebugger).windowIDs.includes(innerWindowId)
    );
  }

  /** Also what plays without sound. */
  isPlaying() {
    return [...this.document.querySelectorAll("video, audio")].some(media => !media.paused && !media.ended);
  }

  /** Typed text, also inside components. Nobody can tell if a rich text editor saved its text. */
  hasText(root) {
    return (
      this.document.designMode == "on" ||
      [...root.querySelectorAll(TEXT)].some(field => field.value != field.defaultValue) ||
      [...root.querySelectorAll("[contenteditable]")].some(e => e.isContentEditable && e.textContent.trim()) ||
      [...root.querySelectorAll("*")].some(e => e.openOrClosedShadowRoot && this.hasText(e.openOrClosedShadowRoot))
    );
  }
}
