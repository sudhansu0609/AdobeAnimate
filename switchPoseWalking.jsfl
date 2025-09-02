function switchPoseWalking() {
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

    // Get short name of selected symbol
    var originalName = el.libraryItem.name;
    var nameOnly = originalName.substring(originalName.lastIndexOf("/") + 1);

    var targetName = null;

    // ---------- Toggle logic ----------
    if (/frontwalk(ing)?/i.test(nameOnly)) {
        targetName = nameOnly.replace(/frontwalk(ing)?/i, "Front");
    } else if (/front/i.test(nameOnly)) {
        targetName = nameOnly.replace(/front/i, "FrontWalk");
    } else if (/backwalk(ing)?/i.test(nameOnly)) {
        targetName = nameOnly.replace(/backwalk(ing)?/i, "Back");
    } else if (/back/i.test(nameOnly)) {
        targetName = nameOnly.replace(/back/i, "BackWalk");
    } else if (/sidewalk(ing)?/i.test(nameOnly)) {
        targetName = nameOnly.replace(/sidewalk(ing)?/i, "Side");
    } else if (/side/i.test(nameOnly)) {
        targetName = nameOnly.replace(/side/i, "SideWalk");
    } else {
        alert("Symbol name must contain Front/Back/Side (with or without Walk). Found: " + nameOnly);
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
        alert("Could not find symbol: " + targetName);
        return;
    }

    // ✅ Swap in place
    doc.swapElement(fullName);
    doc.resetTransformation();

    fl.trace("Pose swapped: " + nameOnly + " → " + targetName);
}

// Run immediately
switchPoseWalking();
