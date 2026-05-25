(function () {
    if (!fl._autoSaveRegistered) {
        fl._lastSaveTime = 0;
        fl._autoSaveRegistered = true;

        fl._autoSaveHandler = function () {
            var doc = fl.getDocumentDOM();
            if (!doc) return;

            var now = new Date().getTime();
            // Check if at least 30 seconds (30000 ms) have passed since the last auto-save
            if (now - fl._lastSaveTime >= 30000) {
                try {
                    // Only save if the document has a path (already saved once)
                    // This prevents prompting the user with a "Save As" dialog for unsaved new documents
                    if (doc.path) {
                        doc.save();
                        //fl.trace("  [Auto-Save] Saved: " + doc.name + " at " + new Date().toLocaleTimeString());
                        fl._lastSaveTime = now;
                    }
                } catch (e) {
                    fl.trace("  [Auto-Save Error] Could not auto-save: " + e);
                }
            }
        };

        // Register listeners for key focus, frame and editing events
        fl.addEventListener("documentChanged", fl._autoSaveHandler);
        fl.addEventListener("selectionChanged", fl._autoSaveHandler);
        fl.addEventListener("frameChanged", fl._autoSaveHandler);

        fl.trace("===================================================");
        fl.trace("  AUTO-SAVE SCRIPT REGISTERED SUCCESSFULLY!");
        fl.trace("  Will automatically save every 30 seconds during");
        fl.trace("  focus, frame, or selection changes.");
        fl.trace("===================================================");
        alert("Auto-Save is now ON!\n\nYour open documents will automatically save in the background every 30 seconds whenever you click, change tabs, or move frames.");
    } else {
        // Unregister listeners
        try {
            fl.removeEventListener("documentChanged", fl._autoSaveHandler);
            fl.removeEventListener("selectionChanged", fl._autoSaveHandler);
            fl.removeEventListener("frameChanged", fl._autoSaveHandler);
        } catch (e) { }

        fl._autoSaveRegistered = false;
        fl._autoSaveHandler = null;

        fl.trace("===================================================");
        fl.trace("  AUTO-SAVE UNREGISTERED.");
        fl.trace("===================================================");
        alert("Auto-Save is now OFF!");
    }
})();
