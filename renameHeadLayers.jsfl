(function renameEyeLayers() {
    var doc = fl.getDocumentDOM();
    if (!doc) {
        alert("No document open!");
        return;
    }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;

    // Helper: normalize string for matching. Returns empty string for null/undefined.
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

        // Skip if name contains "sound"
        if (lname.indexOf("sound") !== -1) {
            continue;
        }

        // Skip empty / blank names
        if (lname.replace(/\s+/g, "") === "") {
            continue;
        }

        // Detect side for eyebrows/eyeWhite
        var isLeft = (lname.toLowerCase().indexOf("left") !== -1) || (lname.toLowerCase().indexOf("l_") !== -1) || (lname.toLowerCase().indexOf("_l") !== -1);
        var isRight = (lname.toLowerCase().indexOf("right") !== -1) || (lname.toLowerCase().toLowerCase().indexOf("r_") !== -1) || (lname.toLowerCase().indexOf("_r") !== -1);

        // 1) eye white detection: contains "white" and "eye" OR contains "eyewhite"
        if ((lname.indexOf("eyewhite") !== -1) || (lname.indexOf("eye") !== -1 && lname.indexOf("white") !== -1)) {
            if (isLeft) layer.name = "leftEyeWhite";
            else if (isRight) layer.name = "rightEyeWhite";
            else layer.name = "eyeWhite";
            continue;
        }

        // 2) eyeball detection: user says there will be only one eyeBall -> always name "eyeBall"
        if ((lname.toLowerCase().indexOf("ball") !== -1) || (lname.toLowerCase().indexOf("balls") !== -1)) {
            layer.name = "eyeBall";
            continue;
        }

        // 3) eyebrow detection: contains "brow" or "eyebrow"
        if (lname.toLowerCase().indexOf("brow") !== -1) {
            if (isLeft) layer.name = "leftEyebrow";
            else if (isRight) layer.name = "rightEyebrow";
            else layer.name = "eyebrow";
            continue;
        }

        // Nothing matched — leave layer as-is.
    }

    alert("Eye-layer renaming complete!");
})();
