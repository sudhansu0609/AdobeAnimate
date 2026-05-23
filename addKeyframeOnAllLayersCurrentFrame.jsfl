(function addF6OnAllLayersAndKeepSelected() {
    var file = fl.configURI + "Commands/commonVariables.jsfl";
    fl.runScript(file);
    var doc = fl.getDocumentDOM();
    if (!doc) { alert("No document open."); return; }

    var tl = doc.getTimeline();
    var current = tl.currentFrame;
    var layers = tl.layers;

    // Collect target layers (skip folders and skip names containing "sound" or "camera" (case-insensitive) or layer_1)
    var targets = [];
    for (var i = 0; i < layers.length; i++) {
        if (layers[i].layerType === "folder") continue;
        var lname = (layers[i].name || "").toLowerCase();
        if (lname.indexOf("sound") !== -1) continue;
        //if (lname.indexOf("camera") !== -1) continue;
        //if (/layer[_\s]?1/.test(lname)) continue;
        targets.push(i);
    }
    if (!targets.length) return;

    // Save states and make layers editable/visible for ops
    var state = [];
    for (var j = 0; j < layers.length; j++) {
        state[j] = {
            locked:  layers[j].locked,
            visible: layers[j].visible,
            outline: layers[j].outline
        };
        // leave original locked/visible/outline as-is while we operate
    }

    // Ensure each target layer reaches the current frame (extend with F5-like insert)
    for (var k = 0; k < targets.length; k++) {
        var li = targets[k];

        // Length of this layer's timeline
        var layerLen = layers[li].frames ? layers[li].frames.length : 0;

        if (layerLen === 0) {
            // Create an initial frame if somehow empty
            tl.setSelectedLayers(li, true);
            tl.setSelectedFrames(0, 0, true);
            tl.insertFrames(1); // add first frame
            layerLen = 1;
        }

        if (layerLen <= current) {
            // Add the missing frames up to 'current'
            var toAdd = (current + 1) - layerLen; // how many frames we need
            tl.setSelectedLayers(li, true);
            tl.setSelectedFrames(layerLen - 1, layerLen - 1, true);
            // Insert frames in chunks (insertFrames uses current selection)
            for (var add = 0; add < toAdd; add++) {
                tl.insertFrames(1);
            }
        }
    }

    // Now every target layer has a frame at 'current' → insert keyframe (F6)
    for (var m = 0; m < targets.length; m++) {
        var layerIndex = targets[m];
        tl.setSelectedLayers(layerIndex, true);
        tl.setSelectedFrames(current, current, true);
        tl.insertKeyframe(); // F6
    }

    // Rebuild a multi-layer selection so ALL the new keyframes stay selected
    // Start by selecting the first target (replace), then append others
    tl.setSelectedLayers(targets[0], true);
    tl.setSelectedFrames(current, current, true);
    for (var n = 1; n < targets.length; n++) {
        tl.setSelectedLayers(targets[n], false);           // append layer
        tl.setSelectedFrames(current, current, true);      // append frame at 'current'
    }

    // Restore original layer states
    for (var p = 0; p < layers.length; p++) {
        layers[p].locked  = state[p].locked;
        layers[p].visible = state[p].visible;
        layers[p].outline = state[p].outline;
    }

    tl.currentFrame = current;
})();
