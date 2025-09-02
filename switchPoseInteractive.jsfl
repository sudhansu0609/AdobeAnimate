function switchPoseInteractive() {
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

    // Ask user for target pose (e.g., "back", "frontwalk", etc.)
    var userPose = prompt("Enter target pose (e.g. 'back', 'frontwalk'):", "");
    if (!userPose) return;
    userPose = userPose.toLowerCase();

    // Current symbol name
    var originalName = el.libraryItem.name;
    var nameOnly = originalName.substring(originalName.lastIndexOf("/") + 1);
    var baseName = nameOnly.replace(/front|back|pose|walk/ig, ""); // remove pose keywords

    // Decide expected target symbol short name
    var expectedName = null;

    if (userPose === "front") {
        expectedName = baseName + "Front";
    } else if (userPose === "back") {
        expectedName = baseName + "Back";
    } else if (userPose === "frontwalk" || userPose === "frontwalking") {
        expectedName = baseName + "FrontWalk";
    } else if (userPose === "backwalk" || userPose === "backwalking") {
        expectedName = baseName + "BackWalk";
    } else {
        // Generic case → just append userPose to base
        expectedName = baseName + capitalizeFirst(userPose);
    }

    fl.trace("Looking for: " + expectedName);

    // Search in current library
    var fullName = findSymbolInLibrary(doc.library, expectedName);

    if (!fullName) {
        alert("Could not find symbol for " + expectedName);
        return;
    }

    // ✅ Swap in place
    alert("Swapping with: " + fullName);
    doc.swapElement(fullName);
    doc.resetTransformation();

    fl.trace("Pose swapped to: " + expectedName);
}

// --- helpers ---
function findSymbolInLibrary(library, shortName) {
    shortName = shortName.toLowerCase();
    for (var i = 0; i < library.items.length; i++) {
        var fullName = library.items[i].name; // full path including folders
        var nameOnly = fullName.substring(fullName.lastIndexOf("/") + 1).toLowerCase();
        if (nameOnly === shortName) {
            return fullName; // return full path
        }
    }
    return null;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Run it
switchPoseInteractive();
