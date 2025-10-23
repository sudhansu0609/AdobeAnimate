(function renameLayers() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;

    // Helper: normalize string for matching
    function normalize(name) {
        return name ? name.toLowerCase() : "";
    }

    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];

        // Skip if it's a folder
        if (layer.layerType === "folder") {
            continue;
        }

        var lname = normalize(layer.name);

        // Skip if it's inside a folder
        if (layer.parentLayer != null) {
            continue; 
        }

        // Skip if name starts with "Layer" (case-insensitive)
        if (lname.indexOf("layer") === 0) {
            continue;
        }

        // Skip if name contains "sound" anywhere
        if (lname.indexOf("sound") !== -1) {
            continue;
        }

        // Renaming rules
        if (lname.indexOf("right") !== -1 && lname.indexOf("arm") !== -1) {
            layer.name = "rightArm";
        }
        else if (lname.indexOf("right") !== -1 && lname.indexOf("wrist") !== -1) {
            layer.name = "rightWrist";
        }
        else if (lname.indexOf("right") !== -1 && lname.indexOf("palm") !== -1) {
            layer.name = "rightPalm";
        }
        else if (lname.indexOf("left") !== -1 && lname.indexOf("arm") !== -1) {
            layer.name = "leftArm";
        }
        else if (lname.indexOf("left") !== -1 && lname.indexOf("wrist") !== -1) {
            layer.name = "leftWrist";
        }
        else if (lname.indexOf("left") !== -1 && lname.indexOf("palm") !== -1) {
            layer.name = "leftPalm";
        }
        else if (lname.indexOf("head") === -1 && lname.indexOf("face") === -1) {
            // Not arm/wrist/palm/head/face → mark as body
            layer.name = "body";
        }
    }

    alert("Layer renaming complete!");
})();
