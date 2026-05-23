(function adjustTimelineToSeconds() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document open!"); return; }

    var timeline = doc.getTimeline();
    var layers = timeline.layers;
    var fps = doc.frameRate;

    // --- prompt seconds ---
    var s = prompt("Enter total length in seconds:", "185");
    if (!s) return;
    var seconds = Number(s);
    if (isNaN(seconds) || seconds <= 0) { alert("Invalid number of seconds!"); return; }

    var targetFrames = Math.max(1, Math.round(seconds * fps)); // keep at least 1

    // Helper: is this layer a real, extendable frame layer (not a folder)?
    function isExtendableLayer(ly) {
        if (!ly) return false;

        // folder checks across Animate versions
        if (typeof ly.layerType !== "undefined") {
            var lt = ("" + ly.layerType).toLowerCase();
            if (lt === "folder") return false;
        }
        if (typeof ly.isFolder !== "undefined" && ly.isFolder) return false;

        // must have frames array
        if (!ly.frames || typeof ly.frames.length !== "number") return false;

        return true;
    }

    var changed = false;

    for (var i = 0; i < layers.length; i++) {
        var ly = layers[i];
        if (!isExtendableLayer(ly)) continue;

        var layerFrames = ly.frames.length;

        if (layerFrames < targetFrames) {
            // --- EXTEND this layer ---
            var missing = targetFrames - layerFrames;
            if (missing > 0) {
                timeline.setSelectedLayers(i);
                var lastIndex = Math.max(0, layerFrames - 1); // safe if 0/1 frames
                timeline.setSelectedFrames(lastIndex, lastIndex);
                timeline.insertFrames(missing);
                //fl.trace("Extended '" + ly.name + "' " + layerFrames + " → " + targetFrames);
                changed = true;
            }
        } else if (layerFrames > targetFrames) {
            // --- TRIM this layer ---
            var start = targetFrames;                // keep frames [0 .. targetFrames-1]
            var end = layerFrames - 1;               // remove [targetFrames .. end]
            if (start <= end) {
                timeline.setSelectedLayers(i);
                timeline.setSelectedFrames(start, end);
                timeline.removeFrames();
                //fl.trace("Trimmed '" + ly.name + "' " + layerFrames + " → " + targetFrames);
                changed = true;
            }
        }
        // if equal, do nothing
    }

    // if (!changed) {
    //     fl.trace("No changes. All extendable layers already at " + targetFrames + " frames (" + seconds + "s @ " + fps + "fps).");
    // } else {
    //     fl.trace("✅ Adjusted all extendable layers to " + seconds + "s (" + targetFrames + " frames @ " + fps + "fps).");
    // }
})();
