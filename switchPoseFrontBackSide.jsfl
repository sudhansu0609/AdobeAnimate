function switchPoseFrontBackSide() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) { 
        alert("No document open!"); 
        return; 
    }

    if (!doc.selection || doc.selection.length === 0) {
        alert("Select a symbol instance first!");
        return;
    }

    var el = doc.selection[0];
    if (!el.libraryItem) {
        alert("Selected element is not a symbol instance!");
        return;
    }

    // Get short name of the selected symbol
    var originalName = el.libraryItem.name;
    var nameOnly = originalName.substring(originalName.lastIndexOf("/") + 1);

    // Decide target pose name
    var targetName = null;

    if (/frontside/i.test(nameOnly)) {
        targetName = nameOnly.replace(/frontside/i, "Front");
    } else if (/front/i.test(nameOnly)) {
        targetName = nameOnly.replace(/front/i, "FrontSide");
    } else if (/backside/i.test(nameOnly)) {
        targetName = nameOnly.replace(/backside/i, "Back");
    } else if (/back/i.test(nameOnly)) {
        targetName = nameOnly.replace(/back/i, "BackSide");
    } else {
        alert("Symbol name must contain 'Front' or 'Back'. Found: " + nameOnly);
        return;
    }

    // Find full path of the target symbol in library
    var items = doc.library.items;
    var fullName = null;
    for (var i = 0; i < items.length; i++) {
        var short = items[i].name.substring(items[i].name.lastIndexOf("/") + 1);
        if (short.toLowerCase() === targetName.toLowerCase()) {
            fullName = items[i].name;
            break;
        }
    }

    if (!fullName) {
        alert("Could not find matching symbol for " + targetName);
        return;
    }

    // ✅ Swap in place
    doc.swapElement(fullName);
    doc.resetTransformation();

    fl.trace("Pose swapped: " + nameOnly + " → " + targetName);
}

// Example call
switchPoseFrontBackSide();
