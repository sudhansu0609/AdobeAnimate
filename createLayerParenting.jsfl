(function() {
    // Obtain the document object [cite: 2]
    var doc = an.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers; // [cite: 5, 10]

    // Provided layer mapping data
    var data = "0,sound,undefined\n" +
               "1,head,body\n" +
               "2,leftpalm,leftWrist\n" +
               "3,leftWrist,leftArm\n" +
               "4,leftArm,body\n" +
               "5,rightpalm,rightWrist\n" +
               "6,rightWrist,rightArm\n" +
               "7,rightArm,body\n" +
               "8,body,undefined\n" +
               "9,Folder_1,undefined\n" +
               "10,midCloth,undefined\n" +
               "11,rightThigh,undefined\n" +
               "12,rightShin,rightThigh\n" +
               "13,rightFoot,rightShin\n" +
               "14,leftThigh,undefined\n" +
               "15,leftShin,leftThigh\n" +
               "16,leftFoot,leftShin";

    /**
     * Locates a layer object by its name using case-insensitive matching [cite: 8, 11]
     * @param {string} name - The name of the layer to search for.
     */
    function findLayerByName(name) {
        if (!name) return null;
        var searchName = name.toLowerCase();
        for (var i = 0; i < layers.length; i++) {
            // Convert existing layer name to lowercase for case-insensitive comparison
            if (layers[i].name.toLowerCase() === searchName) {
                return layers[i]; // [cite: 11]
            }
        }
        return null;
    }

    var lines = data.split("\n"); // [cite: 5]
    for (var j = 0; j < lines.length; j++) {
        var parts = lines[j].split(","); // [cite: 6]
        if (parts.length < 3) continue;

        // Skip the first column (index) as requested; column 1 is child, 2 is parent [cite: 7]
        var childName = parts[1];
        var parentNameStr = parts[2].replace(/\r?\n|\r/g, "");

        // Ignore lines where the parent is "undefined" or empty
        if (parentNameStr.toLowerCase() === "undefined" || parentNameStr === "") {
            continue;
        }

        var childLayer = findLayerByName(childName);
        var parentLayer = findLayerByName(parentNameStr);

        if (childLayer && parentLayer) {
            // Apply the rig parenting relationship [cite: 9]
            childLayer.setRigParentAtFrame(parentLayer, 0); 
        }
    }

    fl.trace("Case-insensitive layer parenting applied successfully.");
})();