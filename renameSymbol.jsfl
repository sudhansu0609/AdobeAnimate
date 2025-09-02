// Rename the Library symbol of the currently selected instance on stage
function renameSourceSymbolFromStage() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document open."); return; }

    if (!doc.selection || doc.selection.length === 0) {
        alert("Select a symbol instance on the stage first.");
        return;
    }

    var el = doc.selection[0];
    if (!el.libraryItem) {
        alert("The selected object is not a symbol instance.");
        return;
    }

    var lib = doc.library;
    var fullPath = el.libraryItem.name; // e.g. "Characters/HeroFront"
    var currentName = fullPath.substring(fullPath.lastIndexOf("/") + 1);

    var newName = prompt("Rename symbol to:", currentName);
    if (newName == null) return; // cancel → do nothing

    // Select the source symbol in the Library, then rename it (MX 2004 API)
    lib.selectItem(fullPath);
    // Flash MX 2004 style: rename the *selected* library item
    var ok = lib.renameItem(newName);

    if (!ok) {
        alert("Rename failed. (Is another item with that name already present, or multiple items selected?)");
    } else {
        fl.trace("Symbol renamed: " + currentName + " → " + newName);
    }
}

// Run it
renameSourceSymbolFromStage();
